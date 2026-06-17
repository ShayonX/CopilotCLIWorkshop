export type Severity = "info" | "watch" | "urgent";

export interface Note {
  id: number;
  title: string;
  service: string;
  severity: Severity;
  details: string;
  suggested_action: string | null;
  author: string;
  status: string;
  source: string;
  source_detail: string | null;
  created_at: string;
}

export type View = "create" | "list";
