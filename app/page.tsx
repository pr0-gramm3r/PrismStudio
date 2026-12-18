"use client";

import { useCallback, useState } from "react";
import { Aperture, Wand2, Clapperboard, FolderOpen, Settings2 } from "lucide-react";
import { EngineBadge, useEngineStatus } from "@/components/EngineBadge";
import { SettingsModal } from "@/components/SettingsModal";
import { ImageStudio } from "@/components/ImageStudio";
import { VideoStudio } from "@/components/VideoStudio";
import { LibraryPanel } from "@/components/LibraryPanel";

type Tab = "image" | "video" | "library";

const TABS: Array<{ id: Tab; label: string; icon: typeof Wand2 }> = [
  { id: "image", label: "Image", icon: Wand2 },
  { id: "video", label: "Video", icon: Clapperboard },
  { id: "library", label: "Library", icon: FolderOpen },
];

export default function Home() {
  const [tab, setTab] = useState<Tab>("image");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [libraryKey, setLibraryKey] = useState(0);
  const { status, refresh } = useEngineStatus();

  // Any time a new file lands, tell the library tab to reload on next view
  const onLibraryChange = useCallback(() => setLibraryKey((k) => k + 1), []);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pb-12">
      {/* Top bar */}
      <header className="flex items-center justify-between gap-3 py-5 border-b border-[#1c1c28]">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-600 shadow-lg shadow-indigo-500/25">
            <Aperture className="h-4.5 w-4.5 text-white" aria-hidden="true" />
          </span>
          <div className="leading-tight">
            <h1 className="text-lg font-extrabold tracking-tight text-white">
              Prism<span className="text-indigo-400"> Studio</span>
            </h1>
            <p className="text-[11px] text-zinc-500">Your private AI studio · open models · your disk</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <EngineBadge status={status} onConfigure={() => setSettingsOpen(true)} />
          <button
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            className="btn-ghost px-3 py-2"
          >
            <Settings2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Tabs */}
      <nav className="flex items-center gap-1 py-4" role="tablist" aria-label="Studio sections">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition cursor-pointer focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
              tab === id
                ? "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/40"
                : "text-zinc-500 hover:text-zinc-200 hover:bg-[#14141d]"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
            {id === "library" && libraryKey > 0 && tab !== "library" && (
              <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" aria-hidden="true" />
            )}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main>
        {tab === "image" && (
          <ImageStudio engineOnline={status.online} onLibraryChange={onLibraryChange} />
        )}
        {tab === "video" && (
          <VideoStudio engineOnline={status.online} onLibraryChange={onLibraryChange} />
        )}
        {tab === "library" && <LibraryPanel key={libraryKey} />}
      </main>

      <SettingsModal
        open={settingsOpen}
        initialUrl={status.url}
        onClose={() => setSettingsOpen(false)}
        onSaved={refresh}
      />

      <footer className="pt-8 text-center text-[11px] text-zinc-700">
        Prism Studio · local-only personal build · models run on free cloud GPU until a local card arrives
      </footer>
    </div>
  );
}
