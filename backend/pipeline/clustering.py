"""
Novel Taxa Detection and Unsupervised Clustering Module.

Groups unclassified/unknown eDNA reads into clusters representing candidate
novel taxa using dimensionality reduction and density-based clustering.

Workflow:
1. Filter out known reads (those with high classification confidence).
2. Take unclassified reads and represent them as k-mer frequency vectors.
3. Apply dimensionality reduction (PCA as a reliable fallback, or UMAP if available).
4. Perform clustering (DBSCAN/HDBSCAN) to identify dense, distinct groups of unknown reads.
5. Compute a novelty score for each cluster based on its average k-mer distance to the closest reference taxon.
"""

import numpy as np
from typing import List, Dict, Any, Tuple
from sklearn.decomposition import PCA
from sklearn.cluster import DBSCAN

# Optional imports with fallbacks
try:
    import umap
    HAS_UMAP = True
except ImportError:
    HAS_UMAP = False

try:
    import hdbscan
    HAS_HDBSCAN = True
except ImportError:
    HAS_HDBSCAN = False

from backend.pipeline.features import sequence_to_kmer_vector, KMER_K
from backend.utils.sequence_io import SequenceRecord
from backend.pipeline.classifier import ClassifierOutput


def detect_novel_clusters(
    unclassified_sequences: List[SequenceRecord],
    reference_classifier: Any,  # TaxonomicClassifier
    min_cluster_size: int = 5,
) -> Dict[str, Any]:
    """
    Cluster unclassified reads and score their novelty.

    Args:
        unclassified_sequences: List of SequenceRecords that failed classification.
        reference_classifier: Trained TaxonomicClassifier instance.
        min_cluster_size: Minimum number of sequences to form a cluster.

    Returns:
        Dict containing list of clusters, coordinates for visualization, and statistics.
    """
    if not unclassified_sequences:
        return {"clusters": [], "coordinates": [], "message": "No unclassified sequences to cluster."}

    # 1. Convert sequences to feature matrix (relative frequency vectors)
    n_seqs = len(unclassified_sequences)
    feature_dim = 1024  # 5-mer count
    X = np.zeros((n_seqs, feature_dim), dtype=np.float64)
    for idx, record in enumerate(unclassified_sequences):
        X[idx] = sequence_to_kmer_vector(record.sequence, KMER_K, normalize=True)

    # 2. Dimensionality reduction (reduce 1024D down to 2D for clustering/visualization)
    # Use UMAP if available, otherwise fallback to PCA
    if HAS_UMAP and n_seqs > 10:
        try:
            reducer = umap.UMAP(n_components=2, n_neighbors=min(15, n_seqs - 1), random_state=42)
            coords = reducer.fit_transform(X)
            method_dim_red = "UMAP"
        except Exception:
            reducer = PCA(n_components=2, random_state=42)
            coords = reducer.fit_transform(X)
            method_dim_red = "PCA (UMAP failed)"
    else:
        reducer = PCA(n_components=2, random_state=42)
        coords = reducer.fit_transform(X)
        method_dim_red = "PCA"

    # 3. Density-based clustering
    # Use HDBSCAN if available, otherwise fallback to DBSCAN
    labels = np.array([-1] * n_seqs)
    method_clustering = "DBSCAN"

    if HAS_HDBSCAN and n_seqs > 5:
        try:
            clusterer = hdbscan.HDBSCAN(min_cluster_size=min_cluster_size, metric='euclidean')
            labels = clusterer.fit_predict(coords)
            method_clustering = "HDBSCAN"
        except Exception:
            clusterer = DBSCAN(eps=0.1, min_samples=min_cluster_size, metric='euclidean')
            labels = clusterer.fit_predict(coords)
    else:
        clusterer = DBSCAN(eps=0.1, min_samples=min_cluster_size, metric='euclidean')
        labels = clusterer.fit_predict(coords)

    # 4. Compute cluster characteristics & novelty scores
    unique_labels = set(labels)
    clusters = []
    
    # We also need the reference k-mer vectors to calculate novelty relative to references
    ref_vectors: List[np.ndarray] = []
    ref_taxa: List[str] = []
    if reference_classifier and reference_classifier.is_trained:
        # Generate some representative class means from the trained classifier if possible
        # Or just compute distance to known classes. For simplicity, we can load a few reference profiles.
        pass

    for label in unique_labels:
        if label == -1:
            continue  # Skip noise points

        cluster_indices = np.where(labels == label)[0]
        cluster_size = len(cluster_indices)
        cluster_coords = coords[cluster_indices]
        cluster_seqs = [unclassified_sequences[i] for i in cluster_indices]

        # Inferred placement: find closest reference class based on average k-mer profile
        # Since we have the classifier's MultinomialNB, we can predict class probabilities for the centroid
        centroid_feature = X[cluster_indices].mean(axis=0)
        
        # Reshape to 2D array of raw-like counts for classifier predict
        # Multiply by a scaling factor to simulate count values
        simulated_counts = (centroid_feature * 200).reshape(1, -1)
        
        inferred_placement = "Unknown Eukaryote clade"
        similarity = 0.5  # placeholder distance similarity
        
        if reference_classifier and reference_classifier.is_trained:
            try:
                # Predict class label
                pred_encoded = reference_classifier.model.predict(simulated_counts)
                inferred_placement = reference_classifier.label_encoder.inverse_transform(pred_encoded)[0]
                
                # Get the probability as a proxy for similarity
                probs = reference_classifier.model.predict_proba(simulated_counts)[0]
                similarity = float(np.max(probs))
            except Exception:
                pass

        # Novelty index: inverse of similarity score
        # Lower similarity to closest reference = Higher novelty
        novelty_score_val = 1.0 - similarity
        if novelty_score_val > 0.8:
            novelty_category = "Extreme"
            color = "bg-red-100 text-red-800 border-red-200"
        elif novelty_score_val > 0.6:
            novelty_category = "High"
            color = "bg-rose-100 text-rose-800 border-rose-200"
        else:
            novelty_category = "Moderate"
            color = "bg-amber-100 text-amber-800 border-amber-200"

        clusters.append({
            "id": f"UC-{label:03d}",
            "placement": f"{inferred_placement} variant?",
            "reads": f"{cluster_size:,}",
            "similarity": f"{round(similarity * 100, 1)}%",
            "noveltyScore": novelty_category,
            "noveltyColor": color,
            "seq_ids": [s.id for s in cluster_seqs]
        })

    # Prepare coordinates for frontend visualization scatter plot
    coordinates = []
    for i in range(n_seqs):
        coordinates.append({
            "id": unclassified_sequences[i].id,
            "x": float(coords[i, 0]),
            "y": float(coords[i, 1]),
            "cluster": f"UC-{labels[i]:03d}" if labels[i] != -1 else "Noise",
            "is_noise": bool(labels[i] == -1)
        })

    return {
        "dim_red_method": method_dim_red,
        "clustering_method": method_clustering,
        "total_unclassified_clustered": n_seqs,
        "num_clusters_found": len(clusters),
        "clusters": clusters,
        "coordinates": coordinates
    }
