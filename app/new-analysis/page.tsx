"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Play,
  Upload,
  CheckCircle,
  AlertCircle,
  FileSpreadsheet,
  Dna,
  RefreshCw,
  Eye,
} from "lucide-react";
import { uploadSequenceFile, triggerAnalysis, fetchJobStatus } from "@/lib/api";

export default function NewAnalysis() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form inputs
  const [sampleId, setSampleId] = useState("MAR-2026-SEQ-04");
  const [location, setLocation] = useState("Mariana Trench Sector 7");
  const [depth, setDepth] = useState("6400");
  const [date, setDate] = useState("2026-08-17");
  
  // Selected file state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<"idle" | "uploading" | "uploaded" | "error">("idle");
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedFilePath, setUploadedFilePath] = useState<string | null>(null);

  // Pipeline states
  const [pipelineStatus, setPipelineStatus] = useState<"idle" | "running" | "complete" | "error">("idle");
  const [progress, setProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(-1);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);

  const [modules, setModules] = useState({
    taxonomy: true,
    novel: true,
    abundance: true,
    correlation: false,
  });

  const steps = [
    { label: "Data Upload", desc: "Verifying genomic sequence file..." },
    { label: "Quality Control", desc: "Length & PHRED score filtering" },
    { label: "Denoising", desc: "Removing duplicate reads" },
    { label: "AI Representation", desc: "Extracting 5-mer vector embeddings" },
    { label: "Classification", desc: "Naive Bayes taxonomy profiling" },
    { label: "Novelty Detection", desc: "HDBSCAN clustering on unassigned" },
    { label: "Abundance", desc: "Normalizing read frequencies" },
    { label: "Biodiversity Indexing", desc: "Calculating Shannon & Simpson index" },
  ];

  // Map backend steps to index
  const getStepIndex = (stepName: string) => {
    if (stepName.includes("Upload") || stepName.includes("Parsing")) return 0;
    if (stepName.includes("Quality Control")) return 1;
    if (stepName.includes("Denoising") || stepName.includes("passed")) return 2;
    if (stepName.includes("Representation") || stepName.includes("k-mer")) return 3;
    if (stepName.includes("Taxonomic") || stepName.includes("Classification")) return 4;
    if (stepName.includes("Novelty") || stepName.includes("Clustering")) return 5;
    if (stepName.includes("Abundance")) return 6;
    if (stepName.includes("Biodiversity") || stepName.includes("Complete")) return 7;
    return -1;
  };

  // Poll status during execution
  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (pipelineStatus === "running" && activeJobId) {
      interval = setInterval(async () => {
        try {
          const statusRes = await fetchJobStatus(activeJobId);
          setProgress(statusRes.progress);
          
          const stepIdx = getStepIndex(statusRes.step);
          if (stepIdx !== -1) {
            setActiveStep(stepIdx);
          }

          if (statusRes.status === "completed") {
            setPipelineStatus("complete");
            localStorage.setItem("deepsea_bioai_active_job_id", activeJobId);
            clearInterval(interval);
          } else if (statusRes.status === "failed") {
            setPipelineStatus("error");
            setErrorMessage(statusRes.error || "An unknown error occurred during pipeline execution.");
            clearInterval(interval);
          }
        } catch (err: any) {
          console.error("Polling error:", err);
        }
      }, 1000);
    }

    return () => clearInterval(interval);
  }, [pipelineStatus, activeJobId]);

  // Handle manual file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
      setUploadProgress("idle");
      setUploadError(null);
    }
  };

  // Drag & drop file handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
      setUploadProgress("idle");
      setUploadError(null);
    }
  };

  // Start analysis trigger
  const handleStartPipeline = async () => {
    if (pipelineStatus === "running") return;
    
    if (!selectedFile && !uploadedFilePath) {
      alert("Please upload a FASTA/FASTQ sequence file first.");
      return;
    }

    setPipelineStatus("running");
    setErrorMessage(null);
    setProgress(0);
    setActiveStep(0);

    try {
      let finalFilePath = uploadedFilePath;
      
      // If we haven't uploaded yet, upload now
      if (!finalFilePath && selectedFile) {
        setUploadProgress("uploading");
        const uploadRes = await uploadSequenceFile(selectedFile);
        finalFilePath = uploadRes.filepath;
        setUploadedFilePath(finalFilePath);
        setUploadProgress("uploaded");
      }

      if (!finalFilePath) {
        throw new Error("File path not resolved");
      }

      // Start pipeline job
      const analyzeRes = await triggerAnalysis({
        filepath: finalFilePath,
        sampleId,
        location,
        depth,
        date,
        modules,
      });

      setActiveJobId(analyzeRes.job_id);

    } catch (err: any) {
      console.error(err);
      setPipelineStatus("error");
      setErrorMessage(err.message || "Failed to start pipeline execution.");
    }
  };

  // Reset page
  const handleReset = () => {
    setPipelineStatus("idle");
    setUploadProgress("idle");
    setSelectedFile(null);
    setUploadedFilePath(null);
    setUploadError(null);
    setErrorMessage(null);
    setProgress(0);
    setActiveStep(-1);
    setActiveJobId(null);
  };

  // Helper to trigger hidden file selector click
  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-on-surface tracking-tight">Configure Analysis</h2>
          <p className="text-sm text-secondary mt-1">
            Upload genomic sequences and configure the AI-driven pipeline for taxonomic classification.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleReset}
            className="px-4 py-2 bg-surface-container-lowest text-secondary border border-outline-variant rounded-lg text-xs font-bold uppercase hover:bg-surface-container transition-colors cursor-pointer"
          >
            Reset
          </button>
          
          {pipelineStatus === "complete" ? (
            <button
              onClick={() => router.push("/")}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold uppercase rounded-lg transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              View Dashboard
            </button>
          ) : (
            <button
              onClick={handleStartPipeline}
              disabled={pipelineStatus === "running"}
              className="px-4 py-2 bg-primary hover:bg-primary-container text-white text-xs font-bold uppercase rounded-lg transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Play className="w-4 h-4 fill-white" />
              Execute Pipeline
            </button>
          )}
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Data Input & Modules */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          {/* Data Input & Metadata */}
          <section className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant/50 bg-surface flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-bold">
                1
              </div>
              <h3 className="font-semibold text-on-surface">Data Input &amp; Metadata</h3>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Drag & Drop Zone */}
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={triggerFileSelect}
                className={`border-2 border-dashed rounded-xl flex flex-col items-center justify-center p-6 text-center hover:border-primary hover:bg-surface-container-low transition-all cursor-pointer group min-h-[220px] ${
                  selectedFile ? "border-primary bg-secondary-container/5" : "border-outline-variant"
                }`}
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".fasta,.fastq,.fa,.fq,.fna,.faa,.txt,.gz"
                  className="hidden"
                />
                
                <Upload className={`w-10 h-10 mb-4 transition-colors ${selectedFile ? "text-primary" : "text-secondary group-hover:text-primary"}`} />
                
                {selectedFile ? (
                  <div className="flex flex-col items-center">
                    <p className="text-sm font-semibold text-primary mb-1">
                      File Selected
                    </p>
                    <p className="text-xs text-on-surface font-mono max-w-[220px] truncate mb-1">
                      {selectedFile.name}
                    </p>
                    <p className="text-[10px] text-secondary font-mono mb-4">
                      {Math.round(selectedFile.size / 1024)} KB
                    </p>
                    <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase">
                      Change File
                    </span>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-on-surface mb-1">
                      Drag and drop sequence file here
                    </p>
                    <p className="text-xs text-secondary font-mono mb-4">
                      Supported formats: .fasta, .fastq, .fa, .fna, .gz
                    </p>
                    <button className="px-4 py-1.5 rounded-full bg-surface-variant text-on-surface-variant text-[11px] font-bold uppercase group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
                      Browse Files
                    </button>
                  </>
                )}
              </div>

              {/* Metadata Form */}
              <div className="flex flex-col gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
                    Sample ID
                  </label>
                  <input
                    type="text"
                    value={sampleId}
                    onChange={(e) => setSampleId(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-outline-variant rounded text-sm focus:border-primary outline-none transition-all font-mono"
                    placeholder="e.g., MAR-2026-SEQ-04"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
                      Location
                    </label>
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-outline-variant rounded text-sm focus:border-primary outline-none transition-all"
                      placeholder="Coordinates/Region"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
                      Depth (m)
                    </label>
                    <input
                      type="number"
                      value={depth}
                      onChange={(e) => setDepth(e.target.value)}
                      className="w-full px-3 py-2 bg-surface border border-outline-variant rounded text-sm focus:border-primary outline-none transition-all font-mono"
                      placeholder="e.g., 6400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
                    Collection Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 bg-surface border border-outline-variant rounded text-sm focus:border-primary outline-none transition-all"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Analysis Modules Configuration */}
          <section className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-outline-variant/50 bg-surface flex items-center gap-3">
              <div className="w-6 h-6 rounded-full bg-primary-container text-on-primary flex items-center justify-center text-xs font-bold">
                2
              </div>
              <h3 className="font-semibold text-on-surface">Analysis Modules</h3>
            </div>
            
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Module cards */}
              <label
                className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all ${
                  modules.taxonomy
                    ? "border-primary bg-secondary-container/10"
                    : "border-outline-variant hover:border-primary hover:bg-surface-container-low"
                }`}
              >
                <input
                  type="checkbox"
                  checked={modules.taxonomy}
                  onChange={(e) => setModules({ ...modules, taxonomy: e.target.checked })}
                  className="mt-1 w-4 h-4 text-primary border-outline rounded focus:ring-primary-container"
                />
                <div>
                  <p className="text-sm font-bold text-on-surface">Taxonomy Profiling</p>
                  <p className="text-xs text-secondary mt-1">
                    Standard identification against known global marine databases.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all ${
                  modules.novel
                    ? "border-primary bg-secondary-container/10"
                    : "border-outline-variant hover:border-primary hover:bg-surface-container-low"
                }`}
              >
                <input
                  type="checkbox"
                  checked={modules.novel}
                  onChange={(e) => setModules({ ...modules, novel: e.target.checked })}
                  className="mt-1 w-4 h-4 text-primary border-outline rounded focus:ring-primary-container"
                />
                <div>
                  <p className="text-sm font-bold text-on-surface flex items-center gap-1.5">
                    Novel Taxa Detection
                    <span className="w-3.5 h-3.5 rounded-full bg-primary-container text-white flex items-center justify-center text-[9px] font-bold" title="Unsupervised clustering of unassigned sequences to discover novel clades">?</span>
                  </p>
                  <p className="text-xs text-secondary mt-1">
                    AI-driven identification of potentially undiscovered species.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all ${
                  modules.abundance
                    ? "border-primary bg-secondary-container/10"
                    : "border-outline-variant hover:border-primary hover:bg-surface-container-low"
                }`}
              >
                <input
                  type="checkbox"
                  checked={modules.abundance}
                  onChange={(e) => setModules({ ...modules, abundance: e.target.checked })}
                  className="mt-1 w-4 h-4 text-primary border-outline rounded focus:ring-primary-container"
                />
                <div>
                  <p className="text-sm font-bold text-on-surface">Abundance Estimation</p>
                  <p className="text-xs text-secondary mt-1">
                    Calculate relative read abundance across assigned taxa.
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-3 p-4 border rounded-xl cursor-pointer transition-all ${
                  modules.correlation
                    ? "border-primary bg-secondary-container/10"
                    : "border-outline-variant hover:border-primary hover:bg-surface-container-low"
                }`}
              >
                <input
                  type="checkbox"
                  checked={modules.correlation}
                  disabled
                  className="mt-1 w-4 h-4 text-primary border-outline rounded focus:ring-primary-container opacity-50"
                />
                <div>
                  <p className="text-sm font-bold text-on-surface opacity-50">Spatial/Temporal Correlation</p>
                  <p className="text-xs text-secondary mt-1 opacity-50">
                    Compare against historical metadata for regional trends. (Model coming soon)
                  </p>
                </div>
              </label>
            </div>
          </section>

          {errorMessage && (
            <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold text-sm">Pipeline Error</p>
                <p className="text-xs mt-1">{errorMessage}</p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Pipeline Tracker */}
        <div className="lg:col-span-4">
          <section className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm h-full flex flex-col">
            <div className="px-6 py-4 border-b border-outline-variant/50 bg-surface flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full border border-outline text-secondary flex items-center justify-center text-xs font-bold">
                  3
                </div>
                <h3 className="font-semibold text-on-surface">Pipeline Tracker</h3>
              </div>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                  pipelineStatus === "running"
                    ? "bg-amber-100 text-amber-800"
                    : pipelineStatus === "complete"
                    ? "bg-emerald-100 text-emerald-800"
                    : pipelineStatus === "error"
                    ? "bg-red-100 text-red-800"
                    : "bg-surface-container text-secondary"
                }`}
              >
                {pipelineStatus === "complete" ? "success" : pipelineStatus === "error" ? "failed" : pipelineStatus}
              </span>
            </div>

            {/* Tracker Step Timeline */}
            <div className="p-6 flex-1 overflow-y-auto">
              <div className="relative border-l border-outline-variant ml-3 space-y-6 pb-4">
                {steps.map((step, idx) => {
                  const isCompleted = activeStep > idx || pipelineStatus === "complete";
                  const isCurrent = activeStep === idx && pipelineStatus === "running";
                  return (
                    <div key={idx} className="relative pl-6">
                      <div
                        className={`absolute -left-[9px] top-1.5 w-4 h-4 rounded-full border-2 transition-colors duration-200 ${
                          isCompleted
                            ? "bg-emerald-500 border-emerald-500"
                            : isCurrent
                            ? "bg-primary border-primary animate-pulse"
                            : "bg-surface border-outline-variant"
                        }`}
                      />
                      <p
                        className={`text-sm font-semibold transition-colors duration-200 ${
                          isCompleted
                            ? "text-emerald-700"
                            : isCurrent
                            ? "text-primary font-bold"
                            : "text-secondary"
                        }`}
                      >
                        {step.label}
                      </p>
                      <p className="text-xs text-outline mt-0.5">{step.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Tracker Progress Bar */}
            <div className="p-4 bg-surface-container-low border-t border-outline-variant/50 flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs font-mono font-semibold text-secondary">
                <span>
                  {pipelineStatus === "complete" 
                    ? "Analysis Complete!" 
                    : pipelineStatus === "running" 
                    ? `Processing... (${steps[activeStep]?.label || ""})` 
                    : pipelineStatus === "error"
                    ? "Pipeline Aborted"
                    : "System Ready"}
                </span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="w-full h-2 bg-outline-variant/30 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    pipelineStatus === "complete" 
                      ? "bg-emerald-500" 
                      : pipelineStatus === "error"
                      ? "bg-red-500"
                      : "bg-primary"
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
