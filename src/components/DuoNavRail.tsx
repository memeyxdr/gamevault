import React from 'react';
import {
  Search,
  Home,
  Layers,
  Globe,
  Trophy,
  Medal,
  Gamepad2,
  Video,
  Bot,
  Star,
  Settings,
} from 'lucide-react';
import { ViewMode } from '../types';
import { useSettings } from '../context/SettingsContext';
import { ChristmasTreeIcon } from './ChristmasTreeIcon';

interface DuoNavRailProps {
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  totalSites: number;
  bestGamesCount: number;
  bestWebsitesCount: number;
  favoriteSitesCount: number;
  onSearchClick?: () => void;
  /** Edge the floating rail floats along. */
  side: 'left' | 'right';
  /** Opens the interactive Christmas tree. */
  onOpenChristmasTree?: () => void;
}

interface DuoNavItem {
  id: ViewMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
  count: number | null;
}

/**
 * iPhone Duo style navigation: a floating, frosted-glass rail pinned to the
 * left or right edge with spaced circular icon buttons. The active circle
 * uses the selected GameVault accent color and follows color changes at once.
 * It keeps the same views and callbacks as the original NavRail.
 */
export const DuoNavRail: React.FC<DuoNavRailProps> = ({
  currentView,
  onNavigate,
  totalSites,
  bestGamesCount,
  bestWebsitesCount,
  favoriteSitesCount,
  onSearchClick,
  side,
  onOpenChristmasTree,
}) => {
  const { currentAccentHex, accentRgb, accentContrast } = useSettings();


  // Accent-driven colors, recomputed on every render so a color change applies at once
  const activeStyle: React.CSSProperties = {
    backgroundColor: currentAccentHex,
    color: accentContrast,
    borderColor: `rgba(${accentRgb}, 0.55)`,
    boxShadow: `0 6px 18px rgba(${accentRgb}, 0.45)`,
  };
  const focusRingStyle: React.CSSProperties = { outlineColor: currentAccentHex };

  const primaryItems: DuoNavItem[] = [
    {
      id: 'home',
      label: 'Home HQ',
      icon: Home,
      isActive: currentView === 'home',
      count: null,
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: Layers,
      isActive: currentView === 'categories' || currentView === 'category-detail',
      count: null,
    },
    {
      id: 'direct-games',
      label: 'Direct Games',
      icon: Gamepad2,
      isActive: currentView === 'direct-games',
      count: null,
    },
    {
      id: 'videos',
      label: 'Videos',
      icon: Video,
      isActive: currentView === 'videos',
      count: null,
    },
    {
      id: 'ai-chat',
      label: 'AI Chat',
      icon: Bot,
      isActive: currentView === 'ai-chat',
      count: null,
    },
  ];

  const directoryItems: DuoNavItem[] = [
    {
      id: 'all-sites',
      label: 'All Sites',
      icon: Globe,
      isActive: currentView === 'all-sites',
      count: totalSites,
    },
    {
      id: 'best-games',
      label: 'Best Games',
      icon: Trophy,
      isActive: currentView === 'best-games',
      count: bestGamesCount,
    },
    {
      id: 'best-websites',
      label: 'Best Websites',
      icon: Medal,
      isActive: currentView === 'best-websites',
      count: bestWebsitesCount,
    },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: Star,
      isActive: currentView === 'favorites',
      count: favoriteSitesCount,
    },
  ];

  const handleSearchClick = () => {
    if (onSearchClick) {
      onSearchClick();
    } else {
      onNavigate('all-sites');
    }
  };

  const renderCircleButton = (
    key: string,
    label: string,
    Icon: React.ComponentType<{ className?: string }>,
    isActive: boolean,
    onClick: () => void,
    count?: number | null
  ) => (
    <div key={key} className="group relative flex shrink-0 items-center justify-center">
      <button
        type="button"
        onClick={onClick}
        aria-label={count !== null && count !== undefined ? `${label} (${count})` : label}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 ease-out active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 sm:h-11 sm:w-11 ${
          isActive
            ? 'hover:brightness-110'
            : 'border-white/10 bg-white/10 text-neutral-200 hover:-translate-y-0.5 hover:border-white/20 hover:bg-white/20 hover:text-white'
        }`}
        style={isActive ? { ...activeStyle, ...focusRingStyle } : focusRingStyle}
      >
        <Icon className="h-[18px] w-[18px] shrink-0 stroke-[2.1] sm:h-5 sm:w-5" />

        {!isActive && count !== null && count !== undefined && count > 0 && (
          <span
            className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full ring-2 ring-neutral-950/80"
            style={{ backgroundColor: currentAccentHex }}
          />
        )}
      </button>

      {/* Desktop hover label, placed on the inner side of the rail */}
      <span
        className={`pointer-events-none absolute top-1/2 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-neutral-900/95 px-2.5 py-1 text-[11px] font-medium text-neutral-100 opacity-0 shadow-lg backdrop-blur-md transition-opacity duration-200 group-hover:opacity-100 md:block ${
          side === 'left' ? 'left-full ml-3' : 'right-full mr-3'
        }`}
      >
        {label}
      </span>
    </div>
  );

  return (
    <aside
      aria-label="Navigation Rail"
      className={`fixed top-1/2 z-40 -translate-y-1/2 select-none transition-[left,right] duration-300 ease-out ${
        side === 'left' ? 'left-3 sm:left-4 lg:left-5' : 'right-3 sm:right-4 lg:right-5'
      }`}
    >
      <div className="flex max-h-[calc(100vh-6.5rem)] flex-col items-center gap-1.5 overflow-y-auto overscroll-contain rounded-[26px] border border-white/15 bg-neutral-950/55 p-2 shadow-[0_10px_40px_rgba(0,0,0,0.45)] ring-1 ring-white/5 backdrop-blur-xl [scrollbar-width:none] sm:gap-2 sm:rounded-[32px] sm:p-2.5 [&::-webkit-scrollbar]:hidden">
        {/* Group 1: search and primary pages */}
        {renderCircleButton('search', 'Search Directory', Search, false, handleSearchClick)}

        <div className="my-0.5 h-px w-5 shrink-0 bg-white/10" />


        {primaryItems.map((item) =>
          renderCircleButton(
            item.id,
            item.label,
            item.icon,
            item.isActive,
            () => onNavigate(item.id)
          )
        )}

        {/* Larger gap between related groups */}
        <div className="mt-2.5 h-px w-5 shrink-0 bg-white/10" />

        {directoryItems.map((item) =>
          renderCircleButton(
            item.id,
            item.label,
            item.icon,
            item.isActive,
            () => onNavigate(item.id),
            item.count
          )
        )}

        <div className="mt-2.5 h-px w-5 shrink-0 bg-white/10" />

        {onOpenChristmasTree &&
          renderCircleButton(
            'christmas-tree',
            'Christmas Tree',
            ChristmasTreeIcon,
            false,
            onOpenChristmasTree
          )}

        {renderCircleButton('settings', 'Settings', Settings, currentView === 'settings', () =>
          onNavigate('settings')
        )}

      </div>
    </aside>
  );
};
