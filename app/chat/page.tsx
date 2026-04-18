"use client";

import { ChangeEvent, FormEvent, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Message, UploadedDoc } from "@/types/ui/chat.type";
import { ChatBodyType, ChatResponseType } from "@/types/api/chat.type";
import { ApiResponse } from "@/types/api.wrapper.type";
import {
  isAllowedKnowledgeBaseFileName,
  KB_FILE_INPUT_ACCEPT,
} from "@/lib/config/knowledgeBaseFiles";
import { SubmitFilesResponseType } from "@/types/api/submit-files.type";


const initialMessages: Message[] = [
  {
    id: "m1",
    role: "assistant",
    content:
      "Hello how can I help you today!",
  },
];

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

export default function ChatPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [documents, setDocuments] = useState<UploadedDoc[]>([]);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [prompt, setPrompt] = useState("");
  const [isSubmittingKnowledgeBase, setIsSubmittingKnowledgeBase] = useState(false);
  const [isKnowledgeBaseSubmitted, setIsKnowledgeBaseSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const canSend = useMemo(() => prompt.trim().length > 0 && !isSending, [prompt, isSending]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    console.log("selected file is: ",file)
    if (!file || isKnowledgeBaseSubmitted) return;

    if (!isAllowedKnowledgeBaseFileName(file.name)) {
      console.warn("Blocked upload (unsupported file type):", file.name);
      event.target.value = "";
      return;
    }

    try {
      const uploaded: UploadedDoc = {
        id: getClientId(),
        name: file.name,
        sizeBytes: file.size,
        sizeLabel: toKbSizeLabel(file.size),
        mimeType: file.type || undefined,
        file,
      };
      // Single-file knowledge base for now.
      setDocuments([uploaded]);
    } finally {
      event.target.value = "";
    }
  }

  async function handleKnowledgeBaseSubmit() {
    if (documents.length === 0 || isSubmittingKnowledgeBase || isKnowledgeBaseSubmitted) return;

    setIsSubmittingKnowledgeBase(true);
    try {
      const docToUpload = documents[0];
      const file = docToUpload?.file;
      if (!file) {
        console.warn("No file found on selected document");
        return;
      }

      const formData = new FormData();
      formData.set("file", file, file.name);

      const response = await fetch('/api/v1/submit-files', {
        method: "POST",
        body: formData,
      });

      const payload: ApiResponse<SubmitFilesResponseType> | null = await response
        .json()
        .catch(() => null);

      if (!response.ok || !payload?.success || !payload.data) {
        console.error("Knowledge base submit failed", {
          status: response.status,
          payload,
        });
        return;
      }

      // Keep the local File in state (useful later for client-side previews).
      setDocuments([{ ...payload.data, file }]);
      setIsKnowledgeBaseSubmitted(true);
      console.log("Knowledge base submit successful");
    } finally {
      setIsSubmittingKnowledgeBase(false);
    }
  }

  function handleClearKnowledgeBase() {
    if (isSubmittingKnowledgeBase) return;
    setDocuments([]);
    setIsKnowledgeBaseSubmitted(false);
    console.log("Knowledge base cleared");
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedPrompt = prompt.trim();

    if (!trimmedPrompt || isSending) return;

    setPrompt("");
    setIsSending(true);

    const userMessage: Message = {
      id: `${Date.now()}-u`,
      role: "user",
      content: trimmedPrompt,
    };

    const messageHistory = messages;
    setMessages((prev) => [...prev, userMessage]);

    try {

      const body: ChatBodyType = {
        currentMessage: trimmedPrompt,
        messageHistory: messageHistory
      }

      const reply = await fetch('/api/v1/chat', {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body)
      });

      const response: ApiResponse<ChatResponseType> = await reply.json();

      if (response.data?.agentMessage) {
        const assistantMessage: Message = {
          id: `${Date.now()}-a`,
          role: "assistant",
          content: response.data?.agentMessage,
        };
        setMessages((prev) => [...prev, assistantMessage]);
      }
    } finally {
      setIsSending(false);
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.14),transparent_25%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.1),transparent_30%),#020617] p-4 text-slate-100 sm:p-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] w-full max-w-7xl grid-cols-1 gap-4 lg:h-[calc(100vh-3rem)] lg:grid-cols-[320px_1fr]">
        <Card className="flex min-h-0 flex-col overflow-hidden">
          <CardHeader className="border-b border-slate-800">
            <CardTitle>Knowledge Base</CardTitle>
            <CardDescription>
              Upload your source documents before starting a RAG chat.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex min-h-0 flex-1 flex-col gap-4 p-5">
            <input
              ref={fileInputRef}
              id="kb-file-upload"
              type="file"
              className="hidden"
              accept={KB_FILE_INPUT_ACCEPT}
              onChange={handleFileChange}
              disabled={isKnowledgeBaseSubmitted || documents.length > 0}
            />
            <Button
              type="button"
              variant="secondary"
              className="w-full"
              disabled={isKnowledgeBaseSubmitted || documents.length > 0}
              onClick={() => fileInputRef.current?.click()}
            >
              <span>
                {isKnowledgeBaseSubmitted
                  ? "Knowledge Base Locked"
                  : documents.length > 0
                    ? "Document Selected"
                    : "+ Add Document"}
              </span>
            </Button>

            <div className="min-h-0 flex-1 space-y-2 overflow-auto rounded-lg border border-slate-800/80 bg-slate-950/60 p-3">
              {documents.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No documents yet. Upload a file to populate this section.
                </p>
              ) : (
                documents.map((doc) => (
                  <div
                    key={doc.id}
                    className={`rounded-md border p-3 ${isKnowledgeBaseSubmitted
                      ? "border-cyan-900/70 bg-slate-900/40 opacity-60"
                      : "border-slate-800 bg-slate-900/80"
                      }`}
                  >
                    <p className="truncate text-sm font-medium text-slate-200">{doc.name}</p>
                    <p className="mt-1 text-xs text-slate-400">
                      {doc.sizeLabel}
                      {isKnowledgeBaseSubmitted ? " • Locked" : ""}
                    </p>
                  </div>
                ))
              )}
            </div>

            <div className="mt-auto space-y-2 border-t border-slate-800/70 pt-4">
              <Button
                type="button"
                className="w-full"
                disabled={
                  documents.length === 0 || isSubmittingKnowledgeBase || isKnowledgeBaseSubmitted
                }
                onClick={handleKnowledgeBaseSubmit}
              >
                {isSubmittingKnowledgeBase
                  ? "Submitting..."
                  : isKnowledgeBaseSubmitted
                    ? "Submitted Successfully"
                    : "Submit Files To Knowledge Base"}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full"
                disabled={documents.length === 0 || isSubmittingKnowledgeBase}
                onClick={handleClearKnowledgeBase}
              >
                Clear Previous Knowledge Base
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="flex min-h-0 flex-col overflow-hidden">
          <CardHeader className="border-b border-slate-800">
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
                    className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-6 ${isUser
                      ? "ml-auto bg-cyan-500 text-slate-950"
                      : "mr-auto border border-slate-800 bg-slate-900 text-slate-100"
                      }`}
                  >
                    {message.content}
                  </div>
                );
              })}
            </div>

            <div className="sticky bottom-0 border-t border-slate-800/80 bg-slate-950/80 p-4 backdrop-blur">
              <form onSubmit={handleSend} className="flex gap-2">
                <Input
                  value={prompt}
                  onChange={(event) => setPrompt(event.target.value)}
                  placeholder="Ask your knowledge base..."
                  disabled={isSending}
                />
                <Button type="submit" disabled={!canSend}>
                  {isSending ? "Sending..." : "Send"}
                </Button>
              </form>
            </div>
          </div>
        </Card>
      </div>
    </main>
  );
}
