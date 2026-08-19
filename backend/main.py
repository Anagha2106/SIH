"""
FastAPI Server for DeepSea BioAI eDNA Pipeline.

Provides REST APIs for:
- File upload (FASTA/FASTQ)
- Starting eDNA analysis jobs
- Polling analysis progress
- Retrieval of classification, abundance, biodiversity, and novelty cluster results
- Exporting results as CSV
"""

import os
import uuid
import threading
from typing import Dict, Any
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse

from backend.pipeline.classifier import TaxonomicClassifier
from backend.pipeline.qc import QCConfig
from backend.pipeline.orchestrator import run_full_pipeline

app = FastAPI(title="DeepSea BioAI API", version="1.0.0")

# Enable CORS for Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Setup directories
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BASE_DIR = os.path.dirname(CURRENT_DIR) # parent of backend is SIH root
UPLOAD_DIR = os.path.join(BASE_DIR, "data", "uploads")
RESULTS_DIR = os.path.join(BASE_DIR, "data", "results")
MODEL_DIR = os.path.join(BASE_DIR, "backend", "models")

os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(RESULTS_DIR, exist_ok=True)

# Global in-memory job tracker
# In production this would be SQLite/Redis, but for a prototype, an in-memory dict + threads is perfect.
jobs: Dict[str, Dict[str, Any]] = {}

# Load pre-trained classifier
classifier = TaxonomicClassifier()
if os.path.exists(os.path.join(MODEL_DIR, "nb_model.pkl")):
    try:
        classifier.load(MODEL_DIR)
        print("Taxonomic classifier loaded successfully!")
    except Exception as e:
        print(f"Error loading classifier: {e}. Run generate_test_data.py first.")
else:
    print("Classifier model not found. API running without pre-trained model.")


def run_pipeline_thread(job_id: str, filepath: str, modules_config: Dict[str, bool]):
    """Background thread function to execute the orchestrator."""
    jobs[job_id]["status"] = "running"
    
    # Configure QC options based on requested modules
    qc_config = QCConfig()
    qc_config.dereplicate = True
    
    def progress_callback(step_name: str, progress_pct: float):
        jobs[job_id]["step"] = step_name
        jobs[job_id]["progress"] = progress_pct

    try:
        # Run orchestrator
        results, status = run_full_pipeline(
            filepath=filepath,
            classifier=classifier,
            qc_config=qc_config,
            progress_callback=progress_callback
        )
        
        jobs[job_id]["status"] = status
        if status == "completed":
            jobs[job_id]["results"] = results
            # Save results to disk
            results_path = os.path.join(RESULTS_DIR, f"{job_id}.json")
            import json
            with open(results_path, "w") as f:
                json.dump(results, f, indent=2)
        else:
            jobs[job_id]["error"] = results.get("error", "Unknown pipeline error")
            
    except Exception as e:
        jobs[job_id]["status"] = "failed"
        jobs[job_id]["error"] = str(e)
        jobs[job_id]["progress"] = 100.0


@app.get("/")
def read_root():
    return {"message": "DeepSea BioAI eDNA Pipeline Server is online!"}


@app.post("/api/upload")
async def upload_file(file: UploadFile = File(...)):
    """Upload raw FASTA/FASTQ genomic sequencing files."""
    try:
        filename = file.filename
        if not filename:
            raise HTTPException(status_code=400, detail="Invalid filename")
            
        file_id = str(uuid.uuid4())
        # Keep original extension
        ext = os.path.splitext(filename)[1]
        saved_filename = f"{file_id}{ext}"
        filepath = os.path.join(UPLOAD_DIR, saved_filename)
        
        # Save file to disk
        with open(filepath, "wb") as buffer:
            while content := await file.read(1024 * 1024):  # 1MB chunks
                buffer.write(content)
                
        # Validate format
        from backend.utils.sequence_io import detect_format
        fmt = detect_format(filepath)
        if fmt == "unknown":
            os.remove(filepath)
            raise HTTPException(status_code=400, detail="Unrecognized format. Upload FASTA or FASTQ.")

        return {
            "file_id": file_id,
            "filename": filename,
            "format": fmt,
            "filepath": filepath,
            "size": os.path.getsize(filepath)
        }
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=f"Upload failed: {str(e)}")


@app.post("/api/analyze")
def start_analysis(
    filepath: str = Form(...),
    sample_id: str = Form(...),
    location: str = Form(...),
    depth: str = Form(...),
    date: str = Form(...),
    module_taxonomy: bool = Form(True),
    module_novel: bool = Form(True),
    module_abundance: bool = Form(True),
    module_correlation: bool = Form(False)
):
    """Trigger the bioinformatics and ML pipeline for an uploaded file."""
    if not os.path.exists(filepath):
        raise HTTPException(status_code=404, detail="Uploaded file not found on server")

    job_id = str(uuid.uuid4())
    
    # Initialize job state
    jobs[job_id] = {
        "job_id": job_id,
        "sample_id": sample_id,
        "location": location,
        "depth": depth,
        "date": date,
        "status": "idle",
        "step": "Initializing",
        "progress": 0.0,
        "results": None,
        "error": None
    }
    
    modules_config = {
        "taxonomy": module_taxonomy,
        "novel": module_novel,
        "abundance": module_abundance,
        "correlation": module_correlation
    }

    # Start pipeline in a separate daemon thread
    thread = threading.Thread(
        target=run_pipeline_thread,
        args=(job_id, filepath, modules_config),
        daemon=True
    )
    thread.start()

    return {"job_id": job_id, "status": "started"}


@app.get("/api/status/{job_id}")
def get_job_status(job_id: str):
    """Poll the status and progress of a running pipeline job."""
    if job_id not in jobs:
        # Check if completed job results exist on disk
        results_path = os.path.join(RESULTS_DIR, f"{job_id}.json")
        if os.path.exists(results_path):
            import json
            with open(results_path) as f:
                res = json.load(f)
            return {
                "job_id": job_id,
                "status": "completed",
                "progress": 100.0,
                "step": "Analysis Complete",
                "results": res
            }
        raise HTTPException(status_code=404, detail="Job not found")
        
    job_info = jobs[job_id]
    return {
        "job_id": job_id,
        "status": job_info["status"],
        "step": job_info["step"],
        "progress": job_info["progress"],
        "error": job_info["error"],
        "results": job_info["results"]
    }


@app.get("/api/results/{job_id}")
def get_job_results(job_id: str):
    """Retrieve final analysis results for a completed job."""
    results_path = os.path.join(RESULTS_DIR, f"{job_id}.json")
    if os.path.exists(results_path):
        import json
        with open(results_path) as f:
            return json.load(f)
            
    if job_id in jobs and jobs[job_id]["status"] == "completed":
        return jobs[job_id]["results"]
        
    raise HTTPException(status_code=404, detail="Results not ready or job not found")


@app.get("/api/export/{job_id}")
def export_results(job_id: str):
    """Export abundance results as a downloadable CSV file."""
    results_path = os.path.join(RESULTS_DIR, f"{job_id}.json")
    
    results = None
    if os.path.exists(results_path):
        import json
        with open(results_path) as f:
            results = json.load(f)
    elif job_id in jobs and jobs[job_id]["status"] == "completed":
        results = jobs[job_id]["results"]

    if not results:
        raise HTTPException(status_code=404, detail="Results not found or analysis incomplete")

    # Generate CSV in memory
    import io
    import csv
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow(["Taxon Name", "Rank", "Read Count", "Relative Abundance (%)", "Domain", "Phylum", "Class", "Order", "Family", "Genus"])
    
    # Rows
    top_taxa = results.get("abundance", {}).get("top_taxa", [])
    for taxon in top_taxa:
        lineage = taxon.get("lineage", {})
        writer.writerow([
            taxon.get("name"),
            taxon.get("rank"),
            taxon.get("count"),
            taxon.get("percentage"),
            lineage.get("domain", ""),
            lineage.get("phylum", ""),
            lineage.get("class", ""),
            lineage.get("order", ""),
            lineage.get("family", ""),
            lineage.get("genus", "")
        ])
        
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=abundance_{job_id}.csv"}
    )
