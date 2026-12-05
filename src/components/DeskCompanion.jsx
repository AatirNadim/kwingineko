import { useEffect, useRef, useState } from 'react';
import { Crosshair, Heart } from 'lucide-react';
import DeskCatSprite from './DeskCatSprite.jsx';
import PanelFrame from './PanelFrame.jsx';

const LINES = [
  'meow!',
  'have you tried turning it off and on again?',
  'aatir wrote this site. i supervised.',
  'purr... 0 errors, 0 warnings, 1 purr',
  'i sat on the keyboard and fixed a bug',
  'all systems nominal on this workstation',
  'curiosity never killed nietzsche\'s cat',
  'kernel advisory: treats are running low',
  'nap time is sacred',
  'no mice were harmed making this site',
];

export default function DeskCompanion({ followEnabled = false, onToggleFollow, catStatus = 'idle', hungry = false, onFeed, appearance }) {
  const [petStreak, setPetStreak] = useState(0);
  const [feedProgress, setFeedProgress] = useState(0);
  const [line, setLine] = useState('');
  const [blinking, setBlinking] = useState(false);
  const [hopping, setHopping] = useState(false);
  const [kissing, setKissing] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const lineTimer = useRef();
  const hopTimer = useRef();
  const blinkTimeout = useRef();
  const hopFrame = useRef();
  const kissTimer = useRef();
  const wasHungry = useRef(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const coarseMedia = window.matchMedia('(pointer: coarse)');
      setIsTouchDevice(coarseMedia.matches);
      const handleMedia = (e) => setIsTouchDevice(e.matches);
      coarseMedia.addEventListener?.('change', handleMedia);
      return () => coarseMedia.removeEventListener?.('change', handleMedia);
    }
  }, []);

  useEffect(() => {
    if (hungry && !wasHungry.current) {
      setPetStreak(0);
      setFeedProgress(0);
      setKissing(false);
      window.clearTimeout(lineTimer.current);
      window.clearTimeout(kissTimer.current);
      setLine('meow... could you feed me?');
    } else if (!hungry && wasHungry.current) {
      setFeedProgress(0);
      setLine('thank you! that was delicious ♥');
      window.clearTimeout(lineTimer.current);
      lineTimer.current = window.setTimeout(() => setLine(''), 3500);
    }
    wasHungry.current = hungry;
  }, [hungry]);

  useEffect(() => {
    const blinkTimer = window.setInterval(() => {
      window.clearTimeout(blinkTimeout.current);
      setBlinking(true);
      blinkTimeout.current = window.setTimeout(() => setBlinking(false), 160);
    }, 3500);
    return () => {
      window.clearInterval(blinkTimer);
      window.clearTimeout(lineTimer.current);
      window.clearTimeout(hopTimer.current);
      window.clearTimeout(kissTimer.current);
      window.clearTimeout(blinkTimeout.current);
      window.cancelAnimationFrame(hopFrame.current);
    };
  }, []);

  const pet = () => {
    if (hungry) return;
    const next = petStreak + 1;
    const earnedKiss = next === 7;
    setPetStreak(earnedKiss ? 0 : next);
    setLine(earnedKiss ? 'mwah! you earned a kitty kiss 💋' : LINES[Math.floor(Math.random() * LINES.length)]);
    setHopping(false);
    window.cancelAnimationFrame(hopFrame.current);
    hopFrame.current = window.requestAnimationFrame(() => setHopping(true));
    window.clearTimeout(hopTimer.current);
    hopTimer.current = window.setTimeout(() => setHopping(false), 300);
    window.clearTimeout(kissTimer.current);
    setKissing(earnedKiss);
    if (earnedKiss) kissTimer.current = window.setTimeout(() => setKissing(false), 1000);
    window.clearTimeout(lineTimer.current);
    lineTimer.current = window.setTimeout(() => setLine(''), 3500);
  };

  const feed = () => {
    if (!hungry) return;
    const next = feedProgress + 1;
    if (next >= 5) {
      setFeedProgress(5);
      onFeed?.();
      return;
    }
    setFeedProgress(next);
    setLine(`nom nom... ${5 - next} more ${5 - next === 1 ? 'bite' : 'bites'}!`);
  };

  return (
    <PanelFrame title="DESK_COMPANION" symbol="CAT">
      <button
        onClick={hungry ? feed : pet}
        aria-label={hungry ? `Feed the desk companion cat, ${5 - feedProgress} clicks remaining` : 'Pet the desk companion cat'}
        className={`group relative grid h-[116px] w-full place-items-center overflow-hidden bg-surface-well text-yellow transition-colors hover:bg-focus active:scale-[0.99] focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow ${hungry ? 'cursor-pointer' : ''}`}
      >
        <span className="absolute right-3 top-2 font-mono text-xs text-pink" aria-hidden="true">✦</span>
        <span className={`relative block ${hopping ? 'animate-cat-hop' : ''} ${kissing ? 'animate-cat-kiss' : ''}`}>
          <DeskCatSprite appearance={appearance} blinking={blinking} animateTail />
          {kissing && (
            <span aria-hidden="true" className="pointer-events-none absolute -right-2 -top-2 text-xl animate-heart-pop">
              ❤️
            </span>
          )}
        </span>
      </button>

      {line && (
        <p
          aria-live="polite"
          className="pointer-events-none select-none mx-[10px] mt-2 border border-line bg-surface px-[9px] py-[6px] text-center font-mono text-xs leading-[1.4] text-ink shadow-[2px_2px_0_#f92672]"
        >
          {line}
        </p>
      )}

      <div className="flex items-center justify-between px-[10px] pb-[3px] pt-2">
        <b className="font-display text-xs text-ink">tiny coworker</b>
        <span className="font-mono text-[9px] text-muted">
          {hungry ? `bites: ${feedProgress}/5` : `pets: ${petStreak}/7`}
        </span>
      </div>

      <div className="flex items-center gap-[5px] px-[10px] py-[2px] font-mono text-[9.5px] text-muted">
        <Heart size={11} className={hungry ? 'text-yellow' : 'text-pink'} />
        <span>
          {hungry
            ? (isTouchDevice ? 'tap the cat 5 times to feed' : 'click the cat 5 times to feed')
            : (isTouchDevice ? 'touch screen: tap to pet' : 'click to pet the cat')}
        </span>
      </div>

      <div className="mt-2 border-t border-line-subtle px-[10px] pb-2 pt-2 font-mono">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-ink">
            <Crosshair size={12} className="text-lime" />
            <span>CURSOR CHASE</span>
          </div>
          <button
            type="button"
            role="switch"
            aria-label="Toggle cursor chasing cat"
            aria-checked={followEnabled}
            onClick={onToggleFollow}
            className={`flex min-h-[44px] items-center justify-center gap-1.5 border px-3 py-2 text-[9.5px] font-bold tracking-wider transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow ${
              followEnabled
                ? 'border-lime bg-lime/10 text-lime shadow-[2px_2px_0_#a6e22e]'
                : 'border-line bg-surface text-muted hover:border-line hover:text-ink'
            }`}
          >
            <span className={followEnabled ? 'text-lime' : 'text-muted-dim'}>
              {followEnabled ? '●' : '○'}
            </span>
            <span>{followEnabled ? 'ACTIVE' : 'OFF'}</span>
          </button>
        </div>
        <div className="mt-1.5 flex items-center gap-1 text-[9.5px] leading-tight">
          <span className="text-muted-dim">SYS.STALKER //</span>
          {!followEnabled ? (
            <span className="text-muted">{isTouchDevice ? 'TOUCH SCREEN · TAP TO STALK' : 'STANDBY · CLICK TO DEPLOY'}</span>
          ) : catStatus === 'hungry' ? (
            <span className="font-semibold text-yellow tracking-wide">♡ HUNGRY · FEED IN DESK_COMPANION</span>
          ) : catStatus === 'observing' ? (
            <span className="font-semibold text-yellow tracking-wide">◐ CURIOUS · OBSERVING PORTRAIT</span>
          ) : catStatus === 'caught' ? (
            <span className="font-semibold text-pink">♥ TARGET CAUGHT! [PURR]</span>
          ) : catStatus === 'stalking' ? (
            <span className="text-lime">▶ STALKING SPEED: 160PX/S</span>
          ) : (
            <span className="text-muted">❚❚ TARGET OUT OF REACH</span>
          )}
        </div>
      </div>
    </PanelFrame>
  );
}
