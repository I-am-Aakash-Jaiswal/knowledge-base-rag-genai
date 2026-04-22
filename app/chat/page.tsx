"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import type { ApiResponse } from "@/types/api.wrapper.type";
import type { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";
import type { SubmitFilesResponseType } from "@/types/api/submit-files.type";
import type { Message, UploadedDoc } from "@/types/ui/chat.type";
import type { IngestionDoc } from "@/modules/ingestion/ingestion.type";

import { isAllowedKnowledgeBaseFileName, KB_FILE_INPUT_ACCEPT } from "@/lib/config/knowledgeBaseFiles";
import { isTerminalJobStatus } from "@/modules/ingestion/ingestion.type";
import { useKnowledgeBaseUpload } from "@/hooks/use-knowledge-base-upload";

const initialMessages: Message[] = [
  {
    id: "m1",
    role: "assistant",
    content: "Hello how can I help you today!",
  },
];

const JOB_STATUS_LABELS: Record<IngestionDoc["status"], string> = {
  UPLOAD_SUCCESS: "Upload recorded",
  CHUNKING_PROCESSING: "Chunking in progress",
  CHUNKING_SUCCESS: "Chunking complete",
  EMBEDDING_PROCESSING: "Embedding in progress",
  EMBEDDING_SUCCESS: "Embedding complete",
  VECTOR_STORE_PROCESSING: "Writing vectors",
  VECTOR_STORE_SUCCESS: "Vector store ready",
  FAILED: "Processing failed",
};

const JOB_STEP_LABELS: Record<IngestionDoc["currentStep"], string> = {
  UPLOAD: "Upload",
  CHUNKING: "Chunking",
  EMBEDDING: "Embedding",
  VECTOR_STORE: "Vector store",
};

function TypingIndicator() {
  const phrases = useMemo(
    () => ["Let me cook", "Thinking", "Just a min", "Let me think"],
    []
  );
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [dotCount, setDotCount] = useState(1);

  useEffect(() => {
    const dotsTimer = window.setInterval(() => {
      setDotCount((count) => (count % 3) + 1);
    }, 420);

    const phraseTimer = window.setInterval(() => {
      setPhraseIndex((index) => (index + 1) % phrases.length);
    }, 3200);

    return () => {
      window.clearInterval(dotsTimer);
      window.clearInterval(phraseTimer);
    };
  }, [phrases.length]);

  return (
    <span className="inline-flex items-center gap-2">
      <span>{phrases[phraseIndex]}</span>
      <span
        className="min-w-[1.5rem] text-slate-300"
        aria-label="Assistant is typing"
      >
        {".".repeat(dotCount)}
      </span>
    </span>
  );
}

function getClientId(): string {
  if (
    typeof crypto !== "undefined" &&
    "randomUUID" in crypto &&
    typeof crypto.randomUUID === "function"
  ) {
    return crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toKbSizeLabel(bytes: number): string {
  const kb = Math.max(1, Math.round(bytes / 1024));
  return `${kb} KB`;
}

function getUploadTone(status?: IngestionDoc["status"]) {
  if (!status) {
    return "border-slate-700 bg-slate-900/80 text-slate-200";
  }

  if (status === "FAILED") {
    return "border-rose-900/70 bg-rose-950/40 text-rose-100";
  }

  if (status === "VECTOR_STORE_SUCCESS") {
    return "border-emerald-900/70 bg-emerald-950/35 text-emerald-100";
  }

  return "border-cyan-900/60 bg-cyan-950/35 text-cyan-50";
}

function getUploadSummary(
  job: IngestionDoc | null,
  isPolling: boolean,
  hasSelectedDocument: boolean
) {
  if (!job) {
    return hasSelectedDocument
      ? "Document selected. Submit it to create the ingestion job."
      : "Select one document and submit it to start ingestion.";
  }

  if (job.status === "FAILED") {
    return job.error ?? "Something failed while processing this document.";
  }

  if (isTerminalJobStatus(job.status)) {
    return "Vector store is ready. You can now query this knowledge base.";
  }

  if (isPolling) {
    return "Background ingestion is running. We are checking for the next stage update.";
  }

  return "The upload job is active and will refresh automatically.";
}

export default function ChatPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<UploadedDoc | null>(null);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [prompt, setPrompt] = useState("");
  const [isContextSelected, setIsContextSelected] = useState(true);
  const [isSubmittingKnowledgeBase, setIsSubmittingKnowledgeBase] = useState(false);
  const [pendingAssistantCount, setPendingAssistantCount] = useState(0);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedJob, setSubmittedJob] = useState<IngestionDoc | null>(null);
  const [activeUploadId, setActiveUploadId] = useState<string | null>(null);
  const [selectedDocumentRevision, setSelectedDocumentRevision] = useState(0);

  const { job: polledJob, isPolling, error: pollingError } = useKnowledgeBaseUpload({
    uploadId: activeUploadId,
    initialJob: submittedJob,
  });

  const activeJob = polledJob ?? submittedJob;
  const isKnowledgeBaseSubmitted = activeJob?.status === "VECTOR_STORE_SUCCESS";
  const canSend = useMemo(() => prompt.trim().length > 0 && !isSubmittingKnowledgeBase, [
    prompt,
    isSubmittingKnowledgeBase,
  ]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, pendingAssistantCount]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file || selectedDocument || isSubmittingKnowledgeBase || isPolling) {
      event.target.value = "";
      return;
    }

    if (!isAllowedKnowledgeBaseFileName(file.name)) {
      setSubmitError("That file type is not allowed for the knowledge base.");
      event.target.value = "";
      return;
    }

    setSubmitError(null);
    setSubmittedJob(null);
    setActiveUploadId(null);
    setSelectedDocument({
      id: getClientId(),
      name: file.name,
      sizeBytes: file.size,
      sizeLabel: toKbSizeLabel(file.size),
      mimeType: file.type || undefined,
      file,
    });
    setSelectedDocumentRevision((value) => value + 1);
    event.target.value = "";
  }

  async function handleKnowledgeBaseSubmit() {
    if (
      !selectedDocument ||
      !selectedDocument.file ||
      isSubmittingKnowledgeBase ||
      isPolling ||
      isKnowledgeBaseSubmitted
    ) {
      return;
    }

    setIsSubmittingKnowledgeBase(true);
    setSubmitError(null);

    try {
      const formData = new FormData();
      formData.set("file", selectedDocument.file, selectedDocument.file.name);

      const response = await fetch("/api/v1/submit-files", {
        method: "POST",
        body: formData,
      });

      const payload: ApiResponse<SubmitFilesResponseType> | null = await response
        .json()
        .catch(() => null);

      if (!response.ok || !payload?.success || !payload.data) {
        setSubmitError(payload?.message ?? "Failed to create upload job.");
        return;
      }

      setSubmittedJob(payload.data);
      setActiveUploadId(payload.data.id);
    } finally {
      setIsSubmittingKnowledgeBase(false);
    }
  }

  function handleClearKnowledgeBase() {
    if (isSubmittingKnowledgeBase || Boolean(activeJob && !isTerminalJobStatus(activeJob.status))) {
      return;
    }

    setSelectedDocument(null);
    setSubmittedJob(null);
    setActiveUploadId(null);
    setSubmitError(null);
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();

    if (!trimmedPrompt || isSubmittingKnowledgeBase) return;

    setPrompt("");

    const userMessage: Message = {
      id: `${Date.now()}-u`,
      role: "user",
      content: trimmedPrompt,
    };

    const messageHistory = messages;
    setMessages((prev) => [...prev, userMessage]);
    setPendingAssistantCount((count) => count + 1);

    try {
      const body: ChatBodyType = {
        currentMessage: trimmedPrompt,
        messageHistory,
        isContextSelected,
      };

      const reply = await fetch("/api/v1/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const response: ApiResponse<ChatResponseType> = await reply.json();

      if (response.data?.agentMessage) {
        const assistantMessage: Message = {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: response.data.agentMessage,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } finally {
      setPendingAssistantCount((count) => Math.max(0, count - 1));
    }
  }

  const currentStatusTone = getUploadTone(activeJob?.status);
  const showBusyState =
    isSubmittingKnowledgeBase || Boolean(activeJob && !isTerminalJobStatus(activeJob.status));

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_25%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.1),transparent_30%),#020617] p-4 text-slate-100 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] w-full max-w-7xl grid-cols-1 gap-4 lg:h-[calc(100vh-3rem)] lg:grid-cols-[360px_1fr]">
        <Card className="flex min-h-0 flex-col overflow-hidden border-slate-800/80 bg-slate-950/85 shadow-2xl shadow-cyan-950/20">
          <CardHeader className="border-b border-slate-800/90 bg-slate-950/95">
            <CardTitle>Knowledge Base</CardTitle>
            <CardDescription>
              Upload a single document, then watch the ingestion job progress automatically.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4 p-5">
            <input
              key={selectedDocumentRevision}
              ref={fileInputRef}
              id="kb-file-upload"
              type="file"
              className="hidden"
              accept={KB_FILE_INPUT_ACCEPT}
              onChange={handleFileChange}
              disabled={Boolean(selectedDocument) || isSubmittingKnowledgeBase || isPolling}
            />

            <Button
              type="button"
              variant="secondary"
              className="w-full"
              disabled={Boolean(selectedDocument) || isSubmittingKnowledgeBase || isPolling}
              onClick={() => fileInputRef.current?.click()}
            >
              {selectedDocument
                ? "Document Selected"
                : isSubmittingKnowledgeBase
                  ? "Submitting..."
                  : isPolling
                    ? "Processing..."
                    : "+ Add Document"}
            </Button>

            <div
              className={`rounded-2xl border p-4 transition-colors ${currentStatusTone}`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`mt-1 h-3 w-3 rounded-full ${showBusyState ? "animate-pulse bg-cyan-300" : "bg-slate-500"}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {selectedDocument?.name ?? "No document selected"}
                  </p>
                  <p className="mt-1 text-xs opacity-80">
                    {selectedDocument
                      ? `${selectedDocument.sizeLabel}${selectedDocument.mimeType ? ` • ${selectedDocument.mimeType}` : ""}`
                      : "Pick one file to start the knowledge base job"}
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span>{activeJob ? JOB_STATUS_LABELS[activeJob.status] : "Waiting for upload"}</span>
                  <span>{activeJob ? `${activeJob.progress}%` : "0%"}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-900/70">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-sky-400 to-blue-500 transition-all duration-500"
                    style={{ width: `${activeJob?.progress ?? 0}%` }}
                  />
                </div>
                <div className="flex items-center justify-between gap-3 text-xs opacity-90">
                  <span>Step: {activeJob ? JOB_STEP_LABELS[activeJob.currentStep] : "Upload"}</span>
                  <span>
                    {activeJob
                      ? isTerminalJobStatus(activeJob.status)
                        ? "Complete"
                        : "Auto-refreshing every 5s"
                      : "Ready"}
                  </span>
                </div>
                <p className="text-xs leading-5 opacity-90">
                  {getUploadSummary(activeJob, isPolling, Boolean(selectedDocument))}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-800/70 bg-slate-950/70 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-100">Include document context</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  Use your uploaded knowledge base while chatting.
                </p>
              </div>
              <Switch checked={isContextSelected} onCheckedChange={setIsContextSelected} />
            </div>

            {(submitError || pollingError || activeJob?.error) && (
              <div className="rounded-xl border border-rose-900/60 bg-rose-950/35 p-3 text-xs text-rose-100">
                {submitError ?? pollingError ?? activeJob?.error}
              </div>
            )}

            <div className="mt-auto space-y-2 border-t border-slate-800/70 pt-4">
              <Button
                type="button"
                className="w-full"
                disabled={
                  !selectedDocument ||
                  isSubmittingKnowledgeBase ||
                  isPolling ||
                  isKnowledgeBaseSubmitted
                }
                onClick={handleKnowledgeBaseSubmit}
              >
                {isSubmittingKnowledgeBase
                  ? "Submitting..."
                  : isKnowledgeBaseSubmitted
                    ? "Vector Store Ready"
                    : activeJob
                      ? "Ingestion Running"
                      : "Submit Files To Knowledge Base"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={
                  isSubmittingKnowledgeBase ||
                  Boolean(activeJob && !isTerminalJobStatus(activeJob.status))
                }
                onClick={handleClearKnowledgeBase}
              >
                Reset Knowledge Base Upload
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="flex min-h-0 flex-col overflow-hidden border-slate-800/80 bg-slate-950/85 shadow-2xl shadow-cyan-950/20">
          <CardHeader className="border-b border-slate-800/90 bg-slate-950/95">
            <CardTitle>RAG Chat</CardTitle>
            <CardDescription>Mocked chat flow for UI integration.</CardDescription>
          </CardHeader>

          <div className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {messages.map((message) => {
                const isUser = message.role === "user";
                return (
                  <div
                    key={message.id}
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                      isUser
                        ? "ml-auto bg-cyan-500 text-slate-950"
                        : "mr-auto border border-slate-800 bg-slate-900 text-slate-100"
                    }`}
                  >
                    {message.content}
                  </div>
                );
              })}

              {pendingAssistantCount > 0 && (
                <div className="mr-auto max-w-[90%] rounded-2xl border border-slate-800 bg-slate-900 px-4 py-3 text-sm leading-6 text-slate-100">
                  <TypingIndicator />
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            <div className="sticky bottom-0 border-t border-slate-800/80 bg-slate-950/80 p-4 backdrop-blur">
              <form onSubmit={handleSend} className="flex gap-2">
                <Input
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="Ask your knowledge base..."
                  disabled={isSubmittingKnowledgeBase}
                />
                <Button type="submit" disabled={!canSend}>
                  {isSubmittingKnowledgeBase ? "Sending..." : "Send"}
                </Button>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
