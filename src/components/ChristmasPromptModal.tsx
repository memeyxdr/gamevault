import React from 'react';
import { TreePine, Snowflake } from 'lucide-react';

export const CHRISTMAS_PROMPT_STORAGE_KEY = 'gamevault_christmas_prompt_v1';

interface ChristmasPromptModalProps {
  isOpen: boolean;
  onChoose: (enabled: boolean) => void;
}

/**
 * Asked once, at the first unlock, for everyone who has not seen the Christmas
 * theme yet. Both answers are saved, so the question does not come back.
 */
export const ChristmasPromptModal: React.FC<ChristmasPromptModalProps> = ({ isOpen, onChoose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => onChoose(false)}
        aria-hidden="true"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="christmas-prompt-title"
        className="relative w-full max-w-md rounded-2xl border border-red-500/40 bg-neutral-900 p-6 shadow-2xl animate-modal-in"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/40 bg-red-500/15">
            <TreePine className="h-6 w-6 text-red-400" />
          </div>
          <div className="space-y-2">
            <h2
              id="christmas-prompt-title"
              className="text-lg font-bold tracking-tight text-white font-mono"
            >
              Turn on the Christmas theme?
            </h2>
            <p className="text-sm leading-relaxed text-neutral-300">
              GameVault can use red and green colors and a festive top bar for the holidays.
              You can change this any time in Settings, under Christmas.
            </p>
          </div>
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-neutral-400">
          <Snowflake className="h-3.5 w-3.5 text-sky-300" />
          Snowfall turns on with the Christmas theme. You can change it in Settings.
        </p>

        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={() => onChoose(false)}
            className="inline-flex items-center justify-center rounded-xl border border-neutral-700 bg-neutral-950 px-4 py-2.5 text-sm font-semibold text-neutral-200 hover:bg-neutral-800 hover:text-white transition-colors cursor-pointer"
          >
            Keep the normal look
          </button>
          <button
            type="button"
            onClick={() => onChoose(true)}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer shadow-lg"
          >
            <TreePine className="h-4 w-4" />
            Turn on Christmas
          </button>
        </div>
      </div>
    </div>
  );
};
