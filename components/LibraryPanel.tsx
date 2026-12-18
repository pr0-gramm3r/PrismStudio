"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Trash2, FolderOpen, Film, Image as ImageIcon } from "lucide-react";

type LibraryFile = {
  name: string;
  kind: "image" | "video";
  bytes: number;
  modified: string;
};

const fmtBytes = (b: number) =>
  b < 1024 * 1024 ? `${(b / 1024).toFixed(0)} KB` : `${(b / (1024 * 1024)).toFixed(1)} MB`;

export function LibraryPanel() {
  const [files, setFiles] = useState<LibraryFile[] | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/library", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { files: LibraryFile[] };
        setFiles(data.files);
        return;
      }
    } catch {
      /* server hiccup */
    }
    setFiles([]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (name: string) => {
    const res = await fetch(`/api/library?name=${encodeURIComponent(name)}`, { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { files: LibraryFile[] };
      setFiles(data.files);
    }
  };

  if (files === null) {
    return (
      <div className="card p-10 text-center text-sm text-zinc-500">Loading library…</div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="card p-10">
        <div className="text-center space-y-2">
          <FolderOpen className="h-8 w-8 text-zinc-700 mx-auto" />
          <p className="text-sm font-semibold text-zinc-400">Library is empty</p>
          <p className="text-xs text-zinc-600">Everything you generate (images & clips) is stored here on your own disk — in the project&apos;s <code className="font-mono text-indigo-300">library/</code> folder.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {files.map((f) => (
        <div key={f.name} className="card animate-rise overflow-hidden group">
          <a
            href={`/api/library/file?name=${f.name}`}
            target="_blank"
            rel="noreferrer"
            className="block aspect-square max-h-64 overflow-hidden bg-[#0b0b12] cursor-zoom-in"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/library/file?name=${f.name}`}
              alt={f.kind === "video" ? "Generated clip" : "Generated image"}
              loading="lazy"
              className="h-full w-full object-cover transition group-hover:scale-[1.02]"
            />
          </a>
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-t border-[#232331]">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-300">
                {f.kind === "video" ? (
                  <Film className="h-3 w-3 text-fuchsia-300 shrink-0" aria-hidden="true" />
                ) : (
                  <ImageIcon className="h-3 w-3 text-indigo-300 shrink-0" aria-hidden="true" />
                )}
                <span className="truncate font-mono">{f.name}</span>
              </div>
              <div className="text-[10px] text-zinc-600 mt-0.5 tabular-nums">
                {fmtBytes(f.bytes)} · {new Date(f.modified).toLocaleString()}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <a
                href={`/api/library/file?name=${f.name}`}
                download={f.name}
                title="Download"
                className="rounded-lg p-1.5 text-zinc-500 hover:text-indigo-300 hover:bg-[#1b1b25] transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
              </a>
              <button
                onClick={() => remove(f.name)}
                title="Delete"
                className="rounded-lg p-1.5 text-zinc-500 hover:text-rose-400 hover:bg-[#1b1b25] transition cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
