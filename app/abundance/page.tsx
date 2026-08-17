"use client";

import React, { useState, useEffect, useRef } from "react";
import Chart from "chart.js/auto";
import {
  Download,
  Filter,
  BarChart3,
  ListOrdered,
  LayoutGrid,
  FileSpreadsheet,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { fetchJobStatus, getCsvExportUrl, PipelineResults } from "@/lib/api";

export default function Abundance() {
  const [activeTab, setActiveTab] = useState<"abundance" | "biodiversity">("abundance");
  const [depthFilter, setDepthFilter] = useState("All Depths");
  const [rankFilter, setRankFilter] = useState("Genus");
  const [normFilter, setNormFilter] = useState("Relative Abundance (%)");
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [pipelineResults, setPipelineResults] = useState<PipelineResults | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Chart ref and instance
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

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
      console.error("Failed to load abundance data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  // Re-render chart when active tab or data changes
  useEffect(() => {
    if (activeTab === "abundance" && canvasRef.current) {
      // Destroy previous chart instance if exists
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      const ctx = canvasRef.current.getContext("2d");
      if (ctx) {
        // --- Dynamic Real Data vs Mock Fallback ---
        let labels = ["ST-01", "ST-02", "ST-03", "ST-04", "ST-05"];
        let datasets = [];

        if (pipelineResults) {
          // If we have real results, draw a relative abundance profile of top 5 species/genera
          labels = ["Sample Run"];
          const topTaxa = pipelineResults.abundance.top_taxa.slice(0, 5);
          
          const colors = ["#003f87", "#0284c7", "#38bdf8", "#bae6fd", "#e0e3e5"];
          datasets = topTaxa.map((taxon, idx) => ({
            label: taxon.name,
            data: [taxon.percentage],
            backgroundColor: colors[idx] || "#cbd5e1"
          }));

          // Calculate "Other"
          const sumPct = topTaxa.reduce((acc, t) => acc + t.percentage, 0);
          if (sumPct < 100) {
            datasets.push({
              label: "Other",
              data: [round(100 - sumPct, 2)],
              backgroundColor: "#eceef0"
            });
          }
        } else {
          // Mock data fallback
          datasets = [
            {
              label: "Macrouridae",
              data: [40, 35, 50, 20, 30],
              backgroundColor: "#003f87",
            },
            {
              label: "Ophidiidae",
              data: [25, 30, 15, 40, 25],
              backgroundColor: "#0284c7",
            },
            {
              label: "Liparidae",
              data: [15, 20, 10, 15, 25],
              backgroundColor: "#38bdf8",
            },
            {
              label: "Zoarcidae",
              data: [10, 5, 5, 15, 10],
              backgroundColor: "#bae6fd",
            },
            {
              label: "Other",
              data: [10, 10, 20, 10, 10],
              backgroundColor: "#e0e3e5",
            },
          ];
        }

        chartInstanceRef.current = new Chart(ctx, {
          type: "bar",
          data: {
            labels,
            datasets,
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
              legend: {
                position: "bottom",
                labels: {
                  font: { family: "Inter, sans-serif", size: 11 },
                },
              },
            },
            scales: {
              x: {
                stacked: true,
                grid: { display: false },
              },
              y: {
                stacked: true,
                max: 100,
                title: { display: true, text: "Relative Abundance (%)" },
              },
            },
          },
        });
      }
    }

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [activeTab, pipelineResults]);

  const round = (num: number, dec: number) => {
    const pow = Math.pow(10, dec);
    return Math.round(num * pow) / pow;
  };

  const handleExportCsv = () => {
    if (activeJobId) {
      window.open(getCsvExportUrl(activeJobId), "_blank");
    } else {
      alert("No active session data to export. Run an analysis first.");
    }
  };

  // --- Abundance Lists mapping (Real vs Mock) ---
  const topTaxa = pipelineResults
    ? pipelineResults.abundance.top_taxa.slice(0, 5).map((taxon, idx) => ({
        rank: idx + 1,
        name: taxon.name,
        type: taxon.rank,
        pct: `${taxon.percentage.toFixed(1)}%`
      }))
    : [
        { rank: 1, name: "Proteobacteria", type: "Phylum", pct: "42.5%" },
        { rank: 2, name: "Bacteroidetes", type: "Phylum", pct: "28.1%" },
        { rank: 3, name: "Actinobacteria", type: "Phylum", pct: "12.3%" },
        { rank: 4, name: "Cyanobacteria", type: "Phylum", pct: "8.7%" },
        { rank: 5, name: "Firmicutes", type: "Phylum", pct: "4.2%" },
      ];

  const distributionTable = pipelineResults
    ? pipelineResults.abundance.top_taxa.slice(0, 10).map((taxon) => ({
        name: taxon.name,
        rank: taxon.rank,
        count: taxon.count.toLocaleString(),
        pct: `${taxon.percentage.toFixed(1)}%`,
        trend: "stable",
        diff: "0.0%"
      }))
    : [
        { name: "Proteobacteria", rank: "Phylum", count: "1,245,670", pct: "42.5%", trend: "up", diff: "2.1%" },
        { name: "Bacteroidetes", rank: "Phylum", count: "824,112", pct: "28.1%", trend: "down", diff: "0.5%" },
        { name: "Actinobacteria", rank: "Phylum", count: "360,540", pct: "12.3%", trend: "stable", diff: "0.0%" },
        { name: "Cyanobacteria", rank: "Phylum", count: "255,000", pct: "8.7%", trend: "up", diff: "1.4%" },
      ];

  // --- Biodiversity Metrics mapping ---
  const richnessValue = pipelineResults
    ? String(pipelineResults.biodiversity.richness)
    : "142";
  const shannonValue = pipelineResults
    ? String(pipelineResults.biodiversity.shannon)
    : "3.84";
  const simpsonValue = pipelineResults
    ? String(pipelineResults.biodiversity.simpson)
    : "0.92";
  const evennessPercentage = pipelineResults
    ? `${Math.round(pipelineResults.biodiversity.evenness * 100)}%`
    : "70%";

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-on-surface tracking-tight">Ecological Metrics</h2>
            {isLoading && <RefreshCw className="w-4 h-4 animate-spin text-primary" />}
          </div>
          <p className="text-sm text-secondary mt-1">
            Analyze relative read abundance and alpha/beta diversity indices across Mariana Trench eDNA samples.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCsv}
            className="h-9 px-4 rounded bg-surface-container-lowest border border-outline-variant flex items-center gap-2 text-xs font-bold uppercase text-on-surface hover:border-primary hover:text-primary transition-colors shadow-sm cursor-pointer"
          >
            <Download className="w-4 h-4" /> Export Data
          </button>
          <button 
            onClick={() => alert("Global filtering applies on next expedition upload.")}
            className="h-9 px-4 rounded bg-primary-container text-white flex items-center gap-2 hover:bg-primary transition-colors shadow-sm text-xs font-bold uppercase cursor-pointer"
          >
            <Filter className="w-4 h-4" /> Global Filters
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-outline-variant flex gap-6">
        <button
          onClick={() => setActiveTab("abundance")}
          className={`pb-3 border-b-2 text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === "abundance"
              ? "border-primary text-primary"
              : "border-transparent text-secondary hover:text-on-surface"
          }`}
        >
          <BarChart3 className="w-4.5 h-4.5" />
          Abundance Profile
        </button>
        <button
          onClick={() => setActiveTab("biodiversity")}
          className={`pb-3 border-b-2 text-sm font-semibold flex items-center gap-2 cursor-pointer transition-all ${
            activeTab === "biodiversity"
              ? "border-primary text-primary"
              : "border-transparent text-secondary hover:text-on-surface"
          }`}
        >
          <Sparkles className="w-4.5 h-4.5" />
          Biodiversity Indices
        </button>
      </div>

      {/* Filters Row */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm flex flex-wrap gap-4 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
            Taxonomic Rank
          </label>
          <select
            value={rankFilter}
            onChange={(e) => setRankFilter(e.target.value)}
            className="w-full h-9 bg-surface border border-outline-variant rounded text-sm px-3 focus:outline-none focus:border-primary transition-colors cursor-pointer"
          >
            <option>Phylum</option>
            <option>Class</option>
            <option>Order</option>
            <option>Family</option>
            <option>Genus</option>
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
            Depth Horizon (m)
          </label>
          <select
            value={depthFilter}
            onChange={(e) => setDepthFilter(e.target.value)}
            className="w-full h-9 bg-surface border border-outline-variant rounded text-sm px-3 focus:outline-none focus:border-primary transition-colors cursor-pointer"
          >
            <option>All Depths</option>
            <option>Epipelagic (0-200m)</option>
            <option>Mesopelagic (200-1000m)</option>
            <option>Bathypelagic (1000-4000m)</option>
            <option>Abyssopelagic (&gt;4000m)</option>
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-[10px] font-bold text-secondary uppercase tracking-wider mb-1.5">
            Normalization
          </label>
          <select
            value={normFilter}
            onChange={(e) => setNormFilter(e.target.value)}
            className="w-full h-9 bg-surface border border-outline-variant rounded text-sm px-3 focus:outline-none focus:border-primary transition-colors cursor-pointer"
          >
            <option>Relative Abundance (%)</option>
            <option>TSS (Total Sum Scaling)</option>
            <option>CSS (Cumulative Sum Scaling)</option>
            <option>Raw Read Counts</option>
          </select>
        </div>
      </div>

      {/* TAB CONTENT: ABUNDANCE */}
      {activeTab === "abundance" && (
        <div className="flex flex-col gap-6">
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            {/* Chart Area */}
            <div className="xl:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm flex flex-col h-[480px]">
              <div className="mb-4">
                <h3 className="font-semibold text-on-surface">Taxonomic Composition</h3>
                <p className="text-xs text-secondary mt-0.5">Top Taxa by Relative Abundance across Sampling Sites</p>
              </div>
              <div className="flex-grow relative h-64 w-full">
                <canvas ref={canvasRef} />
              </div>
            </div>

            {/* Sidebar List: Top Taxa */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm flex flex-col justify-between">
              <div>
                <h3 className="font-semibold text-on-surface flex items-center gap-2 mb-4">
                  <ListOrdered className="w-5 h-5 text-primary" /> Top Taxa
                </h3>
                <ul className="space-y-3">
                  {topTaxa.map((taxon) => (
                    <li
                      key={taxon.rank}
                      className="flex justify-between items-center p-3 bg-surface-container-low rounded-lg border border-outline-variant"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                          {taxon.rank}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-on-surface truncate max-w-[140px]" title={taxon.name}>
                            {taxon.name}
                          </div>
                          <div className="text-[10px] text-secondary">{taxon.type}</div>
                        </div>
                      </div>
                      <div className="font-mono font-semibold text-sm text-on-surface">{taxon.pct}</div>
                    </li>
                  ))}
                </ul>
              </div>
              <button 
                onClick={() => alert("Full taxonomic database loading available in tree explorer.")}
                className="w-full py-2 mt-4 text-center text-primary font-bold text-xs uppercase hover:bg-surface-container rounded transition-colors cursor-pointer"
              >
                View Full List
              </button>
            </div>
          </div>

          {/* Abundance Table Distribution */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-outline-variant bg-surface flex justify-between items-center">
              <h3 className="font-semibold text-on-surface flex items-center gap-2">
                <LayoutGrid className="w-5 h-5 text-primary" /> Abundance Distribution
              </h3>
              <button
                onClick={handleExportCsv}
                className="text-xs font-bold uppercase text-primary hover:underline flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold text-secondary uppercase tracking-wider">
                    <th className="p-3 pl-6">Taxon Name</th>
                    <th className="p-3">Rank</th>
                    <th className="p-3 text-right">Read Count</th>
                    <th className="p-3 text-right">Relative Abundance</th>
                    <th className="p-3 text-center">Trend (vs prev)</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-outline-variant/30">
                  {distributionTable.map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-surface-container-low/50 transition-colors"
                    >
                      <td className="p-3.5 pl-6 font-bold text-on-surface">{row.name}</td>
                      <td className="p-3.5 text-secondary">{row.rank}</td>
                      <td className="p-3.5 text-right font-mono text-secondary">{row.count}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-primary">{row.pct}</td>
                      <td className="p-3.5 flex justify-center">
                        {row.trend === "up" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                            <ArrowUpRight className="w-3.5 h-3.5" /> {row.diff}
                          </span>
                        ) : row.trend === "down" ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-100">
                            <ArrowDownRight className="w-3.5 h-3.5" /> {row.diff}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-surface-container text-secondary">
                            <Minus className="w-3.5 h-3.5" /> {row.diff}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: BIODIVERSITY */}
      {activeTab === "biodiversity" && (
        <div className="flex flex-col gap-6">
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Richness */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
              <div className="relative z-10">
                <h4 className="text-sm font-semibold text-secondary mb-1">Observed Richness (S)</h4>
                <div className="flex items-end gap-2 mb-1 mt-2">
                  <span className="text-3xl font-bold text-on-surface">{richnessValue}</span>
                  <span className="text-xs text-secondary font-medium pb-1">Taxa</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-emerald-600 font-semibold mt-3">
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Verified biological diversity</span>
                </div>
              </div>
            </div>

            {/* Shannon Index */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
              <div className="relative z-10">
                <h4 className="text-sm font-semibold text-secondary mb-1">Shannon Index (H')</h4>
                <div className="flex items-end gap-2 mb-1 mt-2">
                  <span className="text-3xl font-bold text-on-surface">{shannonValue}</span>
                </div>
                <div className="flex items-center gap-2 mt-4">
                  <div className="flex-1 bg-surface-variant h-1.5 rounded-full overflow-hidden">
                    <div className="bg-primary h-full" style={{ width: evennessPercentage }} />
                  </div>
                  <span className="text-[10px] text-secondary font-bold whitespace-nowrap">Evenness: {evennessPercentage}</span>
                </div>
              </div>
            </div>

            {/* Simpson Index */}
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-24 h-24 bg-primary/5 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-105" />
              <div className="relative z-10">
                <h4 className="text-sm font-semibold text-secondary mb-1">Simpson Index (1-D)</h4>
                <div className="flex items-end gap-2 mb-1 mt-2">
                  <span className="text-3xl font-bold text-on-surface">{simpsonValue}</span>
                </div>
                <p className="text-[11px] text-secondary mt-4">
                  {pipelineResults 
                    ? pipelineResults.biodiversity.interpretation
                    : "Indicates low dominance of single species."}
                </p>
              </div>
            </div>
          </div>

          {/* Depth Boxplots Section */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
            <div className="flex justify-between items-start mb-6 border-b border-outline-variant pb-4">
              <div>
                <h3 className="font-semibold text-on-surface">Alpha Diversity by Depth Profile</h3>
                <p className="text-xs text-secondary mt-0.5">Boxplot comparison of Shannon diversity across oceanic zones.</p>
              </div>
            </div>

            {/* CSS Simulated Boxplots */}
            <div className="h-[280px] w-full flex items-end justify-around pb-8 pt-4 relative border-l border-b border-outline-variant ml-8">
              {/* Y Axis Labels */}
              <div className="absolute -left-8 top-0 h-full flex flex-col justify-between text-[10px] text-secondary font-mono items-end pr-2 pb-8">
                <span>5.0</span>
                <span>4.0</span>
                <span>3.0</span>
                <span>2.0</span>
                <span>1.0</span>
              </div>

              {/* Epipelagic Box */}
              <div className="relative w-16 h-full flex items-end justify-center group select-none">
                <div className="absolute w-px h-[60%] bg-outline bottom-[20%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[80%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[20%]" />
                <div className="absolute w-8 h-[40%] bg-secondary-container border border-primary-fixed-dim bottom-[30%] z-10 group-hover:bg-primary transition-colors flex items-center justify-center">
                  <div className="absolute w-full h-px bg-primary group-hover:bg-white top-[40%]" />
                </div>
                <span className="absolute -bottom-6 text-[10px] font-bold text-on-surface">Epipelagic</span>
              </div>

              {/* Mesopelagic Box */}
              <div className="relative w-16 h-full flex items-end justify-center group select-none">
                <div className="absolute w-px h-[70%] bg-outline bottom-[15%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[85%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[15%]" />
                <div className="absolute w-8 h-[45%] bg-secondary-container border border-primary-fixed-dim bottom-[25%] z-10 group-hover:bg-primary transition-colors">
                  <div className="absolute w-full h-px bg-primary group-hover:bg-white top-[50%]" />
                </div>
                <span className="absolute -bottom-6 text-[10px] font-bold text-on-surface">Mesopelagic</span>
              </div>

              {/* Bathypelagic Box */}
              <div className="relative w-16 h-full flex items-end justify-center group select-none">
                <div className="absolute w-px h-[50%] bg-outline bottom-[10%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[60%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[10%]" />
                <div className="absolute w-8 h-[30%] bg-secondary-container border border-primary-fixed-dim bottom-[15%] z-10 group-hover:bg-primary transition-colors">
                  <div className="absolute w-full h-px bg-primary group-hover:bg-white top-[60%]" />
                </div>
                <span className="absolute -bottom-6 text-[10px] font-bold text-on-surface">Bathypelagic</span>
              </div>

              {/* Abyssopelagic Box */}
              <div className="relative w-16 h-full flex items-end justify-center group select-none">
                <div className="absolute w-px h-[30%] bg-outline bottom-[5%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[35%]" />
                <div className="absolute w-4 h-px bg-outline bottom-[5%]" />
                <div className="absolute w-8 h-[15%] bg-secondary-container border border-primary-fixed-dim bottom-[10%] z-10 group-hover:bg-primary transition-colors">
                  <div className="absolute w-full h-px bg-primary group-hover:bg-white top-[40%]" />
                </div>
                <span className="absolute -bottom-6 text-[10px] font-bold text-on-surface">Abyssopelagic</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
