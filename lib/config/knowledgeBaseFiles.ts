export const KB_ALLOWED_FILE_EXTENSIONS = [
  ".pdf",
  ".doc",
  ".docx",
  ".txt",
  ".md",
] as const;

export type KnowledgeBaseAllowedExtension =
  (typeof KB_ALLOWED_FILE_EXTENSIONS)[number];

export const KB_FILE_INPUT_ACCEPT = KB_ALLOWED_FILE_EXTENSIONS.join(",");

export function isAllowedKnowledgeBaseFileName(fileName: string): boolean {
  const normalized = fileName.trim().toLowerCase();
  if (!normalized) return false;

  return KB_ALLOWED_FILE_EXTENSIONS.some((ext) => normalized.endsWith(ext));
}

