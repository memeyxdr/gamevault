import React, { useState, useEffect, useRef } from 'react';
import { X, ArrowRight, Video, Sparkles, BellOff, Maximize2, PanelTop, Loader, Tag, Smartphone, Bot, TreePine, Snowflake, BarChart3 } from 'lucide-react';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Bumped when the notes change so the updated changelog is shown once more
export const WHATS_NEW_STORAGE_KEY = 'gamevault_seen_v1_8_1';

type ChangeKind = 'fix' | 'improvement' | 'animation';

interface ChangelogEntry {
  kind: ChangeKind;
  title: string;
  detail: string;
  /** Headline changes render as full banner cards at the top of the modal */
  featured?: boolean;
  icon?:
    | 'video'
    | 'sparkles'
    | 'bell-off'
    | 'fullscreen'
    | 'toolbar'
    | 'loading'
    | 'tag'
    | 'duo'
    | 'bot'
    | 'snow'
    | 'analytics';
  badge?: string;
  bullets?: string[];
}

// Everything shipped in this build. Rendered grouped and sorted by kind below.
const V1_8_CHANGES: ChangelogEntry[] = [
  {
    kind: 'improvement',
    title: 'AI Chat has a place in the navigation',
    detail:
      'A new AI Chat button with a robot head icon opens a chat window inside GameVault, so you do not need a second tab.',
    featured: true,
    icon: 'bot',
    badge: 'New',
    bullets: [
      'Find it in the navigation bar next to Videos, in both iPhone Duo Style and Original Style.',
      'It opens Copilot search from Bing inside the app frame.',
      'A reload button restarts the chat page, and New tab opens it in its own tab if a page will not load inside the frame.',
      'The chat page uses the full window space and stops beside the floating rail, like the Videos page.',
      'Its icon and loading state use your GameVault accent color.',
    ],
  },
  {
    kind: 'improvement',
    title: 'New iPhone Duo navigation',
    detail:
      'The navigation can now look like iPhone Duo: a floating rail of round icon buttons over a frosted glass pill. It sits on top of the page, so the page stays clean.',
    featured: true,
    icon: 'duo',
    badge: 'New',
    bullets: [
      'Change it in Settings, under Navigation Appearance. Choose iPhone Duo Style or Original Style. The change applies at once, with no reload.',
      'The rail floats on the left by default. On a window wider than 1024px you can move it to the right, in Settings, under Floating Rail Position.',
      'On a small screen the rail stays on the left and the position buttons are turned off, because the right side does not have room.',
      'The rail always shows all the same pages as before: Search, Home, Categories, Direct Games, Videos, All Sites, Best Games, Best Websites, Favorites and Settings. No page is missing.',
      'The open page gets a filled circle in your GameVault accent color. The count dots and the focus ring use the same color, so a new accent color shows at once.',
      'Icons that belong together sit in groups, with a short line between them. Hover an icon to see its name. The name opens on the side away from the screen edge.',
      'No clock is on the rail, unlike the iPhone Duo reference picture.',
      'Your choice is saved on this device, so the rail stays as you set it after a reload.',
    ],
  },
  {
    kind: 'animation',
    title: 'The app now moves, quietly',
    icon: 'sparkles',
    detail:
      'Pages, cards and lists rise in gently when they open, accent highlights breathe slowly, and background glows drift. Nothing flashes or jumps, so reading stays easy.',
    bullets: [
      'Motion is small and slow: short fade-and-rise steps, a soft breathing glow on accent pills, and long slow movement in the background glows.',
      'Items appear one after another in a short stagger, so a list does not arrive all at once.',
      'Every animation stops when you turn on Reduce Motion in Settings or when you turn on Performance Mode.',
      'This changelog window uses the same motion: the version tag breathes, the glows drift, and the cards rise in order.',
    ],
  },
  {
    kind: 'fix',
    title: 'The Next Update banner is gone',
    icon: 'bell-off',
    detail:
      'The Next Update pill in the top bar and its pop-up are removed, so the header has less clutter. This changelog takes their place.',
  },
  {
    kind: 'improvement',
    title: 'Videos now lives in the navigation bar',
    detail:
      'GameVault has a Videos page, opened from the new Videos icon in the navigation bar — one click and you are watching instead of searching.',
    featured: true,
    icon: 'video',
    badge: 'New',
    bullets: [
      'The Videos item sits with the rest of the navigation and works in every dock position: left rail, right rail, or the horizontal bar on the top or bottom edge.',
      'It opens a video search page inside GameVault instead of sending you off to another site in another tab.',
      'The item is also in the mobile drawer, so on smaller screens it is one tap away behind the menu button.',
    ],
  },
  {
    kind: 'improvement',
    title: 'The video page takes the whole view space',
    detail:
      'Videos uses the full-bleed layout, so the video frame runs edge to edge with no page padding around it.',
    featured: true,
    icon: 'fullscreen',
    badge: 'New',
    bullets: [
      'The main area drops its padding and max-width for Videos, the same way Direct Games hands over the whole screen while a game is running.',
      'The frame is full height and full width of the main area, and it resizes with the window and with the navigation dock.',
      'Leaving Videos puts the normal page padding back for every other page.',
    ],
  },
  {
    kind: 'improvement',
    title: 'Video toolbar without a visible address',
    icon: 'toolbar',
    detail:
      'The Videos page has a compact toolbar with the video icon and title, a reload button and a New tab shortcut. The address of the video page is never printed on screen.',
  },
  {
    kind: 'improvement',
    title: 'Loading state while the videos page opens',
    icon: 'loading',
    detail:
      'A pulsing video icon with “Loading videos…” covers the frame until the page finishes loading, then clears itself.',
  },
  {
    kind: 'improvement',
    title: 'Snowfall turns on with the Christmas theme',
    icon: 'snow',
    badge: 'v1.8.1',
    detail:
      'When the Christmas theme is on, snow falls across the screen too. Turning Christmas on also turns Snowfall on, and the Snowfall switch shows as on and locked while Christmas is on. The first unlock question and the Settings text now say this.',
  },
  {
    kind: 'improvement',
    title: 'Cloudflare Web Analytics added',
    icon: 'analytics',
    badge: 'v1.8.1',
    detail:
      'GameVault now loads the Cloudflare Web Analytics beacon from the page head. It loads once per visit, covers every page, and works with the GitHub Pages build. No other keys or secrets were changed.',
  },
  {
    kind: 'improvement',
    title: 'Version labels now read v1.8.1',
    icon: 'tag',
    badge: 'v1.8.1',
    detail:
      'Navbar badge, hero version pill, sidebar release-notes shortcut, Settings version line and this changelog header all read v1.8.1.',
  },
  {
    kind: 'improvement',
    title: 'Version labels now read v1.8',
    icon: 'tag',
    detail:
      'Navbar badge, hero version pill, sidebar release-notes shortcut, Settings version line and this changelog header all read v1.8.',
  },
];

const CHANGE_GROUPS: Record<ChangeKind, { title: string; labelClass: string; dotClass: string }> = {
  animation: { title: 'Animations Added', labelClass: 'text-orange-400', dotClass: 'bg-orange-400' },
  fix: { title: 'Bug Fixes', labelClass: 'text-amber-400', dotClass: 'bg-amber-400' },
  improvement: { title: 'Improvements', labelClass: 'text-orange-400', dotClass: 'bg-orange-400' },
};

const CHANGE_ORDER: ChangeKind[] = ['animation', 'fix', 'improvement'];

const ENTRY_ICONS = {
  video: Video,
  sparkles: Sparkles,
  'bell-off': BellOff,
  fullscreen: Maximize2,
  toolbar: PanelTop,
  loading: Loader,
  tag: Tag,
  duo: Smartphone,
  bot: Bot,
  snow: Snowflake,
  analytics: BarChart3,
} as const;

const FEATURED_CHANGES = V1_8_CHANGES.filter((entry) => entry.featured);

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ isOpen, onClose }) => {
  const [isClosing, setIsClosing] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) {
      setIsClosing(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isClosing) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isClosing]);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (!isOpen && !isClosing) return null;

  const handleDismiss = () => {
    if (isClosing) return;
    try {
      localStorage.setItem(WHATS_NEW_STORAGE_KEY, 'true');
    } catch {
      // storage unavailable
    }
    setIsClosing(true);
    timeoutRef.current = setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="whats-new-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-sm overflow-y-auto ${
        isClosing ? 'animate-fade-out' : 'animate-fade-in'
      }`}
      onClick={handleDismiss}
    >
      <div
        className={`relative w-full max-w-lg max-h-[min(92vh,680px)] flex flex-col overflow-hidden rounded-2xl border border-orange-500/30 bg-neutral-900/95 shadow-2xl my-auto ${
          isClosing ? 'animate-modal-out' : 'animate-modal-in'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Background glow effects */}
        <div className="gv-drift absolute -top-24 -right-24 h-48 w-48 rounded-full bg-orange-500/20 blur-3xl pointer-events-none" />
        <div className="gv-drift-slow absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-purple-600/15 blur-3xl pointer-events-none" />

        {/* Merry Christmas banner */}
        <div className="gv-rise relative z-10 shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-red-700 via-red-600 to-emerald-700 px-4 py-2.5 text-center">
          <TreePine className="h-4 w-4 shrink-0 text-white" />
          <span className="text-xs sm:text-sm font-extrabold tracking-wide text-white font-mono uppercase">
            Merry Christmas
          </span>
          <TreePine className="h-4 w-4 shrink-0 text-white" />
        </div>

        {/* Top Header - Fixed & Pinned */}
        <div className="flex items-start justify-between gap-4 p-5 sm:p-6 pb-3 border-b border-neutral-800/70 shrink-0 relative z-10">
          <div className="gv-rise space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="gv-breathe inline-flex items-center rounded-full border border-orange-500/40 bg-orange-500/10 px-2.5 py-0.5 text-xs font-mono font-medium text-orange-400">
                <span>v1.8.1</span>
              </div>
            </div>
            <h2 id="whats-new-title" className="text-xl sm:text-2xl font-extrabold tracking-tight text-white font-mono flex items-center gap-2">
              <span>What's new in v1.8.1</span>
            </h2>
          </div>

          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-lg p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body Container */}
        <div className="overflow-y-auto p-5 sm:p-6 py-4 space-y-4 relative z-10 focus:outline-none">
          {/* Highlights — headline changes get banner treatment */}
          {FEATURED_CHANGES.length > 0 && (
            <div className="space-y-2">
              <div className="gv-rise gv-d1 text-xs font-mono font-semibold uppercase tracking-wider text-orange-400">
                Highlights
                <span className="ml-1.5 text-neutral-500">({FEATURED_CHANGES.length})</span>
              </div>

              {FEATURED_CHANGES.map((entry, index) => {
                const Icon = ENTRY_ICONS[entry.icon ?? 'video'];
                return (
                  <div
                    key={entry.title}
                    className={`gv-rise ${index % 2 === 0 ? 'gv-d2' : 'gv-d3'} rounded-xl border border-orange-500/40 bg-neutral-950/80 p-3.5`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-orange-500/40 bg-orange-500/15 text-orange-400">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-xs sm:text-sm font-semibold text-white">{entry.title}</h3>
                          {entry.badge && (
                            <span className="inline-flex items-center gap-1 rounded bg-orange-500/20 border border-orange-500/40 px-1.5 py-0.2 text-[10px] font-mono font-bold text-orange-300">
                              {entry.badge}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-300 leading-relaxed">{entry.detail}</p>
                        {entry.bullets && (
                          <ul className="text-xs text-neutral-300 leading-relaxed list-disc list-inside space-y-1">
                            {entry.bullets.map((line) => (
                              <li key={line}>{line}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Changelog — grouped and sorted by kind */}
          {CHANGE_ORDER.map((kind, groupIndex) => {
            const items = V1_8_CHANGES.filter((entry) => entry.kind === kind && !entry.featured);
            if (items.length === 0) return null;
            const group = CHANGE_GROUPS[kind];

            return (
              <div key={kind} className="space-y-2">
                <div className={`gv-rise ${groupIndex === 0 ? 'gv-d4' : 'gv-d5'} text-xs font-mono font-semibold uppercase tracking-wider ${group.labelClass}`}>
                  {group.title}
                  <span className="ml-1.5 text-neutral-500">({items.length})</span>
                </div>

                <div className="space-y-1.5">
                  {items.map((entry, itemIndex) => {
                    const Icon = entry.icon ? ENTRY_ICONS[entry.icon] : null;
                    return (
                    <div
                      key={entry.title}
                      className={`gv-rise ${itemIndex === 0 ? 'gv-d5' : 'gv-d6'} rounded-lg border border-neutral-800 bg-neutral-950/50 p-2.5 flex items-start gap-2.5`}
                    >
                      {Icon ? (
                        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${group.labelClass}`} />
                      ) : (
                        <div className={`h-2 w-2 rounded-full mt-1.5 shrink-0 ${group.dotClass}`} />
                      )}
                      <div>
                        <div className="text-xs font-semibold text-neutral-200">{entry.title}</div>
                        <div className="text-[11px] text-neutral-400 leading-tight">{entry.detail}</div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions - Pinned */}
        <div className="gv-rise gv-d6 p-4 sm:p-5 pt-3 border-t border-neutral-800/70 bg-neutral-900/95 space-y-2 shrink-0 relative z-10">
          <button
            type="button"
            onClick={handleDismiss}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-neutral-950 font-bold py-2.5 sm:py-3 px-5 text-sm shadow-lg shadow-orange-500/20 transition-all active:scale-[0.98] cursor-pointer"
          >
            <span>Got it, explore games</span>
            <ArrowRight className="h-4 w-4 stroke-[2.5]" />
          </button>

          <p className="text-center text-[11px] text-neutral-400">
            Click the <strong className="text-orange-400">GameVault</strong> logo or version tag anytime to view this changelog again.
          </p>
        </div>
      </div>
    </div>
  );
};
