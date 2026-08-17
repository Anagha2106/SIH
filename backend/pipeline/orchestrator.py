"""
Pipeline Orchestrator Module.

Coordinates the end-to-end eDNA analysis flow:
1. Load raw sequence file
2. Perform Quality Control (QC)
3. Classify sequences using the TaxonomicClassifier
4. Estimate read abundance
5. Calculate ecological biodiversity indices
6. Cluster unclassified sequences to detect novel taxa
"""

import os
from typing import Dict, Any, Tuple, Callable
from backend.utils.sequence_io import parse_sequence_file, SequenceRecord
from backend.pipeline.qc import run_qc, QCConfig
from backend.pipeline.classifier import TaxonomicClassifier, ClassifierOutput
from backend.pipeline.abundance import estimate_abundance
from backend.pipeline.biodiversity import calculate_biodiversity_metrics
from backend.pipeline.clustering import detect_novel_clusters


def run_full_pipeline(
    filepath: str,
    classifier: TaxonomicClassifier,
    qc_config: QCConfig | None = None,
    progress_callback: Callable[[str, float], None] | None = None,
) -> Tuple[Dict[str, Any], str]:
    """
    Run the complete bioinformatics and machine learning pipeline on a raw file.

    Args:
        filepath: Absolute path to the FASTA/FASTQ file.
        classifier: A pre-trained TaxonomicClassifier instance.
        qc_config: Configuration for Quality Control.
        progress_callback: Optional function (step_name, progress_pct) to stream updates.

    Returns:
        Tuple of (results_dict, status_message)
    """
    def update_progress(step: str, pct: float):
        if progress_callback:
            progress_callback(step, pct)

    if qc_config is None:
        qc_config = QCConfig()

    # Step 1: Parse sequence file
    update_progress("Data Upload & Parsing", 10.0)
    if not os.path.exists(filepath):
        return {"error": f"File not found: {filepath}"}, "failed"

    parse_result = parse_sequence_file(filepath)
    if parse_result.errors and not parse_result.sequences:
        return {"error": f"Failed to parse file: {'; '.join(parse_result.errors)}"}, "failed"

    raw_count = parse_result.total_count
    
    # Step 2: Quality Control & Denoising
    update_progress("Quality Control", 25.0)
    passed_sequences, qc_stats = run_qc(parse_result.sequences, qc_config)
    
    if not passed_sequences:
        return {
            "error": "No sequences passed Quality Control filtering criteria.",
            "qc_stats": qc_stats.to_dict()
        }, "failed"

    # Step 3: Taxonomic Classification
    update_progress("Taxonomic Profiling", 50.0)
    if not classifier or not classifier.is_trained:
        return {"error": "Taxonomic classifier is not trained or loaded."}, "failed"

    classification_output: ClassifierOutput = classifier.classify(passed_sequences)

    # Step 4: Novel Taxa Detection
    update_progress("Novelty Detection", 70.0)
    # Extract sequences that fell below the classification threshold
    unclassified_seqs = [
        seq for seq in passed_sequences 
        if not any(r.sequence_id == seq.id and r.is_classified for r in classification_output.results)
    ]
    
    novel_results = detect_novel_clusters(unclassified_seqs, classifier)

    # Step 5: Abundance Estimation
    update_progress("Abundance Profiling", 85.0)
    abundance_profile = estimate_abundance(
        classification_output,
        total_raw_reads=raw_count
    )

    # Step 6: Biodiversity Indexing
    update_progress("Biodiversity Indexing", 95.0)
    biodiversity_profile = calculate_biodiversity_metrics(abundance_profile)

    # Compile final results
    update_progress("Analysis Complete", 100.0)
    
    final_results = {
        "file_info": {
            "filename": os.path.basename(filepath),
            "format": parse_result.format_detected,
            "raw_count": raw_count,
            "total_bases": parse_result.total_bases,
        },
        "qc_stats": qc_stats.to_dict(),
        "classification": classification_output.to_dict(),
        "abundance": abundance_profile,
        "biodiversity": biodiversity_profile,
        "novelty": {
            "num_clusters": novel_results.get("num_clusters_found", 0),
            "clusters": novel_results.get("clusters", []),
            "coordinates": novel_results.get("coordinates", [])
        }
    }

    return final_results, "completed"
