export type QuestionType =
  | 'ghi_nho'
  | 'thoi_han'
  | 'tham_quyen'
  | 'dieu_kien'
  | 'phu_dinh'
  | 'tinh_huong';

export interface SourceRef {
  chuong: string;
  dieu: string;
  khoan: string;
  quote: string;
}

export interface Question {
  id: string;
  doc_id: string;
  chunk_id: string;
  source_ref: SourceRef;
  question_type: QuestionType;
  question: string;
  options: string[];
  correct_index: number;
  explanation: string;
}

export interface DocManifestItem {
  doc_id: string;
  doc_short: string;
  doc_title: string;
  num_articles: number;
  num_chunks: number;
  question_count: number;
  file: string;
}

export interface PriorityGroupMeta {
  id: string;
  title: string;
  desc: string;
  question_count: number;
}

export interface PriorityManifest {
  title: string;
  file: string;
  total_questions: number;
  groups: PriorityGroupMeta[];
}

export interface DataManifest {
  generated_at: string;
  total_documents: number;
  total_questions: number;
  documents: DocManifestItem[];
  priority?: PriorityManifest;
}

export interface PriorityQuestion extends Question {
  priority_group?: string;
  priority_score?: number;
}

export interface UserProgress {
  answered: Record<string, { selected: number; correct: boolean; updatedAt: number; doc_id?: string }>;
  bookmarks: string[];
  wrongIds: string[];
}
