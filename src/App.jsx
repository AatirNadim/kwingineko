import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import ContactModal from './components/ContactModal.jsx';
const DosPlayerModal = lazy(() => import('./components/DosPlayerModal.jsx'));
import ContactSection from './components/ContactSection.jsx';
import BlogSection from './components/BlogSection.jsx';
import CertificatesSection from './components/CertificatesSection.jsx';
import FaqSection from './components/FaqSection.jsx';
import ExperienceSection from './components/ExperienceSection.jsx';
import ExpertiseSection from './components/ExpertiseSection.jsx';
import Introduction from './components/Introduction.jsx';
import NavigationRail from './components/NavigationRail.jsx';
import PersonalSidebar from './components/PersonalSidebar.jsx';
import ProjectsSection from './components/ProjectsSection.jsx';
import SiteFooter from './components/SiteFooter.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import StarfieldBackground from './components/StarfieldBackground.jsx';
import IntroSplash from './components/IntroSplash.jsx';
import CursorCat from './components/CursorCat.jsx';
import CrtOverlay from './components/CrtOverlay.jsx';
import CommandPalette from './components/CommandPalette.jsx';
import WorkstationSettings from './components/WorkstationSettings.jsx';
import { initConsoleEasterEgg } from './utils/consoleEasterEgg.js';
import { retroGames } from './data/games.js';
import { applyWorkstationTheme } from './workstationThemes.js';
import {
  DEFAULT_WORKSTATION_SETTINGS,
  fortuneAccent,
  readWorkstationSettings,
  saveWorkstationSettings,
} from './workstationPreferences.js';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

export default function App() {
  const [active, setActive] = useState('home');
  const [navOpen, setNavOpen] = useState(false);
  const [time, setTime] = useState(new Date());
  const [catStatus, setCatStatus] = useState('idle');
  const [catHungry, setCatHungry] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [activeDosGame, setActiveDosGame] = useState(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [settings, setSettings] = useState(readWorkstationSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [luckyHex, setLuckyHex] = useState(null);
  const [systemReducedMotion, setSystemReducedMotion] = useState(
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
  );
  const reducedMotion = settings.motion === 'reduced' || systemReducedMotion;
  const isNavigatingRef = useRef(false);
  const navLockTimerRef = useRef(null);
  const hungerTimerRef = useRef(null);
  const commandTriggerRef = useRef(null);
  const settingsTriggerRef = useRef(null);

  const updateSettings = useCallback((patch) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const setCrtActive = useCallback((crt) => updateSettings({ crt }), [updateSettings]);
  const toggleCatFollow = useCallback(() => {
    setSettings((current) => ({ ...current, followCursor: !current.followCursor }));
  }, []);

  const openCommandPalette = (event) => {
    if (navOpen) return;
    commandTriggerRef.current = event?.currentTarget ?? document.activeElement;
    setCommandPaletteOpen(true);
  };

  const openSettings = (event) => {
    settingsTriggerRef.current = event.currentTarget;
    setNavOpen(false);
    setSettingsOpen(true);
  };

  const openSettingsFromCommand = () => {
    const commandTrigger = commandTriggerRef.current;
    settingsTriggerRef.current = commandTrigger && commandTrigger !== document.body
      ? commandTrigger
      : Array.from(document.querySelectorAll('[data-workstation-settings-trigger]')).find(
        (trigger) => trigger.getClientRects().length,
      ) ?? null;
    setCommandPaletteOpen(false);
    setSettingsOpen(true);
  };

  useLayoutEffect(() => {
    applyWorkstationTheme(settings.theme, settings.accent);
  }, [settings.theme, settings.accent]);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-reduced-motion', reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const media = window.matchMedia(REDUCED_MOTION_QUERY);
    const update = (event) => setSystemReducedMotion(event.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    setStorageAvailable(saveWorkstationSettings(settings));
  }, [settings]);

  useEffect(() => {
    const timer = window.setInterval(() => setTime(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    hungerTimerRef.current = window.setTimeout(() => setCatHungry(true), 40_000);
    return () => window.clearTimeout(hungerTimerRef.current);
  }, []);

  const feedCat = () => {
    window.clearTimeout(hungerTimerRef.current);
    setCatHungry(false);
    hungerTimerRef.current = window.setTimeout(() => setCatHungry(true), 5 * 60_000);
  };

  // A small synthesized audio note accompanies each hunger cue where browser audio is available.
  useEffect(() => {
    if (!catHungry || !settings.catSound) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const context = new AudioContextClass();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(740, context.currentTime);
      oscillator.frequency.exponentialRampToValueAtTime(520, context.currentTime + 0.22);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.07, context.currentTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.26);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.27);
      oscillator.onended = () => context.close();
    } catch { /* Audio may be unavailable or blocked until a visitor interacts. */ }
  }, [catHungry, settings.catSound]);

  useEffect(() => {
    if (!catHungry || reducedMotion) return;
    const originalTitle = document.title;
    let showReminder = false;
    const timer = window.setInterval(() => {
      showReminder = !showReminder;
      document.title = showReminder ? '🐈 Feed me!' : originalTitle;
    }, 1200);
    return () => {
      window.clearInterval(timer);
      document.title = originalTitle;
    };
  }, [catHungry, reducedMotion]);

  // Global keyboard shortcut listeners (Cmd+K / Ctrl+K and /)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeDosGame !== null || contactModalOpen || settingsOpen || navOpen) {
        return;
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (!commandPaletteOpen) commandTriggerRef.current = document.activeElement;
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === '/' && !commandPaletteOpen) {
        const tag = e.target.tagName?.toLowerCase();
        if (tag !== 'input' && tag !== 'textarea' && !e.target.isContentEditable) {
          e.preventDefault();
          commandTriggerRef.current = document.activeElement;
          setCommandPaletteOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen, activeDosGame, contactModalOpen, settingsOpen, navOpen]);

  // DEVTOOLS easter egg and scrollspy for active directory item
  useEffect(() => {
    initConsoleEasterEgg({
      onToggleCrt: () => setSettings((current) => ({ ...current, crt: !current.crt })),
      onLaunchArcade: () => setActiveDosGame(retroGames[0]),
      onOpenComposer: () => setContactModalOpen(true),
    });
  }, []);

  // Synchronize active section in sticky NavigationRail with viewport scroll
  useEffect(() => {
    const sectionIds = ['home', 'experience', 'work', 'expertise', 'writing', 'certificates', 'faq', 'contact'];
    let ticking = false;

    const updateActiveSection = () => {
      if (isNavigatingRef.current) return;

      // 1. If at/near the bottom of the document, activate the last section ('contact')
      const scrollBottom = window.innerHeight + window.scrollY;
      const docHeight = document.documentElement.scrollHeight;
      if (scrollBottom >= docHeight - 80) {
        setActive(sectionIds[sectionIds.length - 1]);
        return;
      }

      // 2. If at the very top of the page, activate 'home'
      if (window.scrollY < 120) {
        setActive(sectionIds[0]);
        return;
      }

      // 3. Reading anchor line: 180px from top of viewport (below sticky header)
      const targetOffset = 180;
      let currentActive = null;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= targetOffset && rect.bottom > targetOffset) {
          currentActive = id;
          break;
        }
      }

      if (currentActive) {
        setActive(currentActive);
      }
    };

    const handleScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(() => {
          updateActiveSection();
          ticking = false;
        });
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });
    updateActiveSection(); // Initial sync

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      if (navLockTimerRef.current) window.clearTimeout(navLockTimerRef.current);
    };
  }, []);

  const navigateTo = (id) => {
    setActive(id);
    setNavOpen(false);
    isNavigatingRef.current = true;
    if (navLockTimerRef.current) window.clearTimeout(navLockTimerRef.current);
    navLockTimerRef.current = window.setTimeout(() => {
      isNavigatingRef.current = false;
    }, 900);

    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth' });
  };

  return (
    <>
      <StarfieldBackground intensity={settings.starfield} reducedMotion={reducedMotion} theme={settings.theme} accent={settings.accent} />
      <IntroSplash reducedMotion={reducedMotion} />
      <CursorCat
        active={settings.followCursor}
        hungry={catHungry}
        onStatusChange={setCatStatus}
        reducedMotion={reducedMotion}
        appearance={settings.catAppearance}
      />
      <div className="relative z-[1] w-full pt-1 min-[380px]:pt-1 sm:pt-2 lg:pt-3">
        <a
          href="#main"
          className="fixed left-[-10000px] top-[10px] z-[120] bg-yellow p-[10px] text-surface focus:left-[10px]"
        >
          Skip to content
        </a>
        <SiteHeader
          time={time}
          navOpen={navOpen}
          onToggleNavigation={() => setNavOpen((open) => !open)}
          onHome={(event) => {
            event.preventDefault();
            navigateTo('home');
          }}
          onOpenCommandPalette={openCommandPalette}
          onOpenSettings={openSettings}
          crtActive={settings.crt}
          onToggleCrt={setCrtActive}
        />
        <div className="mx-auto grid w-[calc(100%-16px)] max-w-[1360px] grid-cols-1 items-start gap-3 pt-3 min-[380px]:w-[calc(100%-24px)] sm:w-[calc(100%-32px)] sm:gap-4 sm:pt-4 md:w-[calc(100%-48px)] lg:w-[calc(100%-64px)] lg:grid-cols-[200px_minmax(0,1fr)_258px] lg:gap-[22px] lg:pt-6">
          <NavigationRail
            open={navOpen}
            onClose={() => setNavOpen(false)}
            active={active}
            time={time}
            onNavigate={navigateTo}
          />
          <main id="main" tabIndex="-1" className="main-container min-w-0 focus:outline-none">
            <Introduction onExplore={() => navigateTo('work')} reducedMotion={reducedMotion} />
            <ExperienceSection />
            <ProjectsSection />
            <ExpertiseSection />
            <BlogSection reducedMotion={reducedMotion} />
            <CertificatesSection />
            <FaqSection onLaunchGame={(game) => setActiveDosGame(game)} />
            <ContactSection onOpenComposer={() => setContactModalOpen(true)} />
          </main>
          <PersonalSidebar
            followEnabled={settings.followCursor}
            onToggleFollow={toggleCatFollow}
            catStatus={catStatus}
            catHungry={catHungry}
            catAppearance={settings.catAppearance}
            onFeedCat={feedCat}
            onOpenSettings={openSettings}
            cookieSound={settings.cookieSound}
            onCookieSoundChange={(cookieSound) => updateSettings({ cookieSound })}
            onLuckyHex={setLuckyHex}
            reducedMotion={reducedMotion}
          />
        </div>
        <SiteFooter
          onHome={(event) => {
            event.preventDefault();
            navigateTo('home');
          }}
          onOpenCommandPalette={openCommandPalette}
        />
        <ContactModal isOpen={contactModalOpen} onClose={() => setContactModalOpen(false)} />
        {activeDosGame && (
          <Suspense fallback={<div className="fixed inset-0 z-[110] grid place-items-center bg-canvas/90 p-4" role="status">Loading game player…</div>}>
            <DosPlayerModal
              isOpen
              game={activeDosGame}
              onClose={() => setActiveDosGame(null)}
              onGameChange={(nextGame) => setActiveDosGame(nextGame)}
            />
          </Suspense>
        )}
        <CommandPalette
          isOpen={commandPaletteOpen}
          onClose={() => setCommandPaletteOpen(false)}
          onNavigate={navigateTo}
          onLaunchArcade={() => setActiveDosGame(retroGames[0])}
          onToggleCrt={setCrtActive}
          crtActive={settings.crt}
          onToggleCat={toggleCatFollow}
          catFollowActive={settings.followCursor}
          onOpenComposer={() => setContactModalOpen(true)}
          onOpenSettings={openSettingsFromCommand}
        />
        <WorkstationSettings
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          storageAvailable={storageAvailable}
          onChange={updateSettings}
          onReset={() => setSettings(DEFAULT_WORKSTATION_SETTINGS)}
          luckyHex={fortuneAccent(luckyHex)}
          returnFocusRef={settingsTriggerRef}
        />
        <CrtOverlay active={settings.crt} onToggle={setCrtActive} reducedMotion={reducedMotion} />
      </div>
    </>
  );
}
