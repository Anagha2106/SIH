"""
Abundance Estimation Module for eDNA sequence reads.

Calculates the absolute and relative read counts for each taxonomic level,
applies normalization, and prepares structured statistics for dashboard view.
"""

from collections import Counter
from typing import Dict, List, Any
from backend.pipeline.classifier import ClassifierOutput, ClassificationResult


def estimate_abundance(
    classifier_output: ClassifierOutput,
    total_raw_reads: int,
    normalization_method: str = "Relative Abundance (%)",
) -> Dict[str, Any]:
    """
    Estimate taxonomic abundance based on classification results.

    Args:
        classifier_output: Output from the TaxonomicClassifier.
        total_raw_reads: Total input sequences before quality control.
        normalization_method: Method for normalization (e.g., Relative, TSS, Raw).

    Returns:
        Dict containing structured abundance data at different taxonomic ranks.
    """
    results: List[ClassificationResult] = classifier_output.results
    
    # Filter classified results
    classified_results = [r for r in results if r.is_classified]
    total_classified = len(classified_results)
    
    # Group by predicted taxon
    taxon_counts = Counter(r.predicted_taxon for r in classified_results)
    
    # Build list of top abundances
    top_abundance_list = []
    for taxon, count in taxon_counts.most_common():
        percentage = (count / total_classified * 100) if total_classified > 0 else 0.0
        lineage = next((r.taxonomy_lineage for r in classified_results if r.predicted_taxon == taxon), {})
        
        top_abundance_list.append({
            "name": taxon,
            "count": count,
            "percentage": round(percentage, 2),
            "rank": lineage.get("rank", "Species"),
            "lineage": lineage
        })

    # Group counts at different levels (Domain, Phylum, Class, Order, Family, Genus, Species)
    ranks = ["domain", "phylum", "class", "order", "family", "genus", "species"]
    rank_abundances: Dict[str, List[Dict[str, Any]]] = {r: [] for r in ranks}

    for rank in ranks:
        rank_counts = Counter()
        for r in classified_results:
            rank_val = r.taxonomy_lineage.get(rank)
            if rank_val:
                rank_counts[rank_val] += 1
        
        total_rank_count = sum(rank_counts.values())
        for val, count in rank_counts.most_common():
            percentage = (count / total_rank_count * 100) if total_rank_count > 0 else 0.0
            rank_abundances[rank].append({
                "name": val,
                "count": count,
                "percentage": round(percentage, 2)
            })

    # Add unclassified counts to the overall summary
    unclassified_count = classifier_output.unclassified_count
    unclassified_pct = (unclassified_count / len(results) * 100) if len(results) > 0 else 0.0

    return {
        "total_reads": total_raw_reads,
        "processed_reads": len(results),
        "classified_reads": total_classified,
        "unclassified_reads": unclassified_count,
        "classification_rate": round(total_classified / len(results), 4) if len(results) > 0 else 0.0,
        "unclassified_percentage": round(unclassified_pct, 2),
        "normalization_method": normalization_method,
        "top_taxa": top_abundance_list,  # Return all classified taxa for biodiversity calculations
        "rank_abundances": rank_abundances
    }
