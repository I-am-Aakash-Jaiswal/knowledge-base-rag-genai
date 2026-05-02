"use client";

import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { TestLlmResponseType } from "@/types/api/test-llm.type";
import type { ApiResponse } from "@/types/api.wrapper.type";

type TryOnFormState = {
  productImageUrl: string;
  fullBodyImage: File | null;
};

const initialFormState: TryOnFormState = {
  productImageUrl: "",
  fullBodyImage: null,
};

function formatFileSize(file: File | null) {
  if (!file) {
    return "No image selected";
  }

  const sizeInMb = file.size / (1024 * 1024);

  if (sizeInMb >= 1) {
    return `${sizeInMb.toFixed(1)} MB`;
  }

  return `${Math.max(1, Math.round(file.size / 1024))} KB`;
}

function LoadingDots() {
  const [dotCount, setDotCount] = useState(1);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setDotCount((count) => (count % 3) + 1);
    }, 450);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  return <span className="inline-block min-w-[1.5rem]">{Array.from({ length: dotCount }).fill(".").join("")}</span>;
}

export default function TestLlmPage() {
  const [formState, setFormState] = useState<TryOnFormState>(initialFormState);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const canSubmit = useMemo(() => {
    return (
      formState.productImageUrl.trim().length > 0 &&
      formState.fullBodyImage !== null &&
      !isSubmitting
    );
  }, [formState.fullBodyImage, formState.productImageUrl, isSubmitting]);

  useEffect(() => {
    if (!formState.fullBodyImage) {
      setPreviewUrl(null);
      return;
    }

    const objectUrl = URL.createObjectURL(formState.fullBodyImage);
    setPreviewUrl(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [formState.fullBodyImage]);

  function handleProductUrlChange(event: ChangeEvent<HTMLInputElement>) {
    setFormState((current) => ({
      ...current,
      productImageUrl: event.target.value,
    }));
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;

    setFormState((current) => ({
      ...current,
      fullBodyImage: file,
    }));
    setErrorMessage(null);
    setSuccessMessage(null);
    event.target.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit || !formState.fullBodyImage) {
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const body = new FormData();
      body.append("productImageUrl", formState.productImageUrl.trim());
      body.append("fullBodyImage", formState.fullBodyImage);

      const response = await fetch("/api/v1/test-llm", {
        method: "POST",
        body,
      });

      const payload = (await response.json()) as ApiResponse<TestLlmResponseType>;

      if (!response.ok || !payload.success) {
        throw new Error(payload.message || "Try-on request failed.");
      }

      setSuccessMessage(
        payload.data?.message || "Dummy try-on request completed successfully."
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(34,211,238,0.16),_transparent_28%),linear-gradient(180deg,_#020617_0%,_#0f172a_54%,_#111827_100%)] px-4 py-10 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 lg:flex-row">
        <section className="flex-1">
          <Card className="overflow-hidden border-cyan-950/80 bg-slate-950/75 shadow-[0_30px_120px_rgba(8,145,178,0.18)]">
            <CardHeader className="border-b border-slate-800/80 bg-slate-950/60">
              <div className="inline-flex w-fit rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs font-medium tracking-[0.24em] text-cyan-200 uppercase">
                Test LLM Try-On
              </div>
              <CardTitle className="mt-4 text-3xl font-semibold text-white">
                Quick virtual try-on sandbox
              </CardTitle>
              <CardDescription className="mt-2 max-w-2xl text-slate-300">
                Paste any public product image URL, upload a full-body photo, and
                submit a dummy request so we can wire the real try-on backend later.
              </CardDescription>
            </CardHeader>

            <CardContent className="p-5 sm:p-6">
              <form className="space-y-6" onSubmit={handleSubmit}>
                <div className="space-y-2">
                  <label
                    htmlFor="productImageUrl"
                    className="text-sm font-medium text-slate-200"
                  >
                    Product image link
                  </label>
                  <Input
                    id="productImageUrl"
                    type="url"
                    placeholder="https://example.com/product-image.jpg"
                    value={formState.productImageUrl}
                    onChange={handleProductUrlChange}
                    disabled={isSubmitting}
                    className="h-12 border-slate-700 bg-slate-900/80"
                  />
                  <p className="text-sm text-slate-400">
                    Use any public image URL from a website for testing.
                  </p>
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="fullBodyImage"
                      className="text-sm font-medium text-slate-200"
                    >
                      Upload your full body picture
                    </label>
                    <p className="mt-1 text-sm text-slate-400">
                      Pick an image from your gallery. The input is frozen while the
                      request is running.
                    </p>
                  </div>

                  <label
                    htmlFor="fullBodyImage"
                    className={`flex cursor-pointer flex-col gap-3 rounded-2xl border border-dashed px-4 py-5 transition ${
                      isSubmitting
                        ? "cursor-not-allowed border-slate-800 bg-slate-900/50 opacity-60"
                        : "border-cyan-800/80 bg-slate-900/70 hover:border-cyan-600 hover:bg-slate-900"
                    }`}
                  >
                    <span className="text-sm font-medium text-slate-100">
                      {formState.fullBodyImage
                        ? formState.fullBodyImage.name
                        : "Choose an image file"}
                    </span>
                    <span className="text-sm text-slate-400">
                      {formatFileSize(formState.fullBodyImage)}
                    </span>
                  </label>
                  <input
                    id="fullBodyImage"
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    disabled={isSubmitting}
                    className="sr-only"
                  />
                </div>

                {previewUrl ? (
                  <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
                    <p className="mb-3 text-sm font-medium text-slate-200">
                      Uploaded full-body preview
                    </p>
                    <img
                      src={previewUrl}
                      alt="Full body preview"
                      className="max-h-80 w-full rounded-xl object-contain"
                    />
                  </div>
                ) : null}

                {errorMessage ? (
                  <div className="rounded-xl border border-rose-900/80 bg-rose-950/40 px-4 py-3 text-sm text-rose-100">
                    {errorMessage}
                  </div>
                ) : null}

                {successMessage ? (
                  <div className="rounded-xl border border-emerald-900/80 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-100">
                    {successMessage}
                  </div>
                ) : null}

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Button
                    type="submit"
                    disabled={!canSubmit}
                    className="h-12 min-w-[180px] text-sm font-semibold"
                  >
                    {isSubmitting ? (
                      <>
                        Processing
                        <LoadingDots />
                      </>
                    ) : (
                      "Submit try-on test"
                    )}
                  </Button>

                  <p className="text-sm text-slate-400">
                    {isSubmitting
                      ? "Inputs are locked until the try ons are received"
                      : "Submit will create your try-on"}
                  </p>
                </div>
              </form>
            </CardContent>
          </Card>
        </section>

        <aside className="w-full lg:max-w-md">
          <Card className="sticky top-8 border-slate-800/90 bg-slate-950/80">
            <CardHeader>
              <CardTitle className="text-2xl text-white">
                Your try on image
              </CardTitle>
              <CardDescription className="text-slate-400">
                Placeholder area for the generated result you will connect later.
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="flex min-h-[460px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-700 bg-[linear-gradient(180deg,_rgba(15,23,42,0.98),_rgba(30,41,59,0.82))] px-6 py-8 text-center">
                <div className="mb-5 flex h-[72px] w-[72px] items-center justify-center rounded-full border border-cyan-700/70 bg-cyan-500/10 text-cyan-200">
                  Result
                </div>
                <h2 className="text-xl font-semibold text-white">
                  Try-on output will appear here
                </h2>
                <p className="mt-3 max-w-xs text-sm leading-6 text-slate-400">
                  Once you integrate the actual backend image generation, replace
                  this placeholder with the returned try-on image preview.
                </p>
                <div className="mt-8 grid w-full gap-3 text-left">
                  {isSubmitting ? (
                    <div className="rounded-2xl border border-cyan-900/60 bg-cyan-950/20 p-4">
                      <p className="text-sm font-medium text-cyan-100">
                        Preparing dummy response <LoadingDots />
                      </p>
                      <div className="mt-4 space-y-3">
                        <div className="h-4 animate-pulse rounded bg-slate-800" />
                        <div className="h-4 animate-pulse rounded bg-slate-800/80" />
                        <div className="h-32 animate-pulse rounded-2xl bg-slate-900" />
                      </div>
                    </div>
                  ) : null}
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
                    Product URL status:{" "}
                    <span className="text-slate-100">
                      {formState.productImageUrl.trim() ? "Added" : "Waiting"}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
                    Full body image status:{" "}
                    <span className="text-slate-100">
                      {formState.fullBodyImage ? "Uploaded" : "Waiting"}
                    </span>
                  </div>
                  <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-sm text-slate-300">
                    Backend result status:{" "}
                    <span className="text-slate-100">
                      {isSubmitting
                        ? "Processing"
                        : successMessage
                          ? "Ready for integration"
                          : "Idle"}
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}
