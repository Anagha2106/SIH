"""
Synthetic test data generator for SIH 2026 DeepSea BioAI platform.

Generates:
1. A small mock eukaryotic reference database (FASTA) of deep-sea species.
2. A taxonomic lineage metadata mapping.
3. Pre-trains and saves the Naive Bayes model.
4. Generates a test raw eDNA sample file (FASTA) containing known, mutated, and novel taxa sequences.
"""

import os
import random
import json
from typing import Tuple
from backend.utils.sequence_io import SequenceRecord
from backend.pipeline.classifier import TaxonomicClassifier

# Define a set of real deep-sea marine reference species with taxonomy lineages
REFERENCE_SPECIES = [
    # CHORDATA (Liparidae / Snailfish, Ophidiidae / Cusk eels, Macrouridae / Grenadiers)
    {
        "taxon": "Pseudoliparis swirei",  # Mariana snailfish
        "lineage": {"domain": "Eukaryota", "phylum": "Chordata", "class": "Actinopterygii", "order": "Scorpaeniformes", "family": "Liparidae", "genus": "Pseudoliparis", "species": "Pseudoliparis swirei", "rank": "Species"},
        "seed_sequence": "ATCGGAATTCGACTAGCTAGCTAGCGATCGATCGATCGATCGCGATATATATCGATCGATCGATCGATCGCGCGCGATATATATATATATCGCGCGATCGATCGATCGCGCGTATATAGCGCGATC"
    },
    {
        "taxon": "Bassozetus compressus",  # Abyssal cusk-eel
        "lineage": {"domain": "Eukaryota", "phylum": "Chordata", "class": "Actinopterygii", "order": "Ophidiiformes", "family": "Ophidiidae", "genus": "Bassozetus", "species": "Bassozetus compressus", "rank": "Species"},
        "seed_sequence": "ATCGGAATTCGACTAGCTAGCTAGCGATCGATCGATCGATCGCGATATATATCGATCGATCGATCGATCGCGCGCGATATATATATATATCGCGCGATCGATCGATCGCGCGTATATAGCGCGATC".replace("ATAT", "CGGC")
    },
    {
        "taxon": "Coryphaenoides armatus",  # Abyssal grenadier
        "lineage": {"domain": "Eukaryota", "phylum": "Chordata", "class": "Actinopterygii", "order": "Gadiformes", "family": "Macrouridae", "genus": "Coryphaenoides", "species": "Coryphaenoides armatus", "rank": "Species"},
        "seed_sequence": "ATCGGAATTCGACTAGCTAGCTAGCGATCGATCGATCGATCGCGATATATATCGATCGATCGATCGATCGCGCGCGATATATATATATATCGCGCGATCGATCGATCGCGCGTATATAGCGCGATC".replace("CGAT", "AATT")
    },
    # CNIDARIA (Hydrozoa, Anthozoa)
    {
        "taxon": "Bentocodon pedunculata",  # Deep-sea jellyfish
        "lineage": {"domain": "Eukaryota", "phylum": "Cnidaria", "class": "Hydrozoa", "order": "Trachymedusae", "family": "Rhopalonematidae", "genus": "Bentocodon", "species": "Bentocodon pedunculata", "rank": "Species"},
        "seed_sequence": "GCGCGCATATATAGCGCGCGATCGATCGATCGCGCGCGCGCGATATATATCGCGATCGATCGCGCGCGATATATCGCGATCGATCGCGCGCGCGCGATATATATATCGCGATCGCGCGCGCGATCG"
    },
    {
        "taxon": "Chrysogorgia sp. DS-1",  # Deep-sea golden coral
        "lineage": {"domain": "Eukaryota", "phylum": "Cnidaria", "class": "Anthozoa", "order": "Alcyonacea", "family": "Chrysogorgiidae", "genus": "Chrysogorgia", "species": "Chrysogorgia sp. DS-1", "rank": "Species"},
        "seed_sequence": "GCGCGCATATATAGCGCGCGATCGATCGATCGCGCGCGCGCGATATATATCGCGATCGATCGCGCGCGATATATCGCGATCGATCGCGCGCGCGCGATATATATATCGCGATCGCGCGCGCGATCG".replace("GCGC", "AAAA")
    },
    # ARTHROPODA (Amphipods, Decapods)
    {
        "taxon": "Hirondellea gigas",  # Challenger Deep giant amphipod
        "lineage": {"domain": "Eukaryota", "phylum": "Arthropoda", "class": "Malacostraca", "order": "Amphipoda", "family": "Uristidae", "genus": "Hirondellea", "species": "Hirondellea gigas", "rank": "Species"},
        "seed_sequence": "TTTTAAAAGGGGCCGCTAGCGATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATC"
    },
    {
        "taxon": "Eurythenes gryllus",  # Hadal scavenger amphipod
        "lineage": {"domain": "Eukaryota", "phylum": "Arthropoda", "class": "Malacostraca", "order": "Amphipoda", "family": "Eurytheneidae", "genus": "Eurythenes", "species": "Eurythenes gryllus", "rank": "Species"},
        "seed_sequence": "TTTTAAAAGGGGCCGCTAGCGATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATC".replace("GGGG", "CCCC")
    },
    # PORIFERA (Glass sponges)
    {
        "taxon": "Euplectella aspergillum",  # Venus' flower basket
        "lineage": {"domain": "Eukaryota", "phylum": "Porifera", "class": "Hexactinellida", "order": "Lyssacinosida", "family": "Euplectellidae", "genus": "Euplectella", "species": "Euplectella aspergillum", "rank": "Species"},
        "seed_sequence": "CGATCGATCGATCGATCGATATATATATATCGATCGATCGATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATCGCGATATATCGCGCGCGATCGATCGATCGCGATATAT"
    }
]


def mutate_sequence(seq: str, mutation_rate: float = 0.05) -> str:
    """Introduce random point mutations, insertions, or deletions to a seed sequence."""
    bases = ["A", "T", "C", "G"]
    seq_list = list(seq)
    for i in range(len(seq_list)):
        if random.random() < mutation_rate:
            r = random.random()
            if r < 0.8:  # Substitution
                seq_list[i] = random.choice([b for b in bases if b != seq_list[i]])
            elif r < 0.9:  # Deletion
                seq_list[i] = ""
            else:  # Insertion
                seq_list[i] = seq_list[i] + random.choice(bases)
    return "".join(seq_list)


def generate_reference_db(output_dir: str) -> Tuple[list, list, dict]:
    """Generate reference FASTA sequences by mutating seed sequences to represent populations."""
    os.makedirs(output_dir, exist_ok=True)
    ref_seqs = []
    taxon_labels = []
    taxonomy_lineages = {}

    fasta_path = os.path.join(output_dir, "ref_db.fasta")
    
    with open(fasta_path, "w") as f:
        for idx, species in enumerate(REFERENCE_SPECIES):
            taxon = species["taxon"]
            seed = species["seed_sequence"]
            taxonomy_lineages[taxon] = species["lineage"]

            # Generate 15 variations per species to represent natural diversity
            for v in range(15):
                seq_id = f"REF_{idx:02d}_V{v:02d}"
                mutated = mutate_sequence(seed, mutation_rate=0.03)
                
                # Write to fasta file
                f.write(f">{seq_id} {taxon}\n{mutated}\n")
                
                record = SequenceRecord(id=seq_id, description=taxon, sequence=mutated)
                ref_seqs.append(record)
                taxon_labels.append(taxon)
                
    return ref_seqs, taxon_labels, taxonomy_lineages


def generate_test_sample_fastq(output_path: str):
    """Generate a test fastq file mimicking an eDNA sample sequencing read run."""
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    
    # We will generate:
    # - 150 reads of Pseudoliparis swirei (Mariana snailfish)
    # - 100 reads of Bentocodon pedunculata (jellyfish)
    # - 80 reads of Euplectella aspergillum (sponge)
    # - 70 reads of Bassozetus compressus (cusk-eel)
    # - 50 reads of Coryphaenoides armatus (grenadier)
    # - 30 reads of Chrysogorgia coral (with slight sequencing errors)
    # - 40 reads of a completely unknown Hadal Liparidae clade (Centroid mutated by 15% from swirei) -> will be classified as unassigned and clustered by DBSCAN/HDBSCAN!
    # - 30 reads of an extreme thermo-resistant Archaea-like novel sequence -> will form another cluster!
    # - 10 noise reads (totally random sequence)

    read_plans = [
        {"species_idx": 0, "count": 150, "mutation": 0.01, "is_known": True},  # swirei
        {"species_idx": 3, "count": 100, "mutation": 0.01, "is_known": True},  # Jellyfish
        {"species_idx": 7, "count": 80, "mutation": 0.01, "is_known": True},   # Sponge
        {"species_idx": 1, "count": 70, "mutation": 0.02, "is_known": True},   # Cusk-eel
        {"species_idx": 2, "count": 50, "mutation": 0.02, "is_known": True},   # Grenadier
        {"species_idx": 4, "count": 30, "mutation": 0.03, "is_known": True},   # Coral
        
        # UC-017 Hadal Liparidae variant (Novel)
        {"species_idx": 0, "count": 40, "mutation": 0.18, "is_known": False, "label": "UC-017_Novel_Snailfish"},
        # UC-042 Thermo-resistant Archaeon (Novel)
        {"species_idx": 0, "count": 30, "mutation": 0.50, "is_known": False, "label": "UC-042_Novel_Archaea", "custom_seed": "GGGGCCCCAAAAATTTT" * 8},
        
        # Noise
        {"species_idx": 0, "count": 10, "mutation": 0.90, "is_known": False, "label": "Noise"}
    ]

    with open(output_path, "w") as f:
        read_idx = 0
        for plan in read_plans:
            count = plan["count"]
            is_known = plan["is_known"]
            
            if "custom_seed" in plan:
                seed = plan["custom_seed"]
            else:
                seed = REFERENCE_SPECIES[plan["species_idx"]]["seed_sequence"]
                
            for c in range(count):
                read_idx += 1
                seq_id = f"SRR_EDNA_{read_idx:04d}"
                mutated = mutate_sequence(seed, mutation_rate=plan["mutation"])
                
                # Create fake PHRED quality scores (ASCII ords between 53 and 73, i.e., Q20 to Q40)
                quality = "".join(chr(random.randint(53, 73)) for _ in range(len(mutated)))
                
                # Write to FASTQ
                f.write(f"@{seq_id}\n{mutated}\n+\n{quality}\n")


def generate_all_test_assets():
    """Wrapper to generate reference DB, train classifier, and build test sample."""
    print("Generating synthetic test assets for DeepSea BioAI platform...")
    
    # Calculate base directories
    CURRENT_DIR = os.path.dirname(os.path.abspath(__file__)) # utils folder
    BACKEND_DIR = os.path.dirname(CURRENT_DIR) # backend folder
    BASE_DIR = os.path.dirname(BACKEND_DIR) # SIH root
    
    # 1. Generate Ref DB
    ref_dir = os.path.join(BASE_DIR, "data", "references")
    ref_seqs, taxon_labels, taxonomy_lineages = generate_reference_db(ref_dir)
    print(f"Generated {len(ref_seqs)} reference sequences representing {len(set(taxon_labels))} species.")

    # 2. Train Taxonomic Classifier
    print("Training Naive Bayes taxonomic classifier...")
    classifier = TaxonomicClassifier(confidence_threshold=0.7)
    train_summary = classifier.train(ref_seqs, taxon_labels, taxonomy_lineages)
    
    model_dir = os.path.join(BASE_DIR, "backend", "models")
    classifier.save(model_dir)
    print(f"Trained and saved model to {model_dir}")
    print(f"Summary: {train_summary}")

    # 3. Generate test sample FASTQ file
    test_dir = os.path.join(BASE_DIR, "data", "test")
    fastq_path = os.path.join(test_dir, "sample_edna.fastq")
    generate_test_sample_fastq(fastq_path)
    print(f"Generated raw test sample FASTQ file at {fastq_path}")
    print("All assets generated successfully!")


if __name__ == "__main__":
    generate_all_test_assets()
