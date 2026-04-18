import type { UploadedDoc } from "@/types/ui/chat.type";

import crypto from "crypto";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

import {
  isFileLike,
  SubmitFilesValidationError,
  toUploadedDoc,
  validateKnowledgeBaseFile,
} from "@/lib/utils/submit-files/submit-files.util";

const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB

function safeBaseName(fileName: string): string {
  return path.basename(fileName).replace(/[^\w.\- ]+/g, "_");
}

async function persistToLocalKnowledgeBase(file: {
  name: string;
  arrayBuffer: () => Promise<ArrayBuffer>;
}): Promise<{
  storedPath: string;
  sha256: string;
}> {
  const uploadDir = path.join(process.cwd(), ".kb_uploads");
  await mkdir(uploadDir, { recursive: true });

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

  const ext = path.extname(file.name);
  const base = safeBaseName(path.basename(file.name, ext));
  const diskName = `${base}-${sha256.slice(0, 12)}${ext || ""}`;
  const storedPath = path.join(uploadDir, diskName);

  await writeFile(storedPath, buffer);

  return { storedPath, sha256 };
}

export async function submitFilesService(file: unknown): Promise<UploadedDoc> {
  validateKnowledgeBaseFile(file);

  if (isFileLike(file)) {
    if (file.size > MAX_FILE_BYTES) {
      throw new SubmitFilesValidationError("File too large", {
        maxBytes: MAX_FILE_BYTES,
        receivedBytes: file.size,
      });
    }

    const { storedPath, sha256 } = await persistToLocalKnowledgeBase(file);
    return {
      ...toUploadedDoc(file),
      mimeType: file.type || undefined,
      storedPath,
      sha256,
    };
  }

  // JSON fallback (e.g. { name, content }) for dev/testing.
  return toUploadedDoc(file);
}
