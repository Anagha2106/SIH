# 🔬 DeepSea BioAI Explorer

> **SIH 2026 Project (Problem Statement: DJS_26_SW_15)**
> Identifying Taxonomy and Assessing Biodiversity from eDNA Datasets in Hadal & Deep-Sea Environments.

An AI-driven bioinformatics platform that accepts raw environmental DNA (eDNA) sequences, performs quality control, represents sequences as biological vector embeddings, performs taxonomic classification, and runs density-based unsupervised clustering to detect potentially novel/unassigned deep-sea eukaryote taxa directly from samples.

---

## 🚀 Key Features

1. **Raw File Processing**: Support for standard genomic FASTA/FASTQ sequence formats.
2. **Quality Control & Denoising**: Filtering of reads based on length thresholds, PHRED quality scores, and ambiguous base count, with exact duplicate dereplication.
3. **k-mer Feature Representation**: Vectorizing nucleotide sequences into 1024-dimensional relative frequency profiles (5-mers).
4. **Multinomial Naive Bayes Taxonomy Profiling**: Algorithmic classifier trained on global marine reference databases (SILVA, PR2) to assign reads to known taxonomic ranks (Domain down to Species).
5. **Divergent & Novel Taxa Clustering**: Uses Cosine Similarity Validation to flag sequences deviating from known references, then groups them using density-based unsupervised clustering (DBSCAN/HDBSCAN) to identify candidate novel species.
6. **Ecological Metrics Calculation**: Instant calculation of observed richness (S), Shannon index (H'), Simpson index (1-D), and Pielou's evenness (J').
7. **Abundance Profiling**: Stacked bar charts and tables showing relative and raw abundances at all taxonomic levels.
8. **Geospatial & Historical Integration**: Map overlay of deep-sea coordinate coordinates and warning banners highlighting temporal biological shifts.

---

## 📐 Platform Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                     │
│   Dashboard │ Upload │ Taxonomy │ Abundance │ Spatial     │
└─────────────────────┬───────────────────────────────────┘
                      │ REST API calls (Port 8000)
                      ▼
┌─────────────────────────────────────────────────────────┐
│              BACKEND API (FastAPI / Python)               │
│                                                           │
│   POST /api/upload     →  File validation + storage       │
│   POST /api/analyze    →  Starts background pipeline      │
│   GET  /api/status/:id →  Poll progress & get status      │
│   GET  /api/results/:id→  Returns final results JSON      │
│   GET  /api/export/:id →  CSV download of abundance table │
└─────────────────────┬───────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────┐
│            ANALYSIS ORCHESTRATOR (Python)                 │
│                                                           │
│   Step 1: Sequence QC & Preprocessing                     │
│           └── biopython length, PHRED, & dereplication    │
│   Step 2: Sequence Representation                         │
│           └── k-mer frequency vectors (k=5)               │
│   Step 3: Taxonomic Classification                        │
│           └── Multinomial Naive Bayes                     │
│   Step 4: Novel Taxa Detection                            │
│           └── Cosine similarity filter + HDBSCAN/DBSCAN   │
│   Step 5: Abundance Estimation                            │
│           └── Read counts per taxon                       │
│   Step 6: Biodiversity Indexing                           │
│           └── Shannon, Simpson, richness, evenness        │
└────────────────────────────────────────────────┘
```

---

## 📂 Repository Structure

- `app/` - Next.js frontend pages (App Router)
- `components/` - Shared UI layout wrappers
- `lib/` - Frontend API service layer
- `backend/` - Python FastAPI backend
  - `main.py` - API routing and request handlers
  - `pipeline/` - Core bioinformatics pipeline steps
    - `qc.py` - Sequence filtering and dereplication
    - `features.py` - k-mer vector extraction
    - `classifier.py` - Naive Bayes class + cosine thresholding
    - `clustering.py` - Unsupervised clustering and novelty scoring
    - `abundance.py` - Count calculations
    - `biodiversity.py` - Shannon, Simpson, evenness calculations
    - `orchestrator.py` - End-to-end execution flow
  - `utils/` - Bioinformatics I/O and mock generators
    - `sequence_io.py` - FASTA/FASTQ reader and validator
    - `generate_test_data.py` - Mock reference DB + FASTQ sample generator
  - `models/` - Saved pre-trained model binary (.pkl)
- `data/` - Input uploads and pipeline result storage

---

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.9+
- Node.js 18+

### 1. Backend Setup

```bash
# Navigate to project root
cd SIH

# Set up virtual environment
python -m venv venv
venv\Scripts\activate   # Windows Powershell

# Install dependencies
pip install -r backend/requirements.txt

# Generate synthetic reference databases & pre-train model
python -m backend.utils.generate_test_data

# Start FastAPI dev server (port 8000)
uvicorn backend.main:app --port 8000 --reload
```

### 2. Frontend Setup

```bash
# Navigate to project root
cd SIH

# Install node dependencies
npm install

# Start Next.js dev server (port 3000)
npm run dev
```

---

## 🧪 Demonstration Guide

For the SIH jury presentation:

1. Open `http://localhost:3000` in the browser.
2. Go to **New Analysis**.
3. Click the drag-and-drop zone to open your file selector.
4. Select `data/test/sample_edna.fastq` (generated automatically during setup).
5. Click **Execute Pipeline**.
6. Watch the pipeline tracker update in real-time as it parses, runs QC, classifies, and clusters the sequences on the backend.
7. Click **View Dashboard** upon completion to review live metrics calculated from the sample.
8. Navigate to **Taxonomy & Novel Taxa** to explore the collapsible taxonomy tree and inspect the detected novel cluster (`UC-000` representing a Pseudoliparis variant).
9. Navigate to **Abundance & Biodiversity** to inspect the relative abundance Chart.js bar chart and download the CSV report.
