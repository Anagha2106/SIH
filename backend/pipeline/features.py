"""
Feature extraction module for eDNA sequences.

Converts raw nucleotide sequences into numerical feature vectors
suitable for machine learning using k-mer frequency profiles.

k-mer approach:
- k=5 produces 4^5 = 1024-dimensional feature vectors
- Each dimension = frequency of a specific 5-nucleotide subsequence
- Biologically meaningful: captures local sequence composition patterns
- Proven effective for taxonomic classification (used in QIIME2, Kraken2)
"""

import numpy as np
from itertools import product
from collections import Counter
from backend.utils.sequence_io import SequenceRecord


# Pre-compute all possible k-mers for a given k
def _generate_kmer_vocabulary(k: int = 5) -> dict[str, int]:
    """Generate all possible k-mers and assign indices."""
    bases = ["A", "T", "C", "G"]
    kmers = ["".join(p) for p in product(bases, repeat=k)]
    return {kmer: idx for idx, kmer in enumerate(kmers)}


# Default vocabulary (5-mers → 1024 dimensions)
KMER_K = 5
KMER_VOCAB = _generate_kmer_vocabulary(KMER_K)
FEATURE_DIM = len(KMER_VOCAB)  # 1024


def extract_kmers(sequence: str, k: int = KMER_K) -> Counter:
    """Extract all k-mers from a sequence and count occurrences."""
    counts = Counter()
    seq = sequence.upper().replace("U", "T").replace("-", "").replace(".", "").replace(" ", "")
    for i in range(len(seq) - k + 1):
        kmer = seq[i:i + k]
        # Skip k-mers containing ambiguous bases
        if all(b in "ATCG" for b in kmer):
            counts[kmer] += 1
    return counts


def sequence_to_kmer_vector(
    sequence: str,
    k: int = KMER_K,
    vocab: dict[str, int] | None = None,
    normalize: bool = True,
) -> np.ndarray:
    """
    Convert a single sequence into a k-mer frequency vector.

    Args:
        sequence: DNA sequence string
        k: k-mer size (default 5)
        vocab: k-mer to index mapping (default: pre-computed 5-mer vocab)
        normalize: whether to normalize to relative frequencies

    Returns:
        numpy array of shape (4^k,) with k-mer frequencies
    """
    if vocab is None:
        vocab = KMER_VOCAB

    dim = len(vocab)
    vector = np.zeros(dim, dtype=np.float64)

    counts = extract_kmers(sequence, k)
    for kmer, count in counts.items():
        if kmer in vocab:
            vector[vocab[kmer]] = count

    if normalize and vector.sum() > 0:
        vector = vector / vector.sum()

    return vector


def sequences_to_feature_matrix(
    sequences: list[SequenceRecord],
    k: int = KMER_K,
    normalize: bool = True,
) -> tuple[np.ndarray, list[str]]:
    """
    Convert a list of sequence records into a feature matrix.

    Args:
        sequences: list of SequenceRecord objects
        k: k-mer size
        normalize: whether to normalize each row

    Returns:
        Tuple of (feature_matrix of shape (N, 4^k), list of sequence IDs)
    """
    vocab = _generate_kmer_vocabulary(k) if k != KMER_K else KMER_VOCAB
    dim = len(vocab)

    n = len(sequences)
    matrix = np.zeros((n, dim), dtype=np.float64)
    seq_ids = []

    for i, record in enumerate(sequences):
        matrix[i] = sequence_to_kmer_vector(record.sequence, k, vocab, normalize)
        seq_ids.append(record.id)

    return matrix, seq_ids


def compute_gc_content_features(sequences: list[SequenceRecord]) -> np.ndarray:
    """Compute GC content for each sequence as an additional feature."""
    return np.array([s.gc_content for s in sequences], dtype=np.float64)


def compute_length_features(sequences: list[SequenceRecord]) -> np.ndarray:
    """Compute sequence length for each sequence as an additional feature."""
    return np.array([s.length for s in sequences], dtype=np.float64)


def get_feature_names(k: int = KMER_K) -> list[str]:
    """Get the list of feature names (k-mer strings) in order."""
    bases = ["A", "T", "C", "G"]
    return ["".join(p) for p in product(bases, repeat=k)]
