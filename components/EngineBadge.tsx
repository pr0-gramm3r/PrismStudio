"use client";

import { useEffect, useState } from "react";

export type EngineStatus = {
  url: string | null;
  online: boolean;
  gpu: string | null;
};

const EMPTY: EngineStatus = { url: null, online: false, gpu: null };

export function useEngineStatus(): {
  status: EngineStatus;
  refresh: () => Promise<void>;
} {
  const [status, setStatus] = useState<EngineStatus>(EMPTY);

  const refresh = async () => {
    try {
      const res = await fetch("/api/engine", { cache: "no-store" });
      if (res.ok) setStatus((await res.json()) as EngineStatus);
      else setStatus(EMPTY);
    } catch {
      setStatus(EMPTY);
    }
  };

  // Initial check + slow heartbeat
  useEffect(() => {
    refresh();
    const timer = setInterval(refresh, 15000);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { status, refresh };
}

export function EngineBadge({ status, onConfigure }: { status: EngineStatus; onConfigure: () => void }) {
  const dot = status.online ? "bg-emerald-400" : "bg-rose-500";
  const glow = status.online ? "shadow-emerald-400/60" : "shadow-rose-500/60";
  const label = status.online
    ? `Engine online${status.gpu ? ` · ${status.gpu}` : ""}`
    : "Engine offline";

  return (
    <button
      onClick={onConfigure}
      title="Engine status — click to configure"
      className="flex items-center gap-2 rounded-xl border border-[#232331] bg-[#101018] px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:border-indigo-500/50 hover:text-white cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400/50"
    >
      <span className={`h-2 w-2 rounded-full ${dot} motion-safe:animate-pulse ${glow} shadow-md`} />
      <span className="max-w-[180px] truncate">{label}</span>
    </button>
  );
}
