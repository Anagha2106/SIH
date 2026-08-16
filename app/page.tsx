"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Play,
  Database,
  CheckCircle2,
  HelpCircle,
  AlertTriangle,
  FolderGit2,
  Sparkles,
  ChevronRight,
  TrendingUp,
} from "lucide-react";

export default function Dashboard() {
  const router = useRouter();

  const metrics = [
    {
      title: "Total Sequences",
      value: "1.2M",
      icon: Database,
      color: "text-primary",
      borderColor: "hover:border-primary",
    },
    {
      title: "Classified",
      value: "85%",
      icon: CheckCircle2,
      color: "text-emerald-600",
      borderColor: "hover:border-emerald-600",
    },
    {
      title: "Unclassified",
      value: "15%",
      icon: HelpCircle,
      color: "text-amber-600",
      borderColor: "hover:border-amber-600",
    },
    {
      title: "Novel Taxa",
      value: "42",
      icon: AlertTriangle,
      color: "text-tertiary-container",
      borderColor: "border-l-4 border-l-tertiary-container hover:border-tertiary-container",
    },
    {
      title: "Detected Taxa",
      value: "1,240",
      icon: FolderGit2,
      color: "text-primary",
      borderColor: "hover:border-primary",
    },
    {
      title: "Biodiversity",
      value: "0.82",
      icon: Sparkles,
      color: "text-emerald-500",
      borderColor: "hover:border-emerald-500",
    },
  ];

  const steps = [
    {
      step: "Step 1",
      title: "Unmatched Sequences",
      description: "Filter out known taxa.",
      active: false,
    },
    {
      step: "Step 2",
      title: "Embedding",
      description: "Vectorize biological properties.",
      active: false,
    },
    {
      step: "Step 3",
      title: "Clustering & Novelty",
      description: "Group and score potential novel taxa.",
      active: true,
    },
    {
      step: "Step 4",
      title: "Research Priority",
      description: "Highlight targets for manual review.",
      active: false,
    },
  ];

  const abundanceData = [
    { name: "Vibrio sp. DS-1", percentage: 24, color: "bg-primary" },
    { name: "Alteromonas macleodii", percentage: 18, color: "bg-primary" },
    { name: "Pseudoalteromonas", percentage: 12, color: "bg-tertiary-container" },
    { name: "Prochlorococcus", percentage: 9, color: "bg-outline" },
    { name: "Synechococcus", percentage: 5, color: "bg-outline-variant" },
  ];

  const recentAnalyses = [
    {
      id: "MAR-2023-A1",
      date: "Oct 24, 2023",
      sequences: "450K",
      taxa: "312",
      novel: "12",
      status: "Complete",
      statusColor: "bg-secondary-container text-on-secondary-container",
    },
    {
      id: "PAC-2023-B2",
      date: "Oct 22, 2023",
      sequences: "280K",
      taxa: "198",
      novel: "5",
      status: "Complete",
      statusColor: "bg-secondary-container text-on-secondary-container",
    },
    {
      id: "ATL-2023-C3",
      date: "Oct 20, 2023",
      sequences: "1.1M",
      taxa: "845",
      novel: "28",
      status: "Reviewing",
      statusColor: "bg-primary-fixed text-on-primary-fixed",
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-on-surface tracking-tight">Overview</h2>
          <p className="text-sm text-secondary mt-1">High-level summary of all sequenced data.</p>
        </div>
        <button
          onClick={() => router.push("/new-analysis")}
          className="bg-primary hover:bg-primary-container text-white px-5 py-2.5 rounded-lg text-sm font-semibold flex items-center gap-2 w-fit transition-colors shadow-sm cursor-pointer"
        >
          <Play className="w-4 h-4 fill-white" />
          Run New Analysis
        </button>
      </div>

      {/* Bento Grid: Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {metrics.map((metric, idx) => {
          const Icon = metric.icon;
          return (
            <div
              key={idx}
              className={`bg-surface-container-lowest border border-outline-variant rounded-xl p-4 shadow-sm transition-all duration-200 flex flex-col justify-between ${metric.borderColor}`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-semibold text-secondary uppercase tracking-wider">
                  {metric.title}
                </span>
                <Icon className={`w-5 h-5 ${metric.color}`} />
              </div>
              <div className={`text-2xl font-bold ${metric.color === "text-primary" ? "text-primary" : "text-on-surface"}`}>
                {metric.value}
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Insights Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stepper Pipeline Card */}
        <div className="lg:col-span-1 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden flex flex-col">
          <div className="p-5 border-b border-outline-variant bg-surface-container-low flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-on-surface">Novelty Pipeline</h3>
          </div>
          <div className="p-5 flex-1 flex flex-col">
            <p className="text-sm text-secondary mb-6">From Unknown Sequences to Research Priorities.</p>
            <div className="relative flex-1 flex flex-col justify-between pl-4 border-l-2 border-outline-variant ml-2 space-y-6">
              {steps.map((step, idx) => (
                <div key={idx} className="relative">
                  <div
                    className={`absolute -left-[23px] top-1 w-3 h-3 rounded-full border-2 border-white ${
                      step.active ? "bg-primary-container" : "bg-outline-variant"
                    }`}
                  />
                  <div className="text-[10px] font-bold text-secondary uppercase tracking-wider mb-0.5">
                    {step.step}
                  </div>
                  <div className={`text-sm font-bold ${step.active ? "text-primary" : "text-on-surface"}`}>
                    {step.title}
                  </div>
                  <div className="text-xs text-secondary mt-0.5">{step.description}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Visualizations Container */}
        <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Donut Chart representation */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm p-5 flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-on-surface">Taxonomic Composition</h3>
            </div>
            <div className="flex-1 flex items-center justify-center min-h-[200px] relative">
              {/* Circular SVG Donut Chart */}
              <div className="w-40 h-40 rounded-full border-[16px] border-surface-container-low border-t-primary border-r-tertiary-container border-b-secondary-container relative flex items-center justify-center">
                <span className="text-base font-bold text-on-surface">Phyla</span>
              </div>
            </div>
            <div className="flex justify-center gap-4 mt-4 text-xs font-medium text-secondary">
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-full bg-primary" /> Proteobacteria
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-full bg-tertiary-container" /> Cyanobacteria
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2.5 h-2.5 rounded-full bg-secondary-container" /> Other
              </div>
            </div>
          </div>

          {/* Abundance Progress Bars */}
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm p-5 flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-on-surface">Top 5 Relative Abundance</h3>
            </div>
            <div className="flex-grow flex flex-col justify-center gap-4">
              {abundanceData.map((item, idx) => (
                <div key={idx}>
                  <div className="flex justify-between text-xs mb-1 font-mono text-secondary">
                    <span className="font-semibold">{item.name}</span>
                    <span>{item.percentage}%</span>
                  </div>
                  <div className="w-full bg-surface-container-low h-2 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${item.color}`}
                      style={{ width: `${item.percentage}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Analysis Table */}
      <div className="bg-surface-container-lowest border border-outline-variant rounded-xl shadow-sm overflow-hidden flex flex-col">
        <div className="p-5 border-b border-outline-variant bg-surface flex justify-between items-center">
          <h3 className="font-bold text-on-surface">Recent Analyses</h3>
          <button
            onClick={() => router.push("/taxonomy")}
            className="text-primary text-sm font-semibold hover:underline flex items-center gap-1"
          >
            View All <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low border-b border-outline-variant text-[11px] font-semibold text-secondary uppercase tracking-wider">
                <th className="py-3.5 px-6">Sample ID</th>
                <th className="py-3.5 px-6">Date</th>
                <th className="py-3.5 px-6">Sequences</th>
                <th className="py-3.5 px-6">Taxa</th>
                <th className="py-3.5 px-6">Novel Clusters</th>
                <th className="py-3.5 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm text-on-surface divide-y divide-outline-variant/30">
              {recentAnalyses.map((analysis) => (
                <tr
                  key={analysis.id}
                  className="hover:bg-surface-container-low/50 transition-colors"
                >
                  <td className="py-3.5 px-6 font-mono text-primary font-bold">
                    {analysis.id}
                  </td>
                  <td className="py-3.5 px-6 text-secondary">{analysis.date}</td>
                  <td className="py-3.5 px-6 font-mono">{analysis.sequences}</td>
                  <td className="py-3.5 px-6 font-mono">{analysis.taxa}</td>
                  <td className="py-3.5 px-6 font-mono text-tertiary-container font-semibold">
                    {analysis.novel}
                  </td>
                  <td className="py-3.5 px-6">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border border-transparent ${analysis.statusColor}`}
                    >
                      {analysis.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
