"use client";

import React, { useState, useEffect } from "react";
import {
  Play,
  Upload,
  Clock,
  Sparkles,
  Cpu,
  Save,
  CheckCircle,
  FileSpreadsheet,
  AlertCircle,
  Dna,
} from "lucide-react";

export default function NewAnalysis() {
  // Pipeline simulation states
  const [pipelineStatus, setPipelineStatus] = useState<"idle" | "running" | "complete">("idle");
  const [progress, setProgress] = useState(0);
  const [activeStep, setActiveStep] = useState(-1);
  const [sampleId, setSampleId] = useState("MAR-2023-SEQ-04");
  const [location, setLocation] = useState("Mariana Trench Sector 7");
  const [depth, setDepth] = useState("6400");
  const [date, setDate] = useState("2026-08-17");

  const [modules, setModules] = useState({
    taxonomy: true,
    novel: true,
    abundance: true,
    correlation: false,
  });

  const steps = [
    { label: "Data Upload", desc: "Awaiting files..." },
    { label: "Quality Control", desc: "Trimming & filtering" },
    { label: "Denoising", desc: "Error correction" },
    { label: "AI Representation", desc: "Vector embedding extraction" },
    { label: "Classification", desc: "Database matching" },
    { label: "Novelty Detection", desc: "Anomaly scoring" },
    { label: "Abundance", desc: "Quantification" },
    { label: "Biodiversity Indexing", desc: "Final report generation" },
  ];

  // Pipeline simulation effect
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (pipelineStatus === "running") {
      interval = setInterval(() => {
        setProgress((prev) => {
          const next = prev + 1.25; // 80 intervals of 1.25% = 100%
          if (next >= 100) {
            clearInterval(interval);
            setPipelineStatus("complete");
            return 100;
          }
          // Update active step based on progress
          const stepIndex = Math.floor((next / 100) * steps.length);
          setActiveStep(stepIndex);
          return next;
        });
      }, 150); // Total ~12 seconds simulation
    }
    return () => clearInterval(interval);
  }, [pipelineStatus]);

  const handleStartPipeline = () => {
    if (pipelineStatus === "running") return;
    setPipelineStatus("running");
    setProgress(0);
    setActiveStep(0);
  };

  const handleReset = () => {
    setPipelineStatus("idle");
    setProgress(0);
    setActiveStep(-1);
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
          <button
            onClick={handleStartPipeline}
            disabled={pipelineStatus === "running"}
            className="px-4 py-2 bg-primary hover:bg-primary-container text-white text-xs font-bold uppercase rounded-lg transition-colors shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4 fill-white" />
            Execute Pipeline
          </button>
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
              <div className="border-2 border-dashed border-outline-variant rounded-xl flex flex-col items-center justify-center p-6 text-center hover:border-primary hover:bg-surface-container-low transition-all cursor-pointer group min-h-[220px]">
                <Upload className="w-10 h-10 text-secondary group-hover:text-primary mb-4 transition-colors" />
                <p className="text-sm font-semibold text-on-surface mb-1">
                  Drag and drop sequence files here
                </p>
                <p className="text-xs text-secondary font-mono mb-4">
                  Supported formats: .fasta, .fastq, .gz
                </p>
                <button className="px-4 py-1.5 rounded-full bg-surface-variant text-on-surface-variant text-[11px] font-bold uppercase group-hover:bg-primary-container group-hover:text-on-primary transition-colors">
                  Browse Files
                </button>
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
                    placeholder="e.g., MAR-2023-SEQ-01"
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
                      placeholder="e.g., 4000"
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
                    <span className="w-3.5 h-3.5 rounded-full bg-primary-container text-white flex items-center justify-center text-[9px] font-bold" title="Deep learning structural/sequence analysis for novel placements">?</span>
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
                  onChange={(e) => setModules({ ...modules, correlation: e.target.checked })}
                  className="mt-1 w-4 h-4 text-primary border-outline rounded focus:ring-primary-container"
                />
                <div>
                  <p className="text-sm font-bold text-on-surface">Spatial/Temporal Correlation</p>
                  <p className="text-xs text-secondary mt-1">
                    Compare against historical metadata for regional trends.
                  </p>
                </div>
              </label>
            </div>
          </section>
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
                    : "bg-surface-container text-secondary"
                }`}
              >
                {pipelineStatus}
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
                <span>{pipelineStatus === "complete" ? "Analysis Complete!" : pipelineStatus === "running" ? "Processing..." : "System Ready"}</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <div className="w-full h-2 bg-outline-variant/30 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${
                    pipelineStatus === "complete" ? "bg-emerald-500" : "bg-primary"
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
