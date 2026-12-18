"use client";
import { useEffect, useRef, useState } from "react";

type PollResponse =
  | { status: "pending" }
  | { status: "error"; error: string }
  | { status: "done"; files: string[] };

/** Shared generate→poll loop for image and video jobs. */
export function useGenerate(kind: "img" | "vid", onSuccess: (files: string[]) => void) {
  const [busy, setBusy] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [files, setFiles] = useState<string[] | null>(null);

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (tickRef.current) clearInterval(tickRef.current);
    },
    []
  );

  const reset = () => {
    setFiles(null);
    setError(null);
    setElapsed(0);
  };

  const run = async (payload: Record<string, unknown>) => {
    if (busy) return;
    reset();
    setBusy(true);

    let promptId: string | null = null;
    try {
      const res = await fetch(kind === "img" ? "/api/generate/image" : "/api/generate/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { promptId?: string; error?: string };
      if (!res.ok || data.error || !data.promptId) {
        throw new Error(data.error ?? "Could not queue the job.");
      }
      promptId = data.promptId;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not queue the job.");
      setBusy(false);
      return;
    }

    // Wall-clock ticker for the progress display
    const startedAt = Date.now();
    tickRef.current = setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000);

    let attempts = 0;
    pollRef.current = setInterval(async () => {
      attempts += 1;
      if (attempts > 240) {
        // 10 minutes — engine may be busy with older work
        setError("Still running after 10 minutes. The engine queue may be busy — try again shortly.");
        finish(false);
        return;
      }
      try {
        const res = await fetch(`/api/progress/${promptId}?kind=${kind}`, { cache: "no-store" });
        if (!res.ok) return; // transient — keep waiting
        const data = (await res.json()) as PollResponse;
        if (data.status === "done") {
          setFiles(data.files);
          onSuccess(data.files);
          finish(true);
        } else if (data.status === "error") {
          setError(data.error);
          finish(false);
        }
        // pending → keep polling
      } catch {
        /* network blip — keep polling */
      }
    }, 2500);

    function finish(success: boolean) {
      if (pollRef.current) clearInterval(pollRef.current);
      if (tickRef.current) clearInterval(tickRef.current);
      setBusy(false);
      if (!success) setElapsed(0);
    }
  };

  return { busy, elapsed, error, files, run, reset, setError };
}

export function fmtElapsed(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return m > 0 ? `${m}:${String(sec).padStart(2, "0")}` : `${sec}s`;
}
