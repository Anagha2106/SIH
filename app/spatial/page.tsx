"use client";

import React, { useState, useEffect } from "react";
import {
  Download,
  Filter,
  Map as MapIcon,
  AlertTriangle,
  ChevronRight,
  TrendingUp,
  History,
  Eye,
  Plus,
  Minus,
  ChevronLeft,
  RefreshCw,
} from "lucide-react";
import { fetchJobStatus, PipelineResults } from "@/lib/api";

export default function Spatial() {
  const [stationFilter, setStationFilter] = useState("All Stations");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [pipelineResults, setPipelineResults] = useState<PipelineResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Load active job ID from localStorage
  useEffect(() => {
    const savedJobId = localStorage.getItem("deepsea_bioai_active_job_id");
    if (savedJobId) {
      setActiveJobId(savedJobId);
      loadRealData(savedJobId);
    }
  }, []);

  const loadRealData = async (jobId: string) => {
    setIsLoading(true);
    try {
      const statusRes = await fetchJobStatus(jobId);
      if (statusRes.status === "completed" && statusRes.results) {
        setPipelineResults(statusRes.results);
      }
    } catch (err) {
      console.error("Failed to load spatial data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // --- Spatial History Logs (Real vs Mock fallback) ---
  const baseLog = [
    {
      id: "SMP-8820",
      date: "2026-08-05",
      time: "09:15Z",
      location: "Station Alpha (Trench Base)",
      taxa: "1,180",
      novel: "4",
      status: "Nominal",
      statusColor: "bg-surface-container-high text-secondary border-outline-variant",
    },
    {
      id: "SMP-8795",
      date: "2026-08-01",
      time: "11:00Z",
      location: "Station Beta (Mid-water)",
      taxa: "3,402",
      novel: "2",
      status: "Nominal",
      statusColor: "bg-surface-container-high text-secondary border-outline-variant",
    },
    {
      id: "SMP-8750",
      date: "2026-07-28",
      time: "18:45Z",
      location: "Station Gamma (Ridge)",
      taxa: "890",
      novel: "0",
      status: "Nominal",
      statusColor: "bg-surface-container-high text-secondary border-outline-variant",
    },
  ];

  const historyLog = pipelineResults && activeJobId
    ? [
        {
          id: activeJobId.slice(0, 8).toUpperCase(),
          date: "Today",
          time: "Live Run",
          location: "Mariana Trench Sector 7",
          taxa: String(pipelineResults.classification.unique_taxa),
          novel: `+${pipelineResults.novelty.num_clusters}`,
          status: pipelineResults.novelty.num_clusters > 0 ? "Anomaly Detected" : "Nominal",
          statusColor: pipelineResults.novelty.num_clusters > 0
            ? "bg-rose-100 text-rose-800 border-rose-200"
            : "bg-surface-container-high text-secondary border-outline-variant",
        },
        ...baseLog,
      ]
    : [
        {
          id: "SMP-8821",
          date: "2026-08-10",
          time: "14:32Z",
          location: "Station Alpha (Trench Base)",
          taxa: "1,204",
          novel: "+18",
          status: "Anomaly Detected",
          statusColor: "bg-rose-100 text-rose-800 border-rose-200",
        },
        ...baseLog,
      ];

  const filteredLog = historyLog.filter((log) => {
    const matchesStation =
      stationFilter === "All Stations" || log.location.includes(stationFilter);
    const matchesSearch =
      log.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.location.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStation && matchesSearch;
  });

  const getNoveltyWarningMsg = () => {
    if (pipelineResults && pipelineResults.novelty.clusters.length > 0) {
      const topNovel = pipelineResults.novelty.clusters[0];
      return `Anomalous increase detected in unclassified taxa cluster ${topNovel.id} (${topNovel.placement}) during the live run at Mariana Trench Sector 7.`;
    }
    return "Anomalous increase detected in unclassified taxa cluster UC-017 over the last 3 sampling intervals at Station Alpha.";
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex justify-between items-end">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-on-surface mb-1">Spatial &amp; Temporal Analysis</h2>
            {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-primary" />}
          </div>
          <p className="text-sm text-secondary">
            Mapping sample coordinates and temporal biodiversity shifts in deep-sea ecosystems.
          </p>
        </div>
        <div className="flex space-x-3">
          <button 
            onClick={() => alert("Coordinate filters set to Mariana Trench region.")}
            className="px-4 py-2 bg-surface-container-lowest text-secondary border border-outline-variant rounded-lg text-xs font-bold uppercase hover:bg-surface-container transition-colors flex items-center shadow-sm cursor-pointer"
          >
            <Filter className="w-4 h-4 mr-2" /> Filters
          </button>
          <button 
            onClick={() => alert("Exporting geospatial map layers...")}
            className="px-4 py-2 bg-primary text-on-primary rounded-lg text-xs font-bold uppercase hover:bg-primary-container transition-colors flex items-center shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4 mr-2" /> Export Report
          </button>
        </div>
      </div>

      {/* Bento Grid Layout */}
      <div className="grid grid-cols-12 gap-6">
        {/* Section 1: Interactive Map (Spans 8 columns) */}
        <div className="col-span-12 lg:col-span-8 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden flex flex-col h-[500px]">
          <div className="px-5 py-4 border-b border-outline-variant flex justify-between items-center bg-surface-bright">
            <div className="flex items-center text-on-surface gap-2">
              <MapIcon className="w-5 h-5 text-primary" />
              <h3 className="font-semibold">Spatial Sampling Distribution</h3>
            </div>
            <div className="flex gap-2">
              <span className="px-2.5 py-1 bg-primary-container text-white rounded text-[10px] font-bold uppercase tracking-wider">
                Taxa Density
              </span>
              <span className="px-2.5 py-1 bg-surface-container text-secondary rounded text-[10px] font-bold uppercase tracking-wider border border-outline-variant">
                Biodiversity Index
              </span>
            </div>
          </div>
          <div className="flex-1 relative bg-surface-container-high overflow-hidden">
            {/* Topological Map Image Overlay */}
            <img
              className="absolute inset-0 w-full h-full object-cover mix-blend-multiply opacity-80"
              alt="Hadal topological ocean map"
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuDS__AxDylPacBm4wkf3Faoa4e_K2LrnO-qy1WMrRnEr6fb_jo-_JZjzxWKSJdZoTOyLrBiLx80L_l4yjv-c3utbk6sYnC4mzpJ7lXUSR7LdbDnS_Z0qNwKhZyQiAskMBByx_2R4d1YffgZiPAlpBVRjgwRolf0WsYs7tmpx3fam3DRzw03HbaLoPbCOw_hamdl0DiFaTjVHlo2DWkT4v1w_vUFtT-nVNRnVbuh14cPLNT3QUeOuBWb"
            />
            {/* Glowing neon coordinate points */}
            <div className="absolute top-[40%] left-[30%] w-3 h-3 bg-cyan-400 rounded-full animate-ping" />
            <div className="absolute top-[40%] left-[30%] w-3 h-3 bg-cyan-400 border border-white rounded-full" />
            
            <div className="absolute top-[65%] left-[55%] w-3 h-3 bg-cyan-400 border border-white rounded-full shadow-[0_0_8px_rgba(34,211,238,0.8)]" />

            {/* Depth Overlay Control Box */}
            <div className="absolute bottom-4 right-4 bg-surface-container-lowest/90 backdrop-blur border border-outline-variant rounded-lg p-3 shadow-md">
              <h4 className="text-[10px] font-bold uppercase tracking-wider text-secondary mb-2">Depth Overlay</h4>
              <div className="w-32 h-2 bg-gradient-to-r from-on-tertiary-container to-tertiary rounded-full mb-1" />
              <div className="flex justify-between font-mono text-[9px] text-secondary">
                <span>-2000m</span>
                <span>-11000m</span>
              </div>
            </div>

            {/* Map Zoom Controls */}
            <div className="absolute top-4 left-4 flex flex-col space-y-2">
              <button className="w-8 h-8 bg-surface-container-lowest border border-outline-variant rounded shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer">
                <Plus className="w-4 h-4" />
              </button>
              <button className="w-8 h-8 bg-surface-container-lowest border border-outline-variant rounded shadow-sm flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors cursor-pointer">
                <Minus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Section 2: Temporal Analysis (Spans 4 columns) */}
        <div className="col-span-12 lg:col-span-4 flex flex-col space-y-6">
          {/* Warning Banner */}
          <div className="bg-error-container/20 border border-error/20 rounded-xl p-5 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 w-1 h-full bg-error" />
            <div className="flex items-start mb-2">
              <AlertTriangle className="w-5 h-5 text-error mr-2 shrink-0" />
              <h3 className="text-sm font-bold text-on-error-container">Early-Warning Signal</h3>
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed mb-3">
              {getNoveltyWarningMsg()}
            </p>
            <button 
              onClick={() => alert("Deep-diving into novel clade variation sequence alignments...")}
              className="text-primary font-bold text-xs uppercase hover:underline flex items-center cursor-pointer"
            >
              Investigate Cluster <ChevronRight className="w-4.5 h-4.5 ml-1" />
            </button>
          </div>

          {/* Trend Graph Card */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm flex-1 flex flex-col justify-between">
            <div className="px-5 py-4 border-b border-outline-variant bg-surface-bright">
              <h3 className="font-semibold text-on-surface flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" /> Temporal Trends
              </h3>
            </div>
            <div className="p-5 flex-grow flex flex-col justify-center relative">
              {/* Legends */}
              <div className="absolute top-4 right-4 flex space-x-3 text-[10px] font-semibold text-secondary">
                <div className="flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-primary mr-1" />
                  <span>Abundance</span>
                </div>
                <div className="flex items-center">
                  <div className="w-2.5 h-2.5 rounded-full bg-error mr-1" />
                  <span>Novelty</span>
                </div>
              </div>
              {/* SVG line chart plot */}
              <div className="h-40 w-full mt-6 relative border-l border-b border-outline-variant">
                <div className="absolute top-0 w-full border-t border-outline-variant/30 border-dashed" />
                <div className="absolute top-1/4 w-full border-t border-outline-variant/30 border-dashed" />
                <div className="absolute top-2/4 w-full border-t border-outline-variant/30 border-dashed" />
                <div className="absolute top-3/4 w-full border-t border-outline-variant/30 border-dashed" />

                <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {/* Abundance Line (blue) */}
                  <path
                    d="M 0 80 Q 20 70 40 75 T 80 60 T 100 50"
                    fill="none"
                    stroke="#003f87"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                  {/* Novelty Line (red dashed) */}
                  <path
                    d="M 0 95 L 20 95 L 40 90 L 60 85 L 80 30 L 100 20"
                    fill="none"
                    stroke="#ba1a1a"
                    strokeDasharray="4"
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>

                {/* X Axis labels */}
                <div className="absolute -bottom-6 w-full flex justify-between font-mono text-[9px] text-secondary">
                  <span>Q1 '26</span>
                  <span>Q2 '26</span>
                  <span>Q3 '26</span>
                  <span>Q4 '26</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Sampling History Log Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-outline-variant bg-surface-bright flex justify-between items-center">
          <h3 className="font-semibold text-on-surface flex items-center gap-2">
            <History className="w-5 h-5 text-primary" /> Sampling History Log
          </h3>
          <div className="flex items-center gap-3">
            <input
              type="text"
              placeholder="Search ID/Station..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3 py-1 bg-surface border border-outline-variant rounded text-xs outline-none focus:border-primary w-40"
            />
            <select
              value={stationFilter}
              onChange={(e) => setStationFilter(e.target.value)}
              className="px-3 py-1 bg-surface border border-outline-variant rounded text-xs text-on-surface focus:border-primary outline-none cursor-pointer"
            >
              <option>All Stations</option>
              <option>Station Alpha</option>
              <option>Station Beta</option>
              <option>Station Gamma</option>
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-[11px] font-semibold text-secondary uppercase border-b border-outline-variant">
                <th className="py-3.5 px-6">Sample ID</th>
                <th className="py-3.5 px-6">Date / Time</th>
                <th className="py-3.5 px-6">Location</th>
                <th className="py-3.5 px-6 text-right">Identified Taxa</th>
                <th className="py-3.5 px-6 text-right">Novel Clusters</th>
                <th className="py-3.5 px-6">Status</th>
                <th className="py-3.5 px-6 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-outline-variant">
              {filteredLog.length > 0 ? (
                filteredLog.map((log) => (
                  <tr key={log.id} className="hover:bg-surface/50 transition-colors">
                    <td className="py-3 px-6 font-mono text-primary font-bold">{log.id}</td>
                    <td className="py-3 px-6 text-secondary font-mono">
                      {log.date} <span className="text-outline text-xs">{log.time}</span>
                    </td>
                    <td className="py-3 px-6 text-on-surface">{log.location}</td>
                    <td className="py-3 px-6 text-right font-mono">{log.taxa}</td>
                    <td className="py-3 px-6 text-right font-mono text-error font-bold">{log.novel}</td>
                    <td className="py-3 px-6">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border border-transparent ${log.statusColor}`}
                      >
                        {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-6 text-center">
                      <button 
                        onClick={() => alert(`Opening detail viewer for log run ${log.id}`)}
                        className="text-secondary hover:text-primary transition-colors cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-secondary text-sm">
                    No sampling logs matching search filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-3 border-t border-outline-variant bg-surface-bright flex justify-between items-center">
          <span className="text-xs text-secondary">Showing {filteredLog.length} of {historyLog.length} records</span>
          <div className="flex space-x-1">
            <button className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-secondary hover:bg-surface-container disabled:opacity-50" disabled>
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button className="w-8 h-8 rounded border border-primary bg-primary-container text-white flex items-center justify-center font-semibold text-xs">
              1
            </button>
            <button className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-secondary hover:bg-surface-container text-xs">
              2
            </button>
            <button className="w-8 h-8 rounded border border-outline-variant flex items-center justify-center text-secondary hover:bg-surface-container">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
