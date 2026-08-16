"use client";

import React, { useState } from "react";
import {
  Download,
  FileText,
  Folder,
  FolderOpen,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

export default function Taxonomy() {
  const [activeTab, setActiveTab] = useState<"taxonomy" | "novel">("taxonomy");

  // Taxonomy Tree Expansion States
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    eukaryota: true,
    metazoa: true,
    chordata: true,
  });

  const toggleNode = (node: string) => {
    setExpandedNodes((prev) => ({ ...prev, [node]: !prev[node] }));
  };

  const novelClusters = [
    {
      id: "UC-017",
      placement: "Hadal Liparidae variant?",
      reads: "12,450",
      similarity: "82.4%",
      noveltyScore: "High",
      noveltyColor: "bg-rose-100 text-rose-800 border-rose-200",
    },
    {
      id: "UC-042",
      placement: "Thermo-resistant Archaeon",
      reads: "8,920",
      similarity: "78.1%",
      noveltyScore: "Extreme",
      noveltyColor: "bg-red-100 text-red-800 border-red-200",
    },
    {
      id: "UC-009",
      placement: "Hadopelagic Amphipod clade",
      reads: "4,120",
      similarity: "89.5%",
      noveltyScore: "Moderate",
      noveltyColor: "bg-amber-100 text-amber-800 border-amber-200",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-on-surface tracking-tight">Taxonomy &amp; Novel Taxa</h2>
          <p className="text-sm text-secondary mt-1">
            Explore identified taxonomic lineages and investigate potentially novel hadal eDNA clusters.
          </p>
        </div>
        <div className="flex gap-3">
          <button className="h-10 px-4 rounded-lg bg-surface-container-lowest border border-outline-variant text-xs font-bold uppercase text-on-surface hover:border-primary hover:text-primary transition-colors flex items-center gap-2 cursor-pointer">
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button className="h-10 px-4 rounded-lg bg-primary text-on-primary text-xs font-bold uppercase hover:bg-primary-container transition-colors flex items-center gap-2 cursor-pointer shadow-sm">
            <FileText className="w-4 h-4" /> Generate Report
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-outline-variant">
        <button
          onClick={() => setActiveTab("taxonomy")}
          className={`px-6 py-3 border-b-2 text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "taxonomy"
              ? "border-primary text-primary"
              : "border-transparent text-secondary hover:text-primary"
          }`}
        >
          Taxonomy Tree
        </button>
        <button
          onClick={() => setActiveTab("novel")}
          className={`px-6 py-3 border-b-2 text-sm font-semibold transition-all cursor-pointer ${
            activeTab === "novel"
              ? "border-primary text-primary"
              : "border-transparent text-secondary hover:text-primary"
          }`}
        >
          Novel Taxa Clusters
        </button>
      </div>

      {/* Tab Content: Taxonomy Tree */}
      {activeTab === "taxonomy" && (
        <div className="flex flex-col gap-6">
          <div className="bg-surface-container-lowest rounded-xl border border-outline-variant shadow-sm overflow-hidden">
            {/* List Header */}
            <div className="grid grid-cols-12 gap-4 p-4 border-b border-outline-variant bg-surface-container-low text-xs font-bold text-secondary uppercase tracking-wider">
              <div className="col-span-6">Taxonomic Lineage</div>
              <div className="col-span-2 text-right">Sequence Count</div>
              <div className="col-span-2 text-right">Rel. Abundance</div>
              <div className="col-span-2 text-center">Confidence</div>
            </div>

            {/* Tree Data */}
            <div className="p-4 flex flex-col font-mono text-xs text-on-surface select-none">
              {/* Root Node: Eukaryota */}
              <div className="flex flex-col">
                <div className="grid grid-cols-12 gap-4 py-2 hover:bg-surface-container transition-colors items-center rounded px-2 -mx-2 group">
                  <div className="col-span-6 flex items-center gap-2">
                    <button
                      onClick={() => toggleNode("eukaryota")}
                      className="p-0.5 hover:bg-outline-variant/30 rounded cursor-pointer"
                    >
                      {expandedNodes.eukaryota ? (
                        <ChevronDown className="w-4 h-4 text-secondary" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-secondary" />
                      )}
                    </button>
                    {expandedNodes.eukaryota ? (
                      <FolderOpen className="w-4 h-4 text-primary fill-primary/10" />
                    ) : (
                      <Folder className="w-4 h-4 text-secondary" />
                    )}
                    <span className="font-bold">Eukaryota</span>
                  </div>
                  <div className="col-span-2 text-right">1,245,800</div>
                  <div className="col-span-2 text-right">98.2%</div>
                  <div className="col-span-2 flex justify-center">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                      High
                    </span>
                  </div>
                </div>

                {/* Level 1: Metazoa */}
                {expandedNodes.eukaryota && (
                  <div className="ml-6 pl-4 border-l border-outline-variant/50 flex flex-col">
                    <div className="grid grid-cols-12 gap-4 py-2 hover:bg-surface-container transition-colors items-center rounded px-2 -mx-2 group">
                      <div className="col-span-6 flex items-center gap-2">
                        <button
                          onClick={() => toggleNode("metazoa")}
                          className="p-0.5 hover:bg-outline-variant/30 rounded cursor-pointer"
                        >
                          {expandedNodes.metazoa ? (
                            <ChevronDown className="w-4 h-4 text-secondary" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-secondary" />
                          )}
                        </button>
                        {expandedNodes.metazoa ? (
                          <FolderOpen className="w-4 h-4 text-primary fill-primary/10" />
                        ) : (
                          <Folder className="w-4 h-4 text-secondary" />
                        )}
                        <span>Metazoa</span>
                      </div>
                      <div className="col-span-2 text-right">950,200</div>
                      <div className="col-span-2 text-right">74.8%</div>
                      <div className="col-span-2 flex justify-center">
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                          High
                        </span>
                      </div>
                    </div>

                    {/* Level 2: Chordata */}
                    {expandedNodes.metazoa && (
                      <div className="ml-6 pl-4 border-l border-outline-variant/50 flex flex-col">
                        <div className="grid grid-cols-12 gap-4 py-2 hover:bg-surface-container transition-colors items-center rounded px-2 -mx-2 group">
                          <div className="col-span-6 flex items-center gap-2">
                            <button
                              onClick={() => toggleNode("chordata")}
                              className="p-0.5 hover:bg-outline-variant/30 rounded cursor-pointer"
                            >
                              {expandedNodes.chordata ? (
                                <ChevronDown className="w-4 h-4 text-secondary" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-secondary" />
                              )}
                            </button>
                            {expandedNodes.chordata ? (
                              <FolderOpen className="w-4 h-4 text-primary fill-primary/10" />
                            ) : (
                              <Folder className="w-4 h-4 text-secondary" />
                            )}
                            <span>Chordata</span>
                          </div>
                          <div className="col-span-2 text-right">420,100</div>
                          <div className="col-span-2 text-right">33.1%</div>
                          <div className="col-span-2 flex justify-center">
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold border border-emerald-200">
                              High
                            </span>
                          </div>
                        </div>

                        {/* Level 3: Unclassified Species */}
                        {expandedNodes.chordata && (
                          <div className="ml-6 pl-4 border-l border-outline-variant/50 flex flex-col">
                            <div className="grid grid-cols-12 gap-4 py-2 hover:bg-surface-container transition-colors items-center rounded px-2 -mx-2 bg-surface-container-low/30">
                              <div className="col-span-6 flex items-center gap-2 pl-5 text-secondary">
                                <HelpCircle className="w-4 h-4 text-amber-500" />
                                <span className="italic">Unclassified (Actinopterygii sp.)</span>
                              </div>
                              <div className="col-span-2 text-right text-secondary">15,420</div>
                              <div className="col-span-2 text-right text-secondary">1.2%</div>
                              <div className="col-span-2 flex justify-center">
                                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold border border-amber-200">
                                  Medium
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab Content: Novel Taxa Clusters */}
      {activeTab === "novel" && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
          {/* Clusters Table List (Takes 2 cols) */}
          <div className="xl:col-span-2 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-outline-variant bg-surface-container-low flex justify-between items-center">
              <h3 className="font-semibold text-on-surface">Unmatched High-Confidence Clusters</h3>
              <span className="text-xs text-secondary font-mono">N=3 Novel Clades</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold text-secondary uppercase tracking-wider">
                    <th className="p-3 pl-6">Cluster ID</th>
                    <th className="p-3">Inferred Placement</th>
                    <th className="p-3 text-right">Read Count</th>
                    <th className="p-3 text-right">Similarity to Ref</th>
                    <th className="p-3 text-center">Novelty Index</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-outline-variant/30 font-medium">
                  {novelClusters.map((cluster) => (
                    <tr
                      key={cluster.id}
                      className="hover:bg-surface-container-low/50 transition-colors cursor-pointer"
                    >
                      <td className="p-3.5 pl-6 font-mono text-primary font-bold">{cluster.id}</td>
                      <td className="p-3.5 text-on-surface">{cluster.placement}</td>
                      <td className="p-3.5 text-right font-mono text-secondary">{cluster.reads}</td>
                      <td className="p-3.5 text-right font-mono text-secondary">{cluster.similarity}</td>
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-xs font-semibold border ${cluster.noveltyColor}`}
                        >
                          {cluster.noveltyScore}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Research Insight Card (Takes 1 col) */}
          <div className="flex flex-col gap-6">
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3 text-primary">
                <AlertTriangle className="w-5 h-5 text-primary" />
                <h4 className="font-semibold">Novelty Analysis</h4>
              </div>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Clustering embeddings indicate <strong>UC-017</strong> (82.4% ref similarity) has strong phylogenetic markers corresponding to deep-sea Hadal liparids (Snailfish), suggesting a new species discovery.
              </p>
              <div className="mt-5 pt-4 border-t border-outline-variant flex flex-col gap-3">
                <button className="w-full py-2 bg-primary-container text-primary font-bold text-xs uppercase rounded hover:bg-secondary-container transition-colors flex items-center justify-center gap-1.5 cursor-pointer">
                  Structural Superposition <ExternalLink className="w-4.5 h-4.5" />
                </button>
                <span className="text-[10px] text-secondary text-center">
                  Predict 3D fold matching with Foldseek structures
                </span>
              </div>
            </div>

            <div className="bg-emerald-50/50 border border-emerald-200/50 rounded-xl p-5 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />
              <div className="flex items-start gap-2 mb-2 text-emerald-800">
                <ShieldCheck className="w-5 h-5" />
                <h4 className="font-semibold">Verification Suggestion</h4>
              </div>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Run an evolutionary conservation analysis (phyloP/phastCons scores) on the sequence variations to confirm adaptive mutation patterns in hadal environments.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
