import React, { useState } from 'react';
import { Bot, ExternalLink, RotateCw } from 'lucide-react';
import { useSettings } from '../context/SettingsContext';

export const COPILOT_URL = 'https://www.bing.com/copilotsearch';

export const CopilotPage: React.FC = () => {
  const { currentAccentHex, accentRgb } = useSettings();
  const [isLoading, setIsLoading] = useState(true);
  const [iframeKey, setIframeKey] = useState(1);

  const reload = () => {
    setIsLoading(true);
    setIframeKey((prev) => prev + 1);
  };

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden bg-neutral-950">
      {/* AI Chat Toolbar */}
      <div className="flex items-center justify-between gap-2 border-b border-neutral-800 bg-neutral-900/60 px-2.5 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
            style={{
              borderColor: `rgba(${accentRgb}, 0.45)`,
              backgroundColor: `rgba(${accentRgb}, 0.12)`,
              color: currentAccentHex,
            }}
          >
            <Bot className="h-4 w-4 stroke-[2]" />
          </div>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-semibold text-white">AI Chat</h2>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={reload}
            title="Reload AI Chat"
            aria-label="Reload AI Chat"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-800 bg-neutral-950/60 text-neutral-300 transition-all hover:border-neutral-700 hover:bg-neutral-800 hover:text-white active:scale-95 cursor-pointer"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
          <a
            href={COPILOT_URL}
            target="_blank"
            rel="noopener noreferrer"
            title="Open in a new tab"
            className="flex h-8 items-center gap-1.5 rounded-lg border border-neutral-800 bg-neutral-950/60 px-2.5 text-[11px] font-semibold text-neutral-300 transition-all hover:border-neutral-700 hover:bg-neutral-800 hover:text-white active:scale-95 cursor-pointer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New tab</span>
          </a>
        </div>
      </div>

      {/* Full view space AI chat frame */}
      <div className="relative min-h-0 w-full flex-1 bg-neutral-950">
        {isLoading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-neutral-950/85 text-neutral-300">
            <div
              className="flex h-11 w-11 animate-pulse items-center justify-center rounded-2xl border"
              style={{
                borderColor: `rgba(${accentRgb}, 0.45)`,
                backgroundColor: `rgba(${accentRgb}, 0.12)`,
                color: currentAccentHex,
              }}
            >
              <Bot className="h-5 w-5" />
            </div>
            <p className="text-xs font-mono text-neutral-400">Loading AI Chat…</p>
          </div>
        )}

        <iframe
          key={iframeKey}
          src={COPILOT_URL}
          title="AI Chat"
          onLoad={() => setIsLoading(false)}
          className="block h-full w-full border-0 bg-neutral-950"
          allow="autoplay; fullscreen; clipboard-write"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    </div>
  );
};
