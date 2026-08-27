"""
Sequence I/O utilities for FASTA/FASTQ parsing.

Handles reading, validating, and extracting sequences from standard
bioinformatics file formats used in eDNA studies.
"""

import os
import gzip
import re
from dataclasses import dataclass, field
from typing import Generator


@dataclass
class SequenceRecord:
    """A single sequence record from a FASTA or FASTQ file."""
    id: str
    description: str
    sequence: str
    quality: str | None = None  # Only for FASTQ

    @property
    def length(self) -> int:
        return len(self.sequence)

    @property
    def gc_content(self) -> float:
        if not self.sequence:
            return 0.0
        gc = sum(1 for base in self.sequence.upper() if base in ("G", "C"))
        return gc / len(self.sequence)

    @property
    def mean_quality_score(self) -> float | None:
        """Calculate mean PHRED quality score from quality string."""
        if not self.quality:
            return None
        scores = [ord(c) - 33 for c in self.quality]  # PHRED+33 encoding
        return sum(scores) / len(scores) if scores else 0.0

    @property
    def ambiguous_base_count(self) -> int:
        """Count non-ATCG bases (N, R, Y, etc.)."""
        return sum(1 for b in self.sequence.upper() if b not in "ATCG")


@dataclass
class ParseResult:
    """Result of parsing a sequence file."""
    sequences: list[SequenceRecord] = field(default_factory=list)
    format_detected: str = "unknown"  # "fasta" or "fastq"
    total_count: int = 0
    total_bases: int = 0
    errors: list[str] = field(default_factory=list)

    @property
    def mean_length(self) -> float:
        if not self.sequences:
            return 0.0
        return self.total_bases / self.total_count


def detect_format(filepath: str) -> str:
    """Detect whether a file is FASTA or FASTQ based on the first character."""
    open_fn = gzip.open if filepath.endswith(".gz") else open
    mode = "rt" if filepath.endswith(".gz") else "r"

    try:
        with open_fn(filepath, mode, encoding="utf-8-sig", errors="replace") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                # Handle FASTA (starts with '>') or FASTQ (starts with '@')
                if line.startswith(">"):
                    return "fasta"
                elif line.startswith("@"):
                    return "fastq"
                else:
                    return "unknown"
    except Exception:
        return "unknown"
    return "unknown"


def _clean_sequence(raw_seq: str) -> str:
    """Normalize sequence string: uppercase, RNA U->T, remove gaps and whitespace."""
    return (
        raw_seq.upper()
        .replace("U", "T")
        .replace("-", "")
        .replace(".", "")
        .replace("~", "")
        .replace(" ", "")
        .replace("\t", "")
        .replace("\r", "")
        .replace("\n", "")
    )


def parse_fasta(filepath: str) -> Generator[SequenceRecord, None, None]:
    """Parse a FASTA file and yield SequenceRecord objects with robust encoding and character cleaning."""
    open_fn = gzip.open if filepath.endswith(".gz") else open
    mode = "rt" if filepath.endswith(".gz") else "r"

    current_id = None
    current_desc = ""
    current_seq_parts: list[str] = []

    with open_fn(filepath, mode, encoding="utf-8-sig", errors="replace") as f:
        for line in f:
            line = line.strip()
            if not line:
                continue

            if line.startswith(">"):
                # Yield previous record if exists
                if current_id is not None:
                    cleaned_seq = _clean_sequence("".join(current_seq_parts))
                    yield SequenceRecord(
                        id=current_id,
                        description=current_desc,
                        sequence=cleaned_seq,
                    )

                # Parse new header (remove leading '>')
                header = line.lstrip(">").strip()
                parts = header.split(None, 1)
                current_id = parts[0] if parts else "unnamed_seq"
                current_desc = parts[1] if len(parts) > 1 else ""
                current_seq_parts = []
            else:
                current_seq_parts.append(line)

    # Yield last record
    if current_id is not None:
        cleaned_seq = _clean_sequence("".join(current_seq_parts))
        yield SequenceRecord(
            id=current_id,
            description=current_desc,
            sequence=cleaned_seq,
        )


def parse_fastq(filepath: str) -> Generator[SequenceRecord, None, None]:
    """Parse a FASTQ file and yield SequenceRecord objects with robust encoding."""
    open_fn = gzip.open if filepath.endswith(".gz") else open
    mode = "rt" if filepath.endswith(".gz") else "r"

    with open_fn(filepath, mode, encoding="utf-8-sig", errors="replace") as f:
        while True:
            # Line 1: Header
            header = f.readline()
            if not header:
                break
            header = header.strip()
            if not header or not header.startswith("@"):
                continue

            # Line 2: Sequence
            raw_seq = f.readline().strip()
            sequence = _clean_sequence(raw_seq)

            # Line 3: Plus line (separator)
            f.readline()

            # Line 4: Quality scores
            quality = f.readline().strip()

            # Parse header
            header_content = header.lstrip("@").strip()
            parts = header_content.split(None, 1)
            seq_id = parts[0] if parts else "unnamed_seq"
            desc = parts[1] if len(parts) > 1 else ""

            yield SequenceRecord(
                id=seq_id,
                description=desc,
                sequence=sequence,
                quality=quality,
            )


def parse_sequence_file(filepath: str) -> ParseResult:
    """
    Auto-detect format and parse a sequence file (FASTA or FASTQ).
    Handles PR2, SILVA, NCBI, and custom eDNA datasets.
    Returns a ParseResult with all sequences and metadata.
    """
    if not os.path.exists(filepath):
        return ParseResult(errors=[f"File not found: {filepath}"])

    fmt = detect_format(filepath)
    if fmt == "unknown":
        return ParseResult(errors=[f"Unrecognized file format: {filepath}. Expected FASTA or FASTQ."])

    result = ParseResult(format_detected=fmt)
    parser = parse_fasta if fmt == "fasta" else parse_fastq

    # DNA + RNA + standard IUPAC ambiguity codes
    valid_dna_pattern = re.compile(r"^[ATCGUNRYSWKMBDHV]+$", re.IGNORECASE)

    try:
        for record in parser(filepath):
            # Basic validation
            if not record.sequence:
                result.errors.append(f"Empty sequence for record: {record.id}")
                continue

            # Check for valid DNA/RNA characters
            if not valid_dna_pattern.match(record.sequence):
                result.errors.append(
                    f"Invalid characters in sequence {record.id}"
                )
                continue

            result.sequences.append(record)
            result.total_count += 1
            result.total_bases += record.length

    except Exception as e:
        result.errors.append(f"Parse error: {str(e)}")

    return result


def validate_sequence_file(filepath: str) -> dict:
    """
    Quick validation of a sequence file without loading all sequences.
    Returns summary statistics and any validation errors.
    """
    fmt = detect_format(filepath)
    if fmt == "unknown":
        return {
            "valid": False,
            "format": "unknown",
            "error": "Could not detect file format. Expected FASTA or FASTQ.",
        }

    # Quick scan to count sequences
    count = 0
    total_bases = 0
    errors = []

    parser = parse_fasta if fmt == "fasta" else parse_fastq
    try:
        for record in parser(filepath):
            count += 1
            total_bases += record.length
            if count >= 100000:  # Safety limit for validation scan
                break
    except Exception as e:
        errors.append(str(e))

    return {
        "valid": len(errors) == 0 and count > 0,
        "format": fmt,
        "sequence_count": count,
        "total_bases": total_bases,
        "mean_length": total_bases / count if count > 0 else 0,
        "errors": errors,
    }
