export type JobStatus = 'pending' | 'analyzing' | 'generating' | 'done' | 'error';

export interface DetectedMetadata {
  type: string;
  color: string;
  category: string;
  fabric_hint: string;
  details?: string[];
  style?: string;
}

export interface GenerationJob {
  type: 'image_studio' | 'image_lifestyle' | 'image_detail' | 'video_review';
  status: JobStatus;
  result_url?: string;
  progress?: number;
}

export interface Product {
  id: string;
  name: string;
  image_url: string;
  file?: File;
  status: JobStatus;
  detected?: DetectedMetadata;
  jobs: GenerationJob[];
  model_preset: string;
  background_preset: string;
  approved: boolean;
  created_at: string;
}
