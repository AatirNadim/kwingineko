import { memo, useEffect, useRef, useState } from 'react';
import { DEFAULT_CAT_APPEARANCE, getCatCoat, getCatSize } from '../catAppearance.js';

const PIXELS = {
  k: '#141512', // Dark charcoal outline, pupil, shadow
  v: '#f8f8f2', // Muzzle
  p: '#f92672', // Monokai pink collar and nose
  r: '#ff8a80', // Soft pink inner ear and cheek blush
  y: '#e6db74', // Monokai yellow bell
  e: '#a6e22e', // Monokai lime green eyes
};

// 24x24 frames facing right. t/s mark tabby stripes, a/c mark patches,
// and w marks the tuxedo bib and paws. f is the sitting cat's expression.
// RUN_1: Stride extension (front paws reaching forward, hind legs extended back, arched tail)
const RUN_1 = [
  '........................',
  '....kk..................',
  '...kmmk.................',
  '...kssk.........kk...kk.',
  '..kmmk.........krk..krk.',
  '..kmmk........krmk.krmk.',
  '...kmmk......kmmsskmccmk',
  '....kmmk....kmmcccmkekmk',
  '.....kmmk..kbbccmmmvvpkk',
  '......kmmk..kbbmmmmbbkk.',
  '.......kmmk..kbbkkpyk...',
  '......kbaabk.kbbkwwk....',
  '.....kaahhhhhhhtbkwwwk..',
  '....kaaaabbtbbtbbkwwk...',
  '...kbbaak.ktbbtbbbbkbbk.',
  '..kbbbbk...kbbtbbbbbkwwk',
  '.kwwk.......kkbbbbbbkwwk',
  'kwwwk.........kkkkk...kk',
  '.kkk....................',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

// RUN_2: Stride gather (paws tucked under body mid-leap, tail flick)
const RUN_2 = [
  '........................',
  '........................',
  '................kk...kk.',
  '...............krk..krk.',
  '.....kk.......krmk.krmk.',
  '....kmmk.....kmmsskmccmk',
  '...kssk.....kmmcccmkekmk',
  '...kmmk....kbbccmmmvvpkk',
  '....kmmk....kbbmmmmbbkk.',
  '....kmmk.....kbbkkpyk...',
  '.....kmmk...kbbbkwwk....',
  '......kmmkkbthhhhkwwwk..',
  '.....kaaabbbtbbbtbkwwk..',
  '....kbaaaabbtbbbtbbkk...',
  '......kaabbk..kbtbbk....',
  '.......kbbk....kbbk.....',
  '.......kwwk....kwwk.....',
  '......kwwwk...kwwwk.....',
  '.......kkk.....kkk......',
  '........................',
  '........................',
  '........................',
  '........................',
  '........................',
];

// CAUGHT: Sitting neat, happy curved eyes (^ _ ^), pink blush, white paws side-by-side, tail curled
const CAUGHT = [
  '........................',
  '........k.......k.......',
  '.......krk.....krk......',
  '......krmk....krmk......',
  '......krmkkkkkkrmk......',
  '.....kmmhhhhhhhcck......',
  '....kmmmmmsmsmscccmk....',
  '....kmmffmmmmmmffcck....',
  '...krmfmmfmmmmfmmfrmk...',
  '...krmssmmmmmmmmssrmk...',
  '....kmmmmvvppvvmmmmk....',
  '.....kmmmvvvvvvmmmk.....',
  '......kpppppypppk.......',
  '.....kbbkwwwwwwkbbk.....',
  '....kaabkmwwwwmkbttk....',
  '...kaaabkmwwwwmkbtbbk...',
  '...kaabbkbbkkbbkttbbk...',
  '...kbbbbkwwkkwwkbbbbk...',
  '..kkbttbkwwkkwwkttbbk...',
  '.kmmkbbbkwwkkwwkbbbkk...',
  '.ksskkbbkwwkkwwkbbk.....',
  '..kmmkkkkwwkkwwkkk......',
  '...kkk...kk..kk.........',
  '........................',
];

const FRAMES = { RUN_1, RUN_2, CAUGHT };
const BUBBLE_TEXTS = ['♥ gotcha!', 'meow!'];
const SPEED = 160; // pixels per second
const RUN_FRAME_DISTANCE = 32; // pixels traveled per animation frame
const CATCH_RADIUS = 28;
const RESUME_RADIUS = 34;
const REDUCED_MOTION_OFFSET = 24;

const PixelSprite = memo(function PixelSprite({ frame, appearance }) {
  const rows = FRAMES[frame] || CAUGHT;
  const coat = getCatCoat(appearance.coat);
  const { pattern } = appearance;
  const { cursor: size } = getCatSize(appearance.size);
  const fur = coat.id === 'charcoal' ? '#252720' : coat.fur;
  const colors = {
    ...PIXELS,
    b: fur,
    m: coat.mid,
    h: coat.highlight,
    f: coat.face,
    w: pattern === 'tuxedo' ? PIXELS.v : fur,
    t: pattern === 'tabby' ? coat.marking : fur,
    s: pattern === 'tabby' ? coat.marking : coat.mid,
    a: pattern === 'patches' ? coat.marking : fur,
    c: pattern === 'patches' ? coat.marking : coat.mid,
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      width={size}
      height={size}
      className="[image-rendering:pixelated]"
    >
      {rows.flatMap((row, y) =>
        [...row].map((pixel, x) =>
          pixel === '.' ? null : (
            <rect
              key={`${x}-${y}`}
              x={x}
              y={y}
              width="1"
              height="1"
              fill={colors[pixel]}
            />
          )
        )
      )}
    </svg>
  );
});

export default function CursorCat({
  active = false,
  hungry = false,
  onStatusChange,
  reducedMotion = false,
  appearance = DEFAULT_CAT_APPEARANCE,
}) {
  const catHalfSize = getCatSize(appearance.size).cursor / 2;
  const [pos, setPos] = useState(() => ({
    x: typeof window !== 'undefined' ? Math.max(catHalfSize, window.innerWidth - 80) : 100,
    y: typeof window !== 'undefined' ? Math.max(catHalfSize, window.innerHeight - 80) : 100,
  }));
  const [frame, setFrame] = useState('CAUGHT');
  const [facingLeft, setFacingLeft] = useState(false);
  const [isCaught, setIsCaught] = useState(false);
  const [bubbleText, setBubbleText] = useState('♥ gotcha!');
  const [toastMessage, setToastMessage] = useState('');

  const posRef = useRef(pos);
  posRef.current = pos;

  const mouseRef = useRef({ x: null, y: null, active: false });
  const statusRef = useRef('idle');
  const isCaughtRef = useRef(false);
  const isObservingRef = useRef(false);
  const runDistanceRef = useRef(0);
  const currentFrameRef = useRef('CAUGHT');
  const rafRef = useRef(null);
  const lastTimeRef = useRef(null);
  const touchTimeoutRef = useRef(null);

  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(''), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const setCatStatus = (status) => {
    if (statusRef.current !== status) {
      statusRef.current = status;
      onStatusChangeRef.current?.(status);
    }
  };

  const updateRunFrame = (from, to) => {
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance === 0) return;

    if (currentFrameRef.current === 'CAUGHT') {
      currentFrameRef.current = 'RUN_1';
      runDistanceRef.current = 0;
      setFrame('RUN_1');
    }

    runDistanceRef.current += distance;
    const framesAdvanced = Math.floor(runDistanceRef.current / RUN_FRAME_DISTANCE);
    if (framesAdvanced > 0) {
      runDistanceRef.current %= RUN_FRAME_DISTANCE;
      if (framesAdvanced % 2 === 1) {
        const nextFrame = currentFrameRef.current === 'RUN_1' ? 'RUN_2' : 'RUN_1';
        currentFrameRef.current = nextFrame;
        setFrame(nextFrame);
      }
    }
  };

  useEffect(() => {
    if (!active) {
      setCatStatus('idle');
      return;
    }

    if (reducedMotion) {
      currentFrameRef.current = 'CAUGHT';
      setFrame('CAUGHT');
    }

    const keepInView = (x, y) => ({
      x: Math.max(catHalfSize, Math.min(window.innerWidth - catHalfSize, x)),
      y: Math.max(catHalfSize, Math.min(window.innerHeight - catHalfSize, y)),
    });

    const keepCatInView = () => {
      const current = posRef.current;
      const next = keepInView(current.x, current.y);
      if (next.x !== current.x || next.y !== current.y) setPos(next);
    };

    const handlePointerMove = (e) => {
      mouseRef.current = {
        x: e.clientX,
        y: e.clientY,
        active: true,
      };
    };

    const handleTouchMove = (e) => {
      if (!e.touches || e.touches.length === 0) return;
      const touch = e.touches[0];
      mouseRef.current = {
        x: touch.clientX,
        y: touch.clientY,
        active: true,
      };
      if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
      touchTimeoutRef.current = setTimeout(() => {
        mouseRef.current.active = false;
        setCatStatus('idle');
      }, 2500);
    };

    const handleMouseLeave = () => {
      mouseRef.current.active = false;
      isCaughtRef.current = false;
      setIsCaught(false);
      setFrame('CAUGHT');
      currentFrameRef.current = 'CAUGHT';
      setCatStatus('idle');
    };

    const handleMouseEnter = (e) => {
      mouseRef.current = {
        x: e.clientX,
        y: e.clientY,
        active: true,
      };
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('mousemove', handlePointerMove, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchstart', handleTouchMove, { passive: true });
    window.addEventListener('resize', keepCatInView);
    document.addEventListener('mouseleave', handleMouseLeave);
    document.addEventListener('mouseenter', handleMouseEnter);
    keepCatInView();

    lastTimeRef.current = performance.now();

    const loop = (time) => {
      const dt = Math.min((time - lastTimeRef.current) / 1000, 0.1);
      lastTimeRef.current = time;

      const mouse = mouseRef.current;
      const currentPos = posRef.current;

      // Hold position while hungry so the cursor cat can be clicked for a feeding hint.
      if (hungry) {
        isCaughtRef.current = false;
        setIsCaught(false);
        setCatStatus('hungry');
        if (currentFrameRef.current !== 'CAUGHT') {
          currentFrameRef.current = 'CAUGHT';
          setFrame('CAUGHT');
        }
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      if (!mouse.active || mouse.x === null || mouse.y === null) {
        setCatStatus('idle');
        if (currentFrameRef.current !== 'CAUGHT') {
          currentFrameRef.current = 'CAUGHT';
          setFrame('CAUGHT');
        }
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      const dx = mouse.x - currentPos.x;
      const dy = mouse.y - currentPos.y;
      const dist = Math.hypot(dx, dy);

      // Inspect hero portrait boundary so cat respects the interactive canvas
      const portraitEl = typeof document !== 'undefined' ? document.getElementById('hero-portrait') : null;
      const portraitRect = portraitEl ? portraitEl.getBoundingClientRect() : null;
      const PORTRAIT_BUFFER = 20;
      const hasPortrait = Boolean(portraitRect && portraitRect.width > 0 && portraitRect.height > 0);
      const pLeft = hasPortrait ? portraitRect.left - PORTRAIT_BUFFER : -9999;
      const pRight = hasPortrait ? portraitRect.right + PORTRAIT_BUFFER : -9999;
      const pTop = hasPortrait ? portraitRect.top - PORTRAIT_BUFFER : -9999;
      const pBottom = hasPortrait ? portraitRect.bottom + PORTRAIT_BUFFER : -9999;

      const isMouseInPortrait = Boolean(
        hasPortrait &&
        mouse.x >= pLeft &&
        mouse.x <= pRight &&
        mouse.y >= pTop &&
        mouse.y <= pBottom
      );

      // Determine target position: if mouse is in portrait, clamp target to outer perimeter
      let targetX = mouse.x;
      let targetY = mouse.y;

      if (isMouseInPortrait) {
        const dL = Math.abs(mouse.x - pLeft);
        const dR = Math.abs(mouse.x - pRight);
        const dT = Math.abs(mouse.y - pTop);
        const dB = Math.abs(mouse.y - pBottom);
        const minD = Math.min(dL, dR, dT, dB);

        if (minD === dL) {
          targetX = pLeft;
          targetY = Math.max(pTop, Math.min(pBottom, mouse.y));
        } else if (minD === dR) {
          targetX = pRight;
          targetY = Math.max(pTop, Math.min(pBottom, mouse.y));
        } else if (minD === dT) {
          targetY = pTop;
          targetX = Math.max(pLeft, Math.min(pRight, mouse.x));
        } else {
          targetY = pBottom;
          targetX = Math.max(pLeft, Math.min(pRight, mouse.x));
        }

        const target = keepInView(targetX, targetY);
        targetX = target.x;
        targetY = target.y;
      }

      if (reducedMotion) {
        if (isMouseInPortrait) {
          isCaughtRef.current = false;
          setIsCaught(false);
          setCatStatus('observing');
          if (targetX !== currentPos.x || targetY !== currentPos.y) {
            setPos({ x: targetX, y: targetY });
          }
          const portraitCenterX = (portraitRect.left + portraitRect.right) / 2;
          setFacingLeft(targetX > portraitCenterX);
          rafRef.current = requestAnimationFrame(loop);
          return;
        }

        // Reduced motion: sit quietly near target without fast running animation
        const isClose = dist <= CATCH_RADIUS;
        if (isClose) {
          if (!isCaughtRef.current) {
            isCaughtRef.current = true;
            setIsCaught(true);
            setBubbleText(BUBBLE_TEXTS[Math.floor(Math.random() * BUBBLE_TEXTS.length)]);
          }
          setCatStatus('caught');
        } else {
          isCaughtRef.current = false;
          setIsCaught(false);
          setCatStatus('stalking');
          // Gently jump position near cursor without running animation
          const next = keepInView(mouse.x + REDUCED_MOTION_OFFSET, mouse.y + REDUCED_MOTION_OFFSET);
          if (next.x !== currentPos.x || next.y !== currentPos.y) {
            setPos(next);
          }
        }
        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      // If mouse is inside portrait, cat stalks to the boundary and perches observing
      if (isMouseInPortrait) {
        isCaughtRef.current = false;
        setIsCaught(false);
        const tdx = targetX - currentPos.x;
        const tdy = targetY - currentPos.y;
        const tdist = Math.hypot(tdx, tdy);

        // Hysteresis window: settle at <=12px, re-engage stalking if target shifts >24px
        if (isObservingRef.current) {
          if (tdist > 24) {
            isObservingRef.current = false;
            setCatStatus('stalking');
          } else {
            setCatStatus('observing');
            if (currentFrameRef.current !== 'CAUGHT') {
              currentFrameRef.current = 'CAUGHT';
              setFrame('CAUGHT');
            }
            const portraitCenterX = (portraitRect.left + portraitRect.right) / 2;
            setFacingLeft(currentPos.x > portraitCenterX);
            rafRef.current = requestAnimationFrame(loop);
            return;
          }
        } else {
          if (tdist <= 12) {
            isObservingRef.current = true;
            setCatStatus('observing');
            if (currentFrameRef.current !== 'CAUGHT') {
              currentFrameRef.current = 'CAUGHT';
              setFrame('CAUGHT');
            }
            const portraitCenterX = (portraitRect.left + portraitRect.right) / 2;
            setFacingLeft(currentPos.x > portraitCenterX);
            rafRef.current = requestAnimationFrame(loop);
            return;
          } else {
            setCatStatus('stalking');
          }
        }

        // Moving towards boundary perimeter
        const step = Math.min(SPEED * dt, tdist);
        const next = keepInView(
          currentPos.x + (tdx / tdist) * step,
          currentPos.y + (tdy / tdist) * step,
        );
        setPos(next);

        if (tdx < -1) {
          setFacingLeft(true);
        } else if (tdx > 1) {
          setFacingLeft(false);
        }

        updateRunFrame(currentPos, next);

        rafRef.current = requestAnimationFrame(loop);
        return;
      }

      // Standard hysteresis logic when mouse is outside the portrait
      isObservingRef.current = false;
      if (isCaughtRef.current) {
        if (dist > RESUME_RADIUS) {
          isCaughtRef.current = false;
          setIsCaught(false);
          setCatStatus('stalking');
        } else {
          // Stay caught
          setCatStatus('caught');
          if (currentFrameRef.current !== 'CAUGHT') {
            currentFrameRef.current = 'CAUGHT';
            setFrame('CAUGHT');
          }
          rafRef.current = requestAnimationFrame(loop);
          return;
        }
      } else {
        if (dist <= CATCH_RADIUS) {
          isCaughtRef.current = true;
          setIsCaught(true);
          setBubbleText(BUBBLE_TEXTS[Math.floor(Math.random() * BUBBLE_TEXTS.length)]);
          setCatStatus('caught');
          if (currentFrameRef.current !== 'CAUGHT') {
            currentFrameRef.current = 'CAUGHT';
            setFrame('CAUGHT');
          }
          rafRef.current = requestAnimationFrame(loop);
          return;
        } else {
          setCatStatus('stalking');
        }
      }

      // Moving towards mouse outside the portrait
      const step = Math.min(SPEED * dt, dist);
      let nextX = currentPos.x + (dx / dist) * step;
      let nextY = currentPos.y + (dy / dist) * step;

      // Prevent cat from cutting through the portrait bounding box
      if (hasPortrait && nextX >= pLeft && nextX <= pRight && nextY >= pTop && nextY <= pBottom) {
        const dL = Math.abs(nextX - pLeft);
        const dR = Math.abs(nextX - pRight);
        const dT = Math.abs(nextY - pTop);
        const dB = Math.abs(nextY - pBottom);
        const minD = Math.min(dL, dR, dT, dB);
        if (minD === dL) nextX = pLeft;
        else if (minD === dR) nextX = pRight;
        else if (minD === dT) nextY = pTop;
        else nextY = pBottom;
      }

      // Viewport boundary clamping
      const next = keepInView(nextX, nextY);
      setPos(next);

      // Flip orientation based on horizontal travel
      if (dx < -1) {
        setFacingLeft(true);
      } else if (dx > 1) {
        setFacingLeft(false);
      }

      // Advance the stride only as the cat actually moves.
      updateRunFrame(currentPos, next);

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (touchTimeoutRef.current) clearTimeout(touchTimeoutRef.current);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchstart', handleTouchMove);
      window.removeEventListener('resize', keepCatInView);
      document.removeEventListener('mouseleave', handleMouseLeave);
      document.removeEventListener('mouseenter', handleMouseEnter);
    };
  }, [active, hungry, reducedMotion, catHalfSize]);

  if (!active) return null;

  return (
    <>
    <div
      aria-hidden={!hungry}
      className={`fixed z-40 select-none ${isCaught ? '' : 'will-change-transform'} ${hungry ? 'pointer-events-auto' : 'pointer-events-none'}`}
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${pos.x - catHalfSize}px, ${pos.y - catHalfSize}px, 0)`,
      }}
    >
      <div className={`relative select-none ${hungry ? 'pointer-events-auto' : 'pointer-events-none'}`}>
        {(isCaught || hungry) && (
          <div
            role="status"
            aria-live="polite"
            className={`pointer-events-none absolute max-w-[160px] whitespace-nowrap bg-[#f8f8f2] text-[#141512] font-mono text-[9px] px-1.5 py-0.5 border border-[#141512] shadow-[2px_2px_0_#f92672] ${
              pos.y < catHalfSize + 22 ? 'top-full mt-1.5' : 'bottom-full mb-1.5'
            } ${
              pos.x < 80
                ? 'left-0'
                : pos.x > (typeof window !== 'undefined' ? window.innerWidth - 80 : 800)
                ? 'right-0'
                : 'left-1/2 -translate-x-1/2'
            }`}
          >
            {hungry ? 'feed me' : bubbleText}
          </div>
        )}
        <div style={{ transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)' }}>
          {hungry ? (
            <button
              type="button"
              onClick={() => setToastMessage('Feed me in the Desk Companion panel — click the cat there five times.')}
              aria-label="Show where to feed the hungry cursor cat"
              className="block cursor-pointer rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e6db74]"
            >
              <PixelSprite frame={frame} appearance={appearance} />
            </button>
          ) : <PixelSprite frame={frame} appearance={appearance} />}
        </div>
      </div>
    </div>
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 left-1/2 z-50 -translate-x-1/2 border border-yellow bg-[#1e1f1c] px-4 py-2.5 font-mono text-xs text-yellow shadow-[4px_4px_0_rgba(0,0,0,0.5)] max-w-[90vw]"
        >
          {toastMessage}
        </div>
      )}
    </>
  );
}
