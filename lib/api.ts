/**
 * API Client Layer for DeepSea BioAI Platform.
 * Communicates with the FastAPI Python backend on http://localhost:8000.
 */

const API_BASE_URL = "http://localhost:8000";

export interface UploadResponse {
  file_id: string;
  filename: string;
  format: "fasta" | "fastq";
  filepath: string;
  size: number;
}

export interface AnalysisParams {
  filepath: string;
  sampleId: string;
  location: string;
  depth: string;
  date: string;
  modules: {
    taxonomy: boolean;
    novel: boolean;
    abundance: boolean;
    correlation: boolean;
  };
}

export interface AnalysisResponse {
  job_id: string;
  status: "started";
}

export interface JobStatusResponse {
  job_id: string;
  status: "idle" | "running" | "completed" | "failed";
  step: string;
  progress: number;
  error: string | null;
  results: PipelineResults | null;
}

export interface QCStats {
  input_count: number;
  passed_count: number;
  pass_rate: number;
  failed_length: number;
  failed_quality: number;
  failed_ambiguous: number;
  failed_homopolymer: number;
  duplicates_removed: number;
  total_bases_before: number;
  total_bases_after: number;
}

export interface TaxonLineage {
  domain?: string;
  phylum?: string;
  class?: string;
  order?: string;
  family?: string;
  genus?: string;
  species?: string;
  rank?: string;
}

export interface ClassifiedRead {
  id: string;
  taxon: string;
  confidence: number;
  lineage: TaxonLineage;
}

export interface UnclassifiedRead {
  id: string;
  best_guess: string;
  confidence: number;
}

export interface ClassificationSummary {
  classified_count: number;
  unclassified_count: number;
  total: number;
  classification_rate: number;
  confidence_threshold: number;
  unique_taxa: number;
  classified: ClassifiedRead[];
  unclassified: UnclassifiedRead[];
}

export interface AbundanceTaxon {
  name: string;
  count: number;
  percentage: number;
  rank: string;
  lineage: TaxonLineage;
}

export interface RankAbundanceItem {
  name: string;
  count: number;
  percentage: number;
}

export interface AbundanceProfile {
  total_reads: number;
  processed_reads: number;
  classified_reads: number;
  unclassified_reads: number;
  classification_rate: number;
  unclassified_percentage: number;
  normalization_method: string;
  top_taxa: AbundanceTaxon[];
  rank_abundances: Record<string, RankAbundanceItem[]>;
}

export interface BiodiversityMetrics {
  richness: number;
  shannon: number;
  simpson: number;
  evenness: number;
  interpretation: string;
}

export interface NovelCluster {
  id: string;
  placement: string;
  reads: string;
  similarity: string;
  noveltyScore: "Extreme" | "High" | "Moderate";
  noveltyColor: string;
  seq_ids: string[];
}

export interface Coordinate {
  id: string;
  x: number;
  y: number;
  cluster: string;
  is_noise: boolean;
}

export interface NoveltySummary {
  num_clusters: number;
  clusters: NovelCluster[];
  coordinates: Coordinate[];
}

export interface PipelineResults {
  file_info: {
    filename: string;
    format: string;
    raw_count: number;
    total_bases: number;
  };
  qc_stats: QCStats;
  classification: ClassificationSummary;
  abundance: AbundanceProfile;
  biodiversity: BiodiversityMetrics;
  novelty: NoveltySummary;
}

/**
 * Upload a raw sequence file.
 */
export async function uploadSequenceFile(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${API_BASE_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "File upload failed");
  }

  return response.json();
}

/**
 * Trigger analysis for an uploaded file.
 */
export async function triggerAnalysis(params: AnalysisParams): Promise<AnalysisResponse> {
  const formData = new FormData();
  formData.append("filepath", params.filepath);
  formData.append("sample_id", params.sampleId);
  formData.append("location", params.location);
  formData.append("depth", params.depth);
  formData.append("date", params.date);
  formData.append("module_taxonomy", String(params.modules.taxonomy));
  formData.append("module_novel", String(params.modules.novel));
  formData.append("module_abundance", String(params.modules.abundance));
  formData.append("module_correlation", String(params.modules.correlation));

  const response = await fetch(`${API_BASE_URL}/api/analyze`, {
    method: "POST",
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.detail || "Analysis trigger failed");
  }

  return response.json();
}

/**
 * Poll job status and progress.
 */
export async function fetchJobStatus(jobId: string): Promise<JobStatusResponse> {
  const response = await fetch(`${API_BASE_URL}/api/status/${jobId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch job status for ${jobId}`);
  }
  return response.json();
}

/**
 * Fetch analysis results for a completed job.
 */
export async function fetchAnalysisResults(jobId: string): Promise<PipelineResults> {
  const response = await fetch(`${API_BASE_URL}/api/results/${jobId}`);
  if (!response.ok) {
    throw new Error(`Failed to fetch results for job ${jobId}`);
  }
  return response.json();
}

/**
 * Get CSV export URL.
 */
export function getCsvExportUrl(jobId: string): string {
  return `${API_BASE_URL}/api/export/${jobId}`;
}
