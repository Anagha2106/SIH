"""
Quality Control module for eDNA sequence preprocessing.

Implements filtering and trimming operations on raw sequencing reads:
- Length filtering (min/max)
- Quality score filtering (mean PHRED threshold)
- Ambiguous base filtering (max N count)
- Dereplication (exact duplicate removal)
- Basic adapter/primer trimming
"""

from dataclasses import dataclass, field
from backend.utils.sequence_io import SequenceRecord


@dataclass
class QCConfig:
    """Configuration for quality control parameters."""
    min_length: int = 50
    max_length: int = 10000
    min_quality: float = 20.0          # Minimum mean PHRED score
    max_ambiguous_bases: int = 50      # Maximum N/ambiguous bases allowed
    max_homopolymer_length: int = 25   # Max consecutive same-base run
    dereplicate: bool = True           # Remove exact duplicates
    trim_primers: bool = False         # Trim known primer sequences
    primer_forward: str = ""
    primer_reverse: str = ""


@dataclass
class QCStats:
    """Statistics from the QC process."""
    input_count: int = 0
    passed_count: int = 0
    failed_length: int = 0
    failed_quality: int = 0
    failed_ambiguous: int = 0
    failed_homopolymer: int = 0
    duplicates_removed: int = 0
    total_bases_before: int = 0
    total_bases_after: int = 0

    @property
    def pass_rate(self) -> float:
        if self.input_count == 0:
            return 0.0
        return self.passed_count / self.input_count

    @property
    def rejection_summary(self) -> dict:
        return {
            "length_filter": self.failed_length,
            "quality_filter": self.failed_quality,
            "ambiguous_filter": self.failed_ambiguous,
            "homopolymer_filter": self.failed_homopolymer,
            "duplicates": self.duplicates_removed,
        }

    def to_dict(self) -> dict:
        return {
            "input_count": self.input_count,
            "passed_count": self.passed_count,
            "pass_rate": round(self.pass_rate, 4),
            "failed_length": self.failed_length,
            "failed_quality": self.failed_quality,
            "failed_ambiguous": self.failed_ambiguous,
            "failed_homopolymer": self.failed_homopolymer,
            "duplicates_removed": self.duplicates_removed,
            "total_bases_before": self.total_bases_before,
            "total_bases_after": self.total_bases_after,
        }


def _find_max_homopolymer(sequence: str) -> int:
    """Find the length of the longest homopolymer run in a sequence."""
    if not sequence:
        return 0
    max_run = 1
    current_run = 1
    for i in range(1, len(sequence)):
        if sequence[i] == sequence[i - 1]:
            current_run += 1
            max_run = max(max_run, current_run)
        else:
            current_run = 1
    return max_run


def _trim_primer(sequence: str, quality: str | None, primer: str) -> tuple[str, str | None]:
    """Trim a primer sequence from the beginning of a read if found."""
    if not primer or not sequence.startswith(primer):
        return sequence, quality
    trim_len = len(primer)
    trimmed_seq = sequence[trim_len:]
    trimmed_qual = quality[trim_len:] if quality else None
    return trimmed_seq, trimmed_qual


def run_qc(
    sequences: list[SequenceRecord],
    config: QCConfig | None = None,
) -> tuple[list[SequenceRecord], QCStats]:
    """
    Run quality control on a list of sequence records.

    Returns:
        Tuple of (passed_sequences, qc_statistics)
    """
    if config is None:
        config = QCConfig()

    stats = QCStats()
    stats.input_count = len(sequences)

    passed: list[SequenceRecord] = []
    seen_sequences: set[str] = set()

    for record in sequences:
        stats.total_bases_before += record.length

        # --- Optional primer trimming ---
        seq = record.sequence
        qual = record.quality

        if config.trim_primers:
            if config.primer_forward:
                seq, qual = _trim_primer(seq, qual, config.primer_forward)
            # For reverse primer, check end of sequence (reverse complement)
            if config.primer_reverse and seq.endswith(config.primer_reverse):
                trim_len = len(config.primer_reverse)
                seq = seq[:-trim_len]
                qual = qual[:-trim_len] if qual else None

        # Create a working copy with trimmed sequence
        working = SequenceRecord(
            id=record.id,
            description=record.description,
            sequence=seq,
            quality=qual,
        )

        # --- Filter 1: Length ---
        if working.length < config.min_length or working.length > config.max_length:
            stats.failed_length += 1
            continue

        # --- Filter 2: Quality score (FASTQ only) ---
        if working.quality is not None:
            mean_q = working.mean_quality_score
            if mean_q is not None and mean_q < config.min_quality:
                stats.failed_quality += 1
                continue

        # --- Filter 3: Ambiguous bases ---
        if working.ambiguous_base_count > config.max_ambiguous_bases:
            stats.failed_ambiguous += 1
            continue

        # --- Filter 4: Homopolymer runs ---
        if _find_max_homopolymer(working.sequence) > config.max_homopolymer_length:
            stats.failed_homopolymer += 1
            continue

        # --- Filter 5: Dereplication ---
        if config.dereplicate:
            if working.sequence in seen_sequences:
                stats.duplicates_removed += 1
                continue
            seen_sequences.add(working.sequence)

        # Passed all filters
        passed.append(working)
        stats.total_bases_after += working.length

    stats.passed_count = len(passed)
    return passed, stats
