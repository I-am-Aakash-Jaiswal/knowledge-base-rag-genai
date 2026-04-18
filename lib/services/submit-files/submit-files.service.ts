import type { IngestionDoc } from "@/modules/ingestion/ingestion.type";

import { firestore } from "@/lib/config/firebase/firebase";
import {
  FIREBASE_COLLECTIONS,
  MOCK_INGESTION_STAGE_DELAYS_MS,
} from "@/lib/config/firebase/constants";
import {
  extractFileName,
  extractFileSize,
  extractFileType,
  isFileLike,
  SubmitFilesValidationError,
  validateKnowledgeBaseFile,
} from "@/lib/utils/submit-files/submit-files.util";

import type { JobStatus, JobStep } from "@/modules/ingestion/ingestion.type";

const knowledgeBaseCollection = firestore.collection(
  FIREBASE_COLLECTIONS.KNOWLEDGE_BASE_JOBS
);

const CHUNKING_PROCESSING_STATUS: JobStatus = "CHUNKING_PROCESSING";
const CHUNKING_SUCCESS_STATUS: JobStatus = "CHUNKING_SUCCESS";
const EMBEDDING_PROCESSING_STATUS: JobStatus = "EMBEDDING_PROCESSING";
const EMBEDDING_SUCCESS_STATUS: JobStatus = "EMBEDDING_SUCCESS";
const VECTOR_STORE_PROCESSING_STATUS: JobStatus = "VECTOR_STORE_PROCESSING";
const VECTOR_STORE_SUCCESS_STATUS: JobStatus = "VECTOR_STORE_SUCCESS";

type FirestoreTimestampLike = {
  toDate: () => Date;
};

type FirestoreJobRecord = Omit<IngestionDoc, "createdAt" | "updatedAt"> & {
  createdAt: Date;
  updatedAt: Date;
};

type KnowledgeBaseJobPatch = Partial<
  Pick<IngestionDoc, "status" | "currentStep" | "progress" | "error">
> & {
  updatedAt: Date;
};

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

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function toDate(value: unknown): Date {
  if (value instanceof Date) {
    return value;
  }

  if (value && typeof value === "object" && "toDate" in value) {
    const maybeTimestamp = value as FirestoreTimestampLike;
    return maybeTimestamp.toDate();
  }

  return new Date();
}

function toJobStepProgress(step: JobStep, isFinal = false): number {
  if (isFinal) return 100;

  switch (step) {
    case "UPLOAD":
      return 10;
    case "CHUNKING":
      return 35;
    case "EMBEDDING":
      return 65;
    case "VECTOR_STORE":
      return 90;
    default:
      return 0;
  }
}

function buildInitialJob(file: unknown, uploadId: string): FirestoreJobRecord {
  const fileName = extractFileName(file) ?? "uploaded-file";
  const fileSize = extractFileSize(file);
  const mimeType = extractFileType(file) ?? "application/octet-stream";
  const now = new Date();

  return {
    id: uploadId,
    status: "UPLOAD_SUCCESS",
    currentStep: "UPLOAD",
    progress: toJobStepProgress("UPLOAD"),
    error: null,
    meta: {
      fileName,
      fileSize,
      mimeType,
    },
    createdAt: now,
    updatedAt: now,
  };
}

function normalizeJobDocument(
  uploadId: string,
  data: Record<string, unknown>
): IngestionDoc {
  return {
    id: typeof data.id === "string" && data.id.trim() ? data.id : uploadId,
    status: data.status as IngestionDoc["status"],
    currentStep: data.currentStep as IngestionDoc["currentStep"],
    progress: typeof data.progress === "number" ? data.progress : 0,
    error:
      typeof data.error === "string" || data.error === null
        ? data.error
        : null,
    meta: {
      fileName:
        typeof data.meta === "object" &&
        data.meta !== null &&
        typeof (data.meta as { fileName?: unknown }).fileName === "string"
          ? ((data.meta as { fileName: string }).fileName as string)
          : "uploaded-file",
      fileSize:
        typeof data.meta === "object" &&
        data.meta !== null &&
        typeof (data.meta as { fileSize?: unknown }).fileSize === "number"
          ? ((data.meta as { fileSize: number }).fileSize as number)
          : 0,
      mimeType:
        typeof data.meta === "object" &&
        data.meta !== null &&
        typeof (data.meta as { mimeType?: unknown }).mimeType === "string"
          ? ((data.meta as { mimeType: string }).mimeType as string)
          : "application/octet-stream",
    },
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
  };
}

async function updateKnowledgeBaseJob(
  uploadId: string,
  patch: KnowledgeBaseJobPatch
): Promise<void> {
  await knowledgeBaseCollection.doc(uploadId).update(patch);
}

async function runMockKnowledgeBaseWorkflow(uploadId: string): Promise<void> {
  try {
    // TODO: read the uploaded document contents here and perform the initial split into text units.
    await sleep(MOCK_INGESTION_STAGE_DELAYS_MS.CHUNKING);
    await updateKnowledgeBaseJob(uploadId, {
      status: CHUNKING_PROCESSING_STATUS,
      currentStep: "CHUNKING",
      progress: 35,
      updatedAt: new Date(),
    });

    // TODO: replace this mock with the real chunking logic for the split document sections.
    await sleep(MOCK_INGESTION_STAGE_DELAYS_MS.CHUNKING);
    await updateKnowledgeBaseJob(uploadId, {
      status: CHUNKING_SUCCESS_STATUS,
      currentStep: "CHUNKING",
      progress: 40,
      updatedAt: new Date(),
    });

    // TODO: generate embeddings for each chunk before persisting them anywhere.
    await updateKnowledgeBaseJob(uploadId, {
      status: EMBEDDING_PROCESSING_STATUS,
      currentStep: "EMBEDDING",
      progress: 60,
      updatedAt: new Date(),
    });

    // TODO: replace this mock embedding delay with the real embedding/vector preparation step.
    await sleep(MOCK_INGESTION_STAGE_DELAYS_MS.EMBEDDING);
    await updateKnowledgeBaseJob(uploadId, {
      status: EMBEDDING_SUCCESS_STATUS,
      currentStep: "EMBEDDING",
      progress: 75,
      updatedAt: new Date(),
    });

    // TODO: write the embedded vectors into the vector store here.
    await updateKnowledgeBaseJob(uploadId, {
      status: VECTOR_STORE_PROCESSING_STATUS,
      currentStep: "VECTOR_STORE",
      progress: 90,
      updatedAt: new Date(),
    });

    // TODO: replace this mock vector-store delay with the real persistence step.
    await sleep(MOCK_INGESTION_STAGE_DELAYS_MS.VECTOR_STORE);
    await updateKnowledgeBaseJob(uploadId, {
      status: VECTOR_STORE_SUCCESS_STATUS,
      currentStep: "VECTOR_STORE",
      progress: 100,
      updatedAt: new Date(),
    });
  } catch (error) {
    await updateKnowledgeBaseJob(uploadId, {
      status: "FAILED",
      error: error instanceof Error ? error.message : "Knowledge base job failed",
      updatedAt: new Date(),
    });
    throw error;
  }
}

export async function submitFilesService(file: unknown): Promise<IngestionDoc> {
  validateKnowledgeBaseFile(file);

  if (!isFileLike(file) && typeof file !== "object") {
    throw new SubmitFilesValidationError("Unsupported file payload", {
      expected: "multipart/form-data file or JSON metadata object",
    });
  }

  const uploadId = getRandomId();
  const initialJob = buildInitialJob(file, uploadId);

  // TODO: this document record is the job entry that later processing steps should keep updating.
  await knowledgeBaseCollection.doc(uploadId).set(initialJob);

  // TODO: replace this background mock workflow with your real ingestion pipeline or a worker/queue.
  void runMockKnowledgeBaseWorkflow(uploadId).catch((error) => {
    console.error("Knowledge base workflow failed", {
      uploadId,
      error,
    });
  });

  return initialJob;
}

export async function getKnowledgeBaseJobService(
  uploadId: string
): Promise<IngestionDoc | null> {
  const snapshot = await knowledgeBaseCollection.doc(uploadId).get();

  if (!snapshot.exists) {
    return null;
  }

  return normalizeJobDocument(uploadId, snapshot.data() as Record<string, unknown>);
}
