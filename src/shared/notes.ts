export const NOTE_SEVERITIES = ["info", "watch", "urgent"] as const;

export type Severity = typeof NOTE_SEVERITIES[number];

export type CreateNoteInput = {
  title: string;
  service: string;
  severity: Severity;
  details: string;
  suggestedAction: string;
  author: string;
};

export type PersistedNote = CreateNoteInput & {
  id: number;
  createdAt: string;
  status: "draft" | "open" | "resolved";
  source: "manual" | "workiq";
  resolvedAt: string | null;
};
