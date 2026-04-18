"use client";

import { useEffect, useState } from "react";

import type { ApiResponse } from "@/types/api.wrapper.type";
import type { SubmitFilesStatusResponseType } from "@/types/api/submit-files.type";
import type { IngestionDoc } from "@/modules/ingestion/ingestion.type";

import { isTerminalJobStatus } from "@/modules/ingestion/ingestion.type";
import { KNOWLEDGE_BASE_UPLOAD_POLL_INTERVAL_MS } from "@/lib/config/firebase/constants";

type UseKnowledgeBaseUploadOptions = {
  uploadId: string | null;
  initialJob?: IngestionDoc | null;
};

type UseKnowledgeBaseUploadResult = {
  job: IngestionDoc | null;
  isPolling: boolean;
  error: string | null;
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unable to fetch upload status";
}

export function useKnowledgeBaseUpload({
  uploadId,
  initialJob = null,
}: UseKnowledgeBaseUploadOptions): UseKnowledgeBaseUploadResult {
  const [job, setJob] = useState<IngestionDoc | null>(initialJob);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setJob(initialJob);
  }, [initialJob, uploadId]);

  useEffect(() => {
    if (!uploadId) {
      setIsPolling(false);
      setError(null);
      return;
    }

    let cancelled = false;
    let timeoutId: number | undefined;

    const poll = async (): Promise<void> => {
      if (cancelled) {
        return;
      }

      setIsPolling(true);

      try {
        const response = await fetch(`/api/v1/submit-files/${uploadId}`, {
          method: "GET",
          cache: "no-store",
        });

        const payload: ApiResponse<SubmitFilesStatusResponseType> | null =
          await response.json().catch(() => null);

        if (!response.ok || !payload?.success || !payload.data) {
          throw new Error(payload?.message ?? "Unable to fetch upload status");
        }

        if (cancelled) {
          return;
        }

        setJob(payload.data);
        setError(null);

        if (isTerminalJobStatus(payload.data.status)) {
          return;
        }

        timeoutId = window.setTimeout(poll, KNOWLEDGE_BASE_UPLOAD_POLL_INTERVAL_MS);
      } catch (pollError) {
        if (cancelled) {
          return;
        }

        setError(getErrorMessage(pollError));
        timeoutId = window.setTimeout(poll, KNOWLEDGE_BASE_UPLOAD_POLL_INTERVAL_MS);
      } finally {
        if (!cancelled) {
          setIsPolling(false);
        }
      }
    };

    void poll();

    return () => {
      cancelled = true;
      if (timeoutId) {
        window.clearTimeout(timeoutId);
      }
    };
  }, [uploadId]);

  return {
    job,
    isPolling,
    error,
  };
}
