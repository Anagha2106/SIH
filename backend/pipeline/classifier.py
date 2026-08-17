"""
Taxonomic classifier for eDNA sequences.

Uses a Multinomial Naive Bayes classifier trained on k-mer frequency
profiles from reference databases (SILVA, PR2, etc.).

Why Naive Bayes for taxonomy?
- Same algorithm used by QIIME2's built-in classifier (q2-feature-classifier)
- Handles high-dimensional sparse data (1024 k-mer features) efficiently
- Fast training and inference (suitable for real-time demo)
- Provides probability estimates for confidence scoring
- Proven effective in published eDNA taxonomy studies
"""

import os
import json
import numpy as np
import joblib
from sklearn.naive_bayes import MultinomialNB
from sklearn.preprocessing import LabelEncoder
from dataclasses import dataclass, field

from backend.pipeline.features import (
    sequences_to_feature_matrix,
    sequence_to_kmer_vector,
    KMER_K,
)
from backend.utils.sequence_io import SequenceRecord


@dataclass
class ClassificationResult:
    """Result of classifying a single sequence."""
    sequence_id: str
    predicted_taxon: str
    confidence: float
    is_classified: bool  # True if confidence >= threshold
    taxonomy_lineage: dict[str, str] = field(default_factory=dict)
    # e.g., {"domain": "Eukaryota", "phylum": "Chordata", ...}


@dataclass
class ClassifierOutput:
    """Full output from the classifier for all sequences."""
    results: list[ClassificationResult] = field(default_factory=list)
    classified_count: int = 0
    unclassified_count: int = 0
    confidence_threshold: float = 0.6
    taxa_found: list[str] = field(default_factory=list)

    def to_dict(self) -> dict:
        classified = [r for r in self.results if r.is_classified]
        unclassified = [r for r in self.results if not r.is_classified]
        return {
            "classified_count": len(classified),
            "unclassified_count": len(unclassified),
            "total": len(self.results),
            "classification_rate": round(
                len(classified) / len(self.results), 4
            ) if self.results else 0,
            "confidence_threshold": self.confidence_threshold,
            "unique_taxa": len(set(r.predicted_taxon for r in classified)),
            "classified": [
                {
                    "id": r.sequence_id,
                    "taxon": r.predicted_taxon,
                    "confidence": round(r.confidence, 4),
                    "lineage": r.taxonomy_lineage,
                }
                for r in classified
            ],
            "unclassified": [
                {
                    "id": r.sequence_id,
                    "best_guess": r.predicted_taxon,
                    "confidence": round(r.confidence, 4),
                }
                for r in unclassified
            ],
        }


class TaxonomicClassifier:
    """
    Naive Bayes classifier for taxonomic assignment of eDNA sequences.

    Training: Fit on k-mer profiles from reference sequences with known taxonomy.
    Inference: Predict taxon + confidence for new eDNA sequences.
    """

    def __init__(self, confidence_threshold: float = 0.6, similarity_threshold: float = 0.85):
        self.model = MultinomialNB(alpha=0.01)  # Laplace smoothing
        self.label_encoder = LabelEncoder()
        self.confidence_threshold = confidence_threshold
        self.similarity_threshold = similarity_threshold
        self.is_trained = False
        self.taxonomy_map: dict[str, dict[str, str]] = {}
        # Maps taxon label → full lineage dict
        self.reference_centroids: dict[str, list[float]] = {}
        # Maps taxon label → mean k-mer relative frequency vector

    def train(
        self,
        reference_sequences: list[SequenceRecord],
        taxon_labels: list[str],
        taxonomy_lineages: dict[str, dict[str, str]] | None = None,
    ) -> dict:
        """
        Train the classifier on reference sequences.

        Args:
            reference_sequences: list of reference SequenceRecord objects
            taxon_labels: corresponding taxon label for each sequence
            taxonomy_lineages: optional mapping of taxon → lineage dict

        Returns:
            Training summary dict
        """
        if len(reference_sequences) != len(taxon_labels):
            raise ValueError(
                "Number of sequences and labels must match"
            )

        # Extract k-mer features
        feature_matrix, _ = sequences_to_feature_matrix(
            reference_sequences, k=KMER_K, normalize=False
        )
        # Note: MultinomialNB expects raw counts, not normalized frequencies

        # Encode labels
        encoded_labels = self.label_encoder.fit_transform(taxon_labels)

        # Train model
        self.model.fit(feature_matrix, encoded_labels)
        
        # Compute normalized centroids for each class to use for Cosine Similarity Validation
        row_sums = feature_matrix.sum(axis=1, keepdims=True)
        row_sums[row_sums == 0] = 1.0
        normalized_features = feature_matrix / row_sums
        
        unique_taxa = list(self.label_encoder.classes_)
        self.reference_centroids = {}
        for c in range(len(unique_taxa)):
            taxon_name = unique_taxa[c]
            class_indices = np.where(encoded_labels == c)[0]
            if len(class_indices) > 0:
                mean_vector = normalized_features[class_indices].mean(axis=0)
                self.reference_centroids[taxon_name] = mean_vector.tolist()

        self.is_trained = True

        # Store taxonomy mappings
        if taxonomy_lineages:
            self.taxonomy_map = taxonomy_lineages

        return {
            "status": "trained",
            "n_sequences": len(reference_sequences),
            "n_taxa": len(unique_taxa),
            "taxa": unique_taxa,
        }

    def classify(
        self,
        sequences: list[SequenceRecord],
    ) -> ClassifierOutput:
        """
        Classify a list of sequences and return results with confidence.
        """
        if not self.is_trained:
            raise RuntimeError("Classifier has not been trained yet")

        output = ClassifierOutput(
            confidence_threshold=self.confidence_threshold,
        )

        if not sequences:
            return output

        # Extract features
        feature_matrix, seq_ids = sequences_to_feature_matrix(
            sequences, k=KMER_K, normalize=False
        )

        # Predict probabilities
        proba = self.model.predict_proba(feature_matrix)
        predicted_indices = np.argmax(proba, axis=1)
        confidences = np.max(proba, axis=1)

        # Decode labels
        predicted_labels = self.label_encoder.inverse_transform(
            predicted_indices
        )

        # Normalize input features for cosine similarity checks
        row_sums = feature_matrix.sum(axis=1, keepdims=True)
        row_sums[row_sums == 0] = 1.0
        normalized_inputs = feature_matrix / row_sums

        taxa_found = set()

        for i in range(len(sequences)):
            taxon = predicted_labels[i]
            conf = float(confidences[i])
            
            # Perform Cosine Similarity Validation to detect novel/divergent taxa
            is_classified = False
            if conf >= self.confidence_threshold:
                centroid = self.reference_centroids.get(taxon)
                if centroid is not None:
                    u = normalized_inputs[i]
                    v = np.array(centroid)
                    
                    dot_product = np.dot(u, v)
                    norm_u = np.linalg.norm(u)
                    norm_v = np.linalg.norm(v)
                    
                    cosine_sim = dot_product / (norm_u * norm_v) if (norm_u > 0 and norm_v > 0) else 0.0
                    
                    # Keep classification only if similarity to reference class is high enough
                    if cosine_sim >= self.similarity_threshold:
                        is_classified = True

            lineage = self.taxonomy_map.get(taxon, {})

            result = ClassificationResult(
                sequence_id=seq_ids[i],
                predicted_taxon=taxon,
                confidence=conf,
                is_classified=is_classified,
                taxonomy_lineage=lineage,
            )
            output.results.append(result)

            if is_classified:
                output.classified_count += 1
                taxa_found.add(taxon)
            else:
                output.unclassified_count += 1

        output.taxa_found = sorted(taxa_found)
        return output

    def save(self, dirpath: str) -> None:
        """Save the trained model to disk."""
        os.makedirs(dirpath, exist_ok=True)
        joblib.dump(self.model, os.path.join(dirpath, "nb_model.pkl"))
        joblib.dump(
            self.label_encoder,
            os.path.join(dirpath, "label_encoder.pkl"),
        )
        with open(os.path.join(dirpath, "taxonomy_map.json"), "w") as f:
            json.dump(self.taxonomy_map, f, indent=2)
        with open(os.path.join(dirpath, "reference_centroids.json"), "w") as f:
            json.dump(self.reference_centroids, f)
        with open(os.path.join(dirpath, "config.json"), "w") as f:
            json.dump(
                {
                    "confidence_threshold": self.confidence_threshold,
                    "similarity_threshold": self.similarity_threshold,
                },
                f,
            )

    def load(self, dirpath: str) -> None:
        """Load a trained model from disk."""
        self.model = joblib.load(os.path.join(dirpath, "nb_model.pkl"))
        self.label_encoder = joblib.load(
            os.path.join(dirpath, "label_encoder.pkl")
        )
        
        tax_path = os.path.join(dirpath, "taxonomy_map.json")
        if os.path.exists(tax_path):
            with open(tax_path) as f:
                self.taxonomy_map = json.load(f)
                
        cent_path = os.path.join(dirpath, "reference_centroids.json")
        if os.path.exists(cent_path):
            with open(cent_path) as f:
                self.reference_centroids = json.load(f)
                
        cfg_path = os.path.join(dirpath, "config.json")
        if os.path.exists(cfg_path):
            with open(cfg_path) as f:
                cfg = json.load(f)
                self.confidence_threshold = cfg.get(
                    "confidence_threshold", 0.6
                )
                self.similarity_threshold = cfg.get(
                    "similarity_threshold", 0.85
                )
        self.is_trained = True
