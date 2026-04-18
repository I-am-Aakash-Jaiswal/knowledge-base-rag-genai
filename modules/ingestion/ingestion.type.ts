import { z } from "zod";
import { ingestionSchema } from "./ingestion.schema";

export const JOB_STATUS = [
  "UPLOAD_SUCCESS",
  "CHUNKING_PROCESSING",
  "CHUNKING_SUCCESS",
  "EMBEDDING_PROCESSING",
  "EMBEDDING_SUCCESS",
  "VECTOR_STORE_PROCESSING",
  "VECTOR_STORE_SUCCESS",
  "FAILED",
] as const;

export type JobStatus = (typeof JOB_STATUS)[number];

export const JOB_STEP = [
  "UPLOAD",
  "CHUNKING",
  "EMBEDDING",
  "VECTOR_STORE",
] as const;

export type JobStep = (typeof JOB_STEP)[number];

export const TERMINAL_JOB_STATUSES = [
  "VECTOR_STORE_SUCCESS",
  "FAILED",
] as const;

export type TerminalJobStatus = (typeof TERMINAL_JOB_STATUSES)[number];

export function isTerminalJobStatus(status: JobStatus): status is TerminalJobStatus {
  return TERMINAL_JOB_STATUSES.includes(status as TerminalJobStatus);
}

export type IngestionDoc = z.infer<typeof ingestionSchema>;
