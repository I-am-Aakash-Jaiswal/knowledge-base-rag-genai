import type { UploadedDoc } from "@/types/ui/chat.type";

import {
  isAllowedKnowledgeBaseFileName,
  KB_ALLOWED_FILE_EXTENSIONS,
} from "@/lib/config/knowledgeBaseFiles";

export type FileLike = {
  name: string;
  size: number;
  type?: string;
};

export function isFileLike(value: unknown): value is FileLike {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<FileLike>;
  return (
    typeof candidate.name === "string" &&
    typeof candidate.size === "number"
  );
}

export class SubmitFilesValidationError extends Error {
  readonly status = 400;
  readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = "SubmitFilesValidationError";
    this.details = details;
  }
}

function getRandomId(): string {
  if (
    typeof crypto !== "undefined" &&
    "randomUUID" in crypto &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function byteLengthUtf8(text: string): number {
  return new TextEncoder().encode(text).byteLength;
}

function getSizeBytes(file: unknown): number {
  if (typeof file === "string") return byteLengthUtf8(file);

  if (file && typeof file === "object") {
    const maybeSize = (file as { size?: unknown }).size;
    if (
      typeof maybeSize === "number" &&
      Number.isFinite(maybeSize) &&
      maybeSize >= 0
    ) {
      return maybeSize;
    }

    const maybeContent = (file as { content?: unknown }).content;
    if (typeof maybeContent === "string") return byteLengthUtf8(maybeContent);
  }

  return 0;
}

function toKbLabel(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

export function extractFileName(file: unknown): string | null {
  if (isFileLike(file)) return file.name.trim() ? file.name : null;

  if (file && typeof file === "object") {
    const maybeName = (file as { name?: unknown }).name;
    if (typeof maybeName === "string" && maybeName.trim()) return maybeName;
  }

  return null;
}

export function validateKnowledgeBaseFile(file: unknown): { name: string } {
  const name = extractFileName(file);
  if (!name) {
    throw new SubmitFilesValidationError("Missing file name", {
      expected: { file: { name: "example.pdf", content: "..." } },
    });
  }

  if (!isAllowedKnowledgeBaseFileName(name)) {
    throw new SubmitFilesValidationError("File type not allowed", {
      fileName: name,
      allowedExtensions: KB_ALLOWED_FILE_EXTENSIONS,
    });
  }

  return { name };
}

export function extractFileSize(file: unknown): number {
  return getSizeBytes(file);
}

export function extractFileType(file: unknown): string | undefined {
  if (isFileLike(file) && typeof file.type === "string" && file.type.trim()) {
    return file.type;
  }

  if (file && typeof file === "object") {
    const maybeType = (file as { type?: unknown }).type;
    if (typeof maybeType === "string" && maybeType.trim()) {
      return maybeType;
    }
  }

  return undefined;
}

export function toUploadedDoc(file: unknown): UploadedDoc {
  const name = extractFileName(file) ?? "uploaded-file";
  const sizeBytes = getSizeBytes(file);

  return {
    id: getRandomId(),
    name,
    sizeLabel: toKbLabel(sizeBytes),
    sizeBytes,
    mimeType: extractFileType(file),
  };
}
