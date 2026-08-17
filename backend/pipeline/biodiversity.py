"""
Biodiversity Indices Module for eDNA analysis.

Calculates ecological metrics to characterize biological diversity:
- Richness (S): Total number of unique species/taxa.
- Shannon Index (H'): Measure of diversity capturing both richness and evenness.
- Simpson Index (D / 1-D): Probability that two randomly selected individuals belong to different species.
- Evenness (E): Measure of how evenly abundance is distributed among taxa.
"""

import math
from typing import Dict, List, Any


def calculate_biodiversity_metrics(abundance_profile: Dict[str, Any]) -> Dict[str, Any]:
    """
    Calculate ecological indices from taxonomic abundance data.

    Args:
        abundance_profile: Dictionary output from the Abundance Estimation module.

    Returns:
        Dict containing Shannon, Simpson, Richness, and Evenness metrics.
    """
    top_taxa = abundance_profile.get("top_taxa", [])
    total_classified = abundance_profile.get("classified_reads", 0)

    # Richness (S)
    richness = len(top_taxa)
    
    if richness == 0 or total_classified == 0:
        return {
            "richness": 0,
            "shannon": 0.0,
            "simpson": 0.0,
            "evenness": 0.0,
            "interpretation": "No classified organism detected."
        }

    # Proportions (p_i)
    proportions = [t["count"] / total_classified for t in top_taxa]

    # Shannon Index (H') = -Sum(p_i * ln(p_i))
    shannon = -sum(p * math.log(p) for p in proportions if p > 0.0)

    # Simpson Index (D) = Sum(p_i^2)
    # Usually expressed as 1 - D (Gini-Simpson index)
    simpson_d = sum(p**2 for p in proportions)
    gini_simpson = 1.0 - simpson_d

    # Evenness (Pielou's J) = H' / ln(S)
    evenness = shannon / math.log(richness) if richness > 1 else 0.0

    # Interpret diversity level based on Shannon index
    # Typical range is 1.5 - 3.5, higher indicates more diversity
    if shannon > 3.0:
        interpretation = "Very high biodiversity. Complex and well-balanced biological community."
    elif shannon > 2.0:
        interpretation = "Moderate biodiversity. Typical of marine benthic or benthic-boundary environments."
    else:
        interpretation = "Low biodiversity. Highly dominated by few specific taxa, common in extreme depths or disturbed sites."

    return {
        "richness": richness,
        "shannon": round(shannon, 3),
        "simpson": round(gini_simpson, 3),
        "evenness": round(evenness, 3),
        "interpretation": interpretation
    }
