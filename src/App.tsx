/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Check } from 'lucide-react';
import { Category, GameSiteLink, NavPosition, ViewMode } from './types';
import { INITIAL_CATEGORIES, INITIAL_SITE_LINKS } from './data/initialCategories';
import { Navbar } from './components/Navbar';
import { NavRail } from './components/NavRail';
import { DuoNavRail } from './components/DuoNavRail';
import { Sidebar } from './components/Sidebar';
import { CategoriesOverview } from './components/CategoriesOverview';
import { CategoryDetail } from './components/CategoryDetail';
import { SitesDirectory } from './components/SitesDirectory';
import { HomePage } from './components/HomePage';
import { PasscodeGate } from './components/PasscodeGate';
import { WhatsNewModal, WHATS_NEW_STORAGE_KEY } from './components/WhatsNewModal';
import { QuickReturnFeedbackModal } from './components/QuickReturnFeedbackModal';
import { DiceIcon } from './components/DiceIcon';
import { SettingsPage } from './components/SettingsPage';
import {
  DirectGamesPage,
  DIRECT_FAVORITES_STORAGE_KEY,
  DIRECT_GAMES,
  DirectGame,
  readDirectFavorites,
} from './components/DirectGamesPage';
import { StarredDirectGames } from './components/StarredDirectGames';
import { VideosPage } from './components/VideosPage';
import { CopilotPage } from './components/CopilotPage';
import { ChristmasDecor } from './components/ChristmasDecor';
import { ChristmasTreeModal } from './components/ChristmasTreeModal';
import {
  ChristmasPromptModal,
  CHRISTMAS_PROMPT_STORAGE_KEY,
} from './components/ChristmasPromptModal';
import { SettingsProvider, useSettings } from './context/SettingsContext';
import { CloakController } from './components/CloakController';
import { useIsWideViewport } from './hooks/useMediaQuery';

const STORAGE_KEYS = {
  CATEGORIES: 'gamevault_categories_v14',
  SITES: 'gamevault_sites_v14',
  STARRED: 'gamevault_starred_sites_v13',
};

function VaultApp() {
  const { settings, updateSettings } = useSettings();

  // Below the lg breakpoint only the left rail and the top bar can stay on
  // screen. Any other docked edge falls back to the left drawer there.
  const isWideViewport = useIsWideViewport();
  const navPosition: NavPosition = isWideViewport
    ? settings.navPosition
    : settings.navPosition === 'top'
      ? 'top'
      : 'left';
  // The floating iPhone-duo rail is always on screen, so it replaces any docked bar.
  const isDuoRail = settings.railStyle === 'duo';
  // The floating rail follows the bar's edge choice on wide screens. Small
  // screens keep it on the left, where it has room to float.
  const duoSide: 'left' | 'right' = isWideViewport && settings.navPosition === 'right' ? 'right' : 'left';
  // Passcode gate state: strictly ephemeral (resets on refresh)
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [showUnlockToast, setShowUnlockToast] = useState(false);
  const [showWhatsNewModal, setShowWhatsNewModal] = useState(false);
  // First-unlock question: does this person want the Christmas theme?
  const [showChristmasPrompt, setShowChristmasPrompt] = useState(false);
  // Interactive tree: a seasonal extra, kept apart from the pages and routes
  const [showChristmasTree, setShowChristmasTree] = useState(false);
  const [christmasPromptPending, setChristmasPromptPending] = useState(false);
  const [randomGameToast, setRandomGameToast] = useState<{
    name: string;
    url: string;
    rank?: number;
  } | null>(null);

  // User starred site IDs: remembered on this device in persistent localStorage
  // By default, NO sites are starred (empty array)
  const [starredSiteIds, setStarredSiteIds] = useState<string[]>(() => {
    try {
      const stored =
        localStorage.getItem(STORAGE_KEYS.STARRED) ||
        localStorage.getItem('gamevault_starred_sites_v12');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
      return [];
    } catch {
      return [];
    }
  });

  // Games starred in Direct Games live in the same device storage the library
  // uses, lifted here so Starred can show them next to the starred sites.
  const [directFavoriteIds, setDirectFavoriteIds] = useState<string[]>(readDirectFavorites);

  useEffect(() => {
    try {
      localStorage.setItem(DIRECT_FAVORITES_STORAGE_KEY, JSON.stringify(directFavoriteIds));
    } catch {
      // storage unavailable - favorites stay in memory for this session
    }
  }, [directFavoriteIds]);

  // A game picked from Starred opens straight into the Direct Games player
  const [launchDirectGameId, setLaunchDirectGameId] = useState<string | null>(null);

  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.CATEGORIES);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      return INITIAL_CATEGORIES;
    } catch {
      return INITIAL_CATEGORIES;
    }
  });

  const [rawSites, setRawSites] = useState<GameSiteLink[]>(() => {
    try {
      const stored =
        localStorage.getItem(STORAGE_KEYS.SITES) ||
        localStorage.getItem('gamevault_sites_v13');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const initialMap = new Map(INITIAL_SITE_LINKS.map((s) => [s.id, s]));
          let updated = parsed
            .filter((s: GameSiteLink) => s.id !== 'site-szvy-movies')
            .map((s: GameSiteLink) => {
              if (s.id === 'site-pixvibes') {
                return { ...s, name: 'ScholarNest', rank: 1, isBestGame: true };
              }
              if (s.id === 'site-anyproxy') {
                return { ...s, name: 'anyproxy.site', rank: 1, isBestWebsite: true, specialNotice: 'Rank #1 Proxy' };
              }
              const init = initialMap.get(s.id);
              if (init) {
                if (init.isBestGame) {
                  return { ...s, rank: init.rank, isBestGame: true };
                }
                if (init.isBestWebsite) {
                  return { ...s, rank: init.rank, isBestWebsite: true, specialNotice: init.specialNotice || s.specialNotice };
                }
              }
              return s;
            });
          if (!updated.some((s: GameSiteLink) => s.id === 'site-pixvibes')) {
            const pixvibes = initialMap.get('site-pixvibes');
            if (pixvibes) updated = [pixvibes, ...updated];
          }
          if (!updated.some((s: GameSiteLink) => s.id === 'site-anyproxy')) {
            const anyproxy = initialMap.get('site-anyproxy');
            if (anyproxy) updated = [anyproxy, ...updated];
          }
          return updated;
        }
      }
      return INITIAL_SITE_LINKS;
    } catch {
      return INITIAL_SITE_LINKS;
    }
  });

  // Dynamic sites array reflecting starred status from device storage
  const sites = useMemo(() => {
    const starredSet = new Set(starredSiteIds);
    return rawSites.map((site) => ({
      ...site,
      isFavorite: starredSet.has(site.id),
    }));
  }, [rawSites, starredSiteIds]);

  // Navigation & View States - Default to Home page
  const [currentView, setCurrentView] = useState<ViewMode>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [sidebarSearchQuery, setSidebarSearchQuery] = useState('');
  const [directorySearchQuery, setDirectorySearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  // True while a Direct Games title is running, or while Videos is open: the main area drops its padding so the content fills it edge to edge
  const [isDirectGamePlaying, setIsDirectGamePlaying] = useState(false);

  // Quick return detection: if a user returns to GameVault within 5 seconds after opening a link
  const lastOpenedLinkRef = React.useRef<{
    url: string;
    name?: string;
    timestamp: number;
  } | null>(null);
  const [quickReturnModal, setQuickReturnModal] = useState<{
    isOpen: boolean;
    siteName?: string;
    openedUrl?: string;
  }>({
    isOpen: false,
  });

  const recordLinkOpened = (url: string, name?: string) => {
    lastOpenedLinkRef.current = {
      url,
      name,
      timestamp: Date.now(),
    };
  };

  // Listen to global document click on external links + window focus / visibilitychange
  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const anchor = target.closest('a');
      if (!anchor) return;

      const href = anchor.getAttribute('href');
      const targetAttr = anchor.getAttribute('target');

      // Check if it's an external link or opens in a new tab
      if (
        href &&
        (targetAttr === '_blank' || href.startsWith('http://') || href.startsWith('https://')) &&
        !href.includes('forms/d/e/1FAIpQLSel_qnMs80ZZIFoIgV-VqPEvOd6ZDZjtbr-32cb9KHXrVuCqw') // don't trigger when clicking the error report itself
      ) {
        // Find human readable title or anchor text
        const anchorText =
          anchor.getAttribute('aria-label') ||
          anchor.innerText?.trim().slice(0, 50) ||
          anchor.title ||
          undefined;

        lastOpenedLinkRef.current = {
          url: href,
          name: anchorText,
          timestamp: Date.now(),
        };
      }
    };

    const handleWindowReturn = () => {
      if (!lastOpenedLinkRef.current) return;
      const { url, name, timestamp } = lastOpenedLinkRef.current;
      const elapsed = Date.now() - timestamp;

      // Reset immediately to prevent multiple triggers
      lastOpenedLinkRef.current = null;

      // If user came back between 250ms and 5000ms (5 seconds)
      if (elapsed >= 250 && elapsed <= 5000) {
        setQuickReturnModal({
          isOpen: true,
          siteName: name,
          openedUrl: url,
        });
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        handleWindowReturn();
      }
    };

    window.addEventListener('click', handleGlobalClick, true);
    window.addEventListener('focus', handleWindowReturn);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('click', handleGlobalClick, true);
      window.removeEventListener('focus', handleWindowReturn);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Sync to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(categories));
    } catch {
      // storage unavailable
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SITES, JSON.stringify(rawSites));
    } catch {
      // storage unavailable
    }
  }, [rawSites]);

  // Derived counts
  const siteCountByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories) {
      counts[cat.id] = 0;
    }
    for (const site of sites) {
      if (counts[site.categoryId] !== undefined) {
        counts[site.categoryId]++;
      }
    }
    return counts;
  }, [categories, sites]);

  const favoriteSitesCount = useMemo(() => {
    return sites.filter((s) => s.isFavorite).length;
  }, [sites]);

  // Starred games keep the order they were starred in
  const starredDirectGames = useMemo(
    () =>
      directFavoriteIds
        .map((id) => DIRECT_GAMES.find((game) => game.id === id))
        .filter((game): game is DirectGame => Boolean(game)),
    [directFavoriteIds]
  );

  // Starred is one list, so the nav badge counts sites and games together
  const starredCount = favoriteSitesCount + directFavoriteIds.length;

  const bestGamesCount = useMemo(() => {
    return sites.filter((s) => s.isBestGame).length;
  }, [sites]);

  const bestWebsitesCount = useMemo(() => {
    return sites.filter((s) => s.isBestWebsite).length;
  }, [sites]);

  // Selected Category Object
  const selectedCategory = useMemo(() => {
    if (!selectedCategoryId) return null;
    return categories.find((c) => c.id === selectedCategoryId) || null;
  }, [categories, selectedCategoryId]);

  const sitesInSelectedCategory = useMemo(() => {
    if (!selectedCategoryId) return [];
    return sites.filter((s) => s.categoryId === selectedCategoryId);
  }, [sites, selectedCategoryId]);

  // Handlers
  const handleSelectCategory = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setCurrentView('category-detail');
    // A nav press always leaves the Christmas tree and shows the page
    setShowChristmasTree(false);
  };

  const handleNavigate = (view: ViewMode) => {
    setCurrentView(view);
    setShowChristmasTree(false);
    if (view !== 'category-detail') {
      setSelectedCategoryId(null);
    }
  };

  const handleToggleFavoriteSite = (siteId: string) => {
    setStarredSiteIds((prev) => {
      const next = prev.includes(siteId) ? prev.filter((id) => id !== siteId) : [...prev, siteId];
      try {
        localStorage.setItem(STORAGE_KEYS.STARRED, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });
  };

  const handleToggleDirectFavorite = (gameId: string) => {
    setDirectFavoriteIds((prev) =>
      prev.includes(gameId) ? prev.filter((id) => id !== gameId) : [gameId, ...prev]
    );
  };

  const handlePlayDirectGame = (game: DirectGame) => {
    setLaunchDirectGameId(game.id);
    setCurrentView('direct-games');
  };

  const handleDeleteSite = (siteId: string) => {
    setRawSites((prev) => prev.filter((s) => s.id !== siteId));
    setStarredSiteIds((prev) => {
      const next = prev.filter((id) => id !== siteId);
      try {
        localStorage.setItem(STORAGE_KEYS.STARRED, JSON.stringify(next));
      } catch {
        // storage unavailable
      }
      return next;
    });
  };

  const handleUnlock = () => {
    setIsUnlocked(true);
    setShowUnlockToast(true);
    setTimeout(() => {
      setShowUnlockToast(false);
    }, 1800);

    try {
      const hasSeenWhatsNew = localStorage.getItem(WHATS_NEW_STORAGE_KEY);
      if (!hasSeenWhatsNew) {
        setShowWhatsNewModal(true);
      }
    } catch {
      setShowWhatsNewModal(true);
    }

    // Ask about the Christmas theme once, for anyone who has not answered yet
    try {
      const hasChosenChristmas = localStorage.getItem(CHRISTMAS_PROMPT_STORAGE_KEY);
      if (!hasChosenChristmas) {
        setChristmasPromptPending(true);
      }
    } catch {
      // storage unavailable: skip the question
    }
  };

  // The Christmas question waits until the What's New card is closed
  useEffect(() => {
    if (!christmasPromptPending || showWhatsNewModal || showChristmasPrompt) return;
    setShowChristmasPrompt(true);
  }, [christmasPromptPending, showWhatsNewModal, showChristmasPrompt]);

  const handleChristmasChoice = (enabled: boolean) => {
    setShowChristmasPrompt(false);
    setChristmasPromptPending(false);
    updateSettings({ christmasTheme: enabled });
    try {
      localStorage.setItem(CHRISTMAS_PROMPT_STORAGE_KEY, enabled ? 'on' : 'off');
    } catch {
      // storage unavailable
    }
  };

  const handleLock = () => {
    setIsUnlocked(false);
    setShowUnlockToast(false);
    setShowWhatsNewModal(false);
    setShowChristmasPrompt(false);
    setChristmasPromptPending(false);
    setRandomGameToast(null);
  };

  const handleOpenWhatsNew = () => {
    setShowWhatsNewModal(true);
  };

  const handleCloseWhatsNew = () => {
    setShowWhatsNewModal(false);
  };

  // Auto-dismiss random game toast after 4.5s
  useEffect(() => {
    if (!randomGameToast) return;
    const timer = setTimeout(() => {
      setRandomGameToast(null);
    }, 4500);
    return () => clearTimeout(timer);
  }, [randomGameToast]);

  // 🎲 Random Game / I'm Feeling Lucky Launch Handler
  const handleLaunchRandomGame = () => {
    const isActuallyBlocked = (notice?: string) => {
      if (!notice) return false;
      const lower = notice.toLowerCase();
      return (
        lower.includes('blocked') ||
        lower.includes('shutdown') ||
        lower.includes('offline') ||
        lower.includes('taken down')
      );
    };

    // Candidate Pool 1: Verified top-rated Best Games list
    const workingBestGames = sites.filter(
      (s) => s.isBestGame && !isActuallyBlocked(s.specialNotice)
    );

    // Candidate Pool 2: Working direct games or playable instances
    const workingPlayableGames = sites.filter(
      (s) =>
        (s.isBestGame ||
          s.categoryId === 'direct-links' ||
          s.tags.some((t) => t.toLowerCase().includes('game'))) &&
        !isActuallyBlocked(s.specialNotice)
    );

    const pool =
      workingBestGames.length > 0
        ? workingBestGames
        : workingPlayableGames.length > 0
        ? workingPlayableGames
        : sites;

    if (pool.length === 0) return;

    const chosen = pool[Math.floor(Math.random() * pool.length)];

    recordLinkOpened(chosen.url, chosen.name);

    // Programmatically launch via anchor click to avoid popup blocking
    const link = document.createElement('a');
    link.href = chosen.url;
    link.target = settings.openInNewTab ? '_blank' : '_self';
    link.rel = 'noopener noreferrer';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // Show toast notification with direct play link
    setRandomGameToast({
      name: chosen.name,
      url: chosen.url,
      rank: chosen.rank,
    });
  };

  // Views that own the whole main area without the usual page padding
  const isFullBleedView =
    isDirectGamePlaying || currentView === 'videos' || currentView === 'ai-chat' || showChristmasTree;

  const handleRailSearchClick = () => {
    setShowChristmasTree(false);
    if (
      currentView !== 'all-sites' &&
      currentView !== 'best-games' &&
      currentView !== 'best-websites' &&
      currentView !== 'favorites'
    ) {
      setCurrentView('all-sites');
    }
    setTimeout(() => {
      const searchInput = document.querySelector<HTMLInputElement>(
        'input[placeholder*="Search individual sites"]'
      );
      if (searchInput) {
        searchInput.focus();
        searchInput.select();
      }
    }, 120);
  };

  // One rail component, rendered into whichever edge is docked.
  const renderRail = (position: NavPosition) => (
    <NavRail
      position={position}
      currentView={currentView}
      onNavigate={handleNavigate}
      totalSites={sites.length}
      bestGamesCount={bestGamesCount}
      bestWebsitesCount={bestWebsitesCount}
      favoriteSitesCount={starredCount}
      isOpenOnMobile={mobileMenuOpen}
      onCloseMobile={() => setMobileMenuOpen(false)}
      onSearchClick={handleRailSearchClick}
      onOpenChristmasTree={() => setShowChristmasTree((open) => !open)}
    />
  );

  // One floating rail for the iPhone-duo style, sharing the same handlers.
  const renderDuoRail = () => (
    <DuoNavRail
      currentView={currentView}
      onNavigate={handleNavigate}
      totalSites={sites.length}
      bestGamesCount={bestGamesCount}
      bestWebsitesCount={bestWebsitesCount}
      favoriteSitesCount={starredCount}
      onSearchClick={handleRailSearchClick}
      side={duoSide}
      onOpenChristmasTree={() => setShowChristmasTree((open) => !open)}
    />
  );

  // Gate check: If locked, render the passcode gate screen
  if (!isUnlocked) {
    return <PasscodeGate onUnlock={handleUnlock} />;
  }

  return (
    <div className="h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans overflow-hidden">
      {/* Top Bar (Kept clean without Best Websites) */}
      <Navbar
        mobileMenuOpen={mobileMenuOpen}
        onToggleMobileMenu={() => setMobileMenuOpen(!mobileMenuOpen)}
        showMobileMenuButton={!isDuoRail && navPosition !== 'top'}
        totalSites={sites.length}
        onLockVault={handleLock}
        onOpenWhatsNew={handleOpenWhatsNew}
        onLaunchRandomGame={handleLaunchRandomGame}
      />

      {/* Docked Navigation Bar — top edge */}
      {!isDuoRail && navPosition === 'top' && renderRail('top')}

      <div className="flex flex-1 overflow-hidden w-full">
        {/* Docked Navigation Rail — left edge (default) */}
        {!isDuoRail && navPosition === 'left' && renderRail('left')}

        {/* Main Content Area / Expansive Main View Space */}
        <main
          className={`flex-1 min-w-0 focus:outline-none scroll-smooth ${
            isFullBleedView
              ? `p-0 overflow-hidden ${
                  isDuoRail
                    ? duoSide === 'left'
                      ? 'pl-16 sm:pl-20 lg:pl-24'
                      : 'pr-16 sm:pr-20 lg:pr-24'
                    : ''
                }`
              : `p-4 sm:p-6 lg:p-8 overflow-y-auto ${
                  isDuoRail
                    ? duoSide === 'left'
                      ? 'pl-16 sm:pl-20 lg:pl-24'
                      : 'pr-16 sm:pr-20 lg:pr-24'
                    : ''
                }`
          }`}
        >
          {/* The Christmas tree takes the main area, under the top bar and beside the rail */}
          {showChristmasTree ? (
            <ChristmasTreeModal isOpen onClose={() => setShowChristmasTree(false)} />
          ) : (
          <div
            key={currentView}
            className={
              (isFullBleedView ? 'h-full w-full' : 'w-full max-w-7xl mx-auto') +
              ' gv-rise'
            }
          >
          {currentView === 'home' && (
            <HomePage
              starredCount={starredCount}
              onNavigate={handleNavigate}
              onSelectCategory={handleSelectCategory}
              categories={categories}
              sites={sites}
              onOpenWhatsNew={handleOpenWhatsNew}
            />
          )}

          {currentView === 'all-sites' && (
            <SitesDirectory
              sites={sites}
              categories={categories}
              onlyFavorites={false}
              onlyBestGames={false}
              onlyBestWebsites={false}
              onToggleFavoriteSite={handleToggleFavoriteSite}
              onDeleteSite={handleDeleteSite}
              onSelectCategory={handleSelectCategory}
              searchQuery={directorySearchQuery}
              onSearchChange={setDirectorySearchQuery}
            />
          )}

          {currentView === 'best-games' && (
            <SitesDirectory
              sites={sites}
              categories={categories}
              onlyFavorites={false}
              onlyBestGames={true}
              onlyBestWebsites={false}
              onToggleFavoriteSite={handleToggleFavoriteSite}
              onDeleteSite={handleDeleteSite}
              onSelectCategory={handleSelectCategory}
              searchQuery={directorySearchQuery}
              onSearchChange={setDirectorySearchQuery}
            />
          )}

          {currentView === 'best-websites' && (
            <SitesDirectory
              sites={sites}
              categories={categories}
              onlyFavorites={false}
              onlyBestGames={false}
              onlyBestWebsites={true}
              onToggleFavoriteSite={handleToggleFavoriteSite}
              onDeleteSite={handleDeleteSite}
              onSelectCategory={handleSelectCategory}
              searchQuery={directorySearchQuery}
              onSearchChange={setDirectorySearchQuery}
            />
          )}

          {currentView === 'categories' && (
            <CategoriesOverview
              categories={categories}
              sites={sites}
              onSelectCategory={handleSelectCategory}
              siteCountByCategory={siteCountByCategory}
            />
          )}

          {currentView === 'category-detail' && selectedCategory && (
            <CategoryDetail
              category={selectedCategory}
              sites={sitesInSelectedCategory}
              onBack={() => {
                setSelectedCategoryId(null);
                setCurrentView('categories');
              }}
              onToggleFavoriteSite={handleToggleFavoriteSite}
              onDeleteSite={handleDeleteSite}
            />
          )}

          {currentView === 'favorites' && (
            <div className="space-y-6">
              <StarredDirectGames
                games={starredDirectGames}
                onPlay={handlePlayDirectGame}
                onToggleFavorite={handleToggleDirectFavorite}
              />
              <SitesDirectory
                sites={sites}
                categories={categories}
                onlyFavorites={true}
                onlyBestGames={false}
                onlyBestWebsites={false}
                onToggleFavoriteSite={handleToggleFavoriteSite}
                onDeleteSite={handleDeleteSite}
                onSelectCategory={handleSelectCategory}
                searchQuery={directorySearchQuery}
                onSearchChange={setDirectorySearchQuery}
              />
            </div>
          )}

          {currentView === 'direct-games' && (
            <DirectGamesPage
              onBrowseSites={() => handleNavigate('all-sites')}
              onPlayingChange={setIsDirectGamePlaying}
              favorites={directFavoriteIds}
              onToggleFavorite={handleToggleDirectFavorite}
              launchGameId={launchDirectGameId}
              onLaunched={() => setLaunchDirectGameId(null)}
            />
          )}

          {currentView === 'videos' && <VideosPage />}

          {currentView === 'ai-chat' && <CopilotPage />}

          {currentView === 'settings' && (
            <SettingsPage
              onBackToHome={() => handleNavigate('home')}
              siteCount={sites.length}
              categoryCount={categories.length}
              favoriteCount={starredSiteIds.length}
            />
          )}

          </div>
          )}
        </main>

        {/* Docked Navigation Rail — right edge */}
        {!isDuoRail && navPosition === 'right' && renderRail('right')}
      </div>

      {/* Docked Navigation Bar — bottom edge */}
      {!isDuoRail && navPosition === 'bottom' && renderRail('bottom')}

      {/* Floating iPhone-duo Navigation Rail — right edge */}
      {isDuoRail && renderDuoRail()}

      {/* Brief Bottom Confirmation Toast */}
      {showUnlockToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full border border-orange-500/50 bg-neutral-900/95 px-5 py-2.5 shadow-2xl backdrop-blur-md text-orange-400 text-xs sm:text-sm font-semibold tracking-wide font-mono animate-toast-in shadow-orange-500/20">
          <Check className="h-4 w-4 text-orange-400 stroke-[3]" />
          <span>Unlocked</span>
        </div>
      )}

      {/* Random Game Launch Toast */}
      {randomGameToast && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-3 rounded-xl border border-orange-500/50 bg-neutral-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-md text-xs sm:text-sm font-sans tracking-wide animate-toast-in shadow-orange-500/20 max-w-sm sm:max-w-md w-auto">
          <DiceIcon className="h-5 w-5 shrink-0 rounded-[3px] shadow-xs" />
          <div className="truncate">
            <span className="text-neutral-400 text-[11px] block">Launching Random Game:</span>
            <span className="text-orange-400 font-bold truncate block">
              {randomGameToast.name} {randomGameToast.rank ? `(#${randomGameToast.rank})` : ''}
            </span>
          </div>
          <a
            href={randomGameToast.url}
            target={settings.openInNewTab ? '_blank' : '_self'}
            rel="noopener noreferrer"
            className="rounded-lg bg-orange-500 hover:bg-orange-400 text-neutral-950 px-2.5 py-1 text-xs font-bold transition-all shadow-sm active:scale-95 whitespace-nowrap ml-2 cursor-pointer"
          >
            Play Now ↗
          </a>
        </div>
      )}

      {/* First-unlock question about the Christmas theme */}
      <ChristmasPromptModal isOpen={showChristmasPrompt} onChoose={handleChristmasChoice} />

      {/* What's New in v1.5 Modal */}
      <WhatsNewModal
        isOpen={showWhatsNewModal}
        onClose={handleCloseWhatsNew}
      />

      {/* Seasonal decorations: Christmas glow and falling snow */}
      <ChristmasDecor />

      {/* Quick Return Link Problem Assistant Modal */}
      <QuickReturnFeedbackModal
        isOpen={quickReturnModal.isOpen}
        siteName={quickReturnModal.siteName}
        openedUrl={quickReturnModal.openedUrl}
        onClose={() => setQuickReturnModal({ isOpen: false })}
      />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <CloakController />
      <VaultApp />
    </SettingsProvider>
  );
}
