import { useEffect, useRef } from 'react';
import { DEFAULT_THEME_COLORS } from '../workstationThemes.js';

const STAR_COLORS = [
  { token: 'ink', threshold: 0.30 },
  { token: 'ink-secondary', threshold: 0.46 },
  { token: 'muted-dim', threshold: 0.58 },
  { token: 'lime', threshold: 0.71 },
  { token: 'pink', threshold: 0.82 },
  { token: 'yellow', threshold: 0.92 },
  { token: 'violet', threshold: 1 },
];

const DENSITY = { low: 0.42, normal: 1, high: 1.6 };
const DENSITY_BOOST = 1.15;

function readPalette() {
  const rootStyles = getComputedStyle(document.documentElement);
  return Object.fromEntries(STAR_COLORS.map(({ token }) => {
    const channels = rootStyles.getPropertyValue(`--${token}`).trim();
    return [token, channels ? `rgb(${channels})` : DEFAULT_THEME_COLORS[token]];
  }));
}

function createStars(width, height, intensity) {
  const baselineCount = Math.min(340, Math.max(120, Math.round((width * height) / 4800)));
  const count = Math.round(baselineCount * DENSITY[intensity] * DENSITY_BOOST);
  return Array.from({ length: count }, () => {
    const sizeRoll = Math.random();
    const size = sizeRoll < 0.78 ? 1 : sizeRoll < 0.96 ? 2 : 3;
    const roll = Math.random();
    const { token } = STAR_COLORS.find(({ threshold }) => roll < threshold);
    let baseAlpha;

    if (token === 'muted-dim') {
      baseAlpha = Math.random() * 0.25 + 0.35;
    } else if (token === 'ink-secondary') {
      baseAlpha = Math.random() * 0.3 + 0.45;
    } else {
      baseAlpha = Math.random() * 0.35 + 0.55;
    }

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      size,
      alpha: Math.min(1, size === 3 ? baseAlpha + 0.1 : baseAlpha),
      twinkle: Math.random() * 1.2 + 0.4,
      phase: Math.random() * Math.PI * 2,
      token,
    };
  });
}

export default function StarfieldBackground({
  intensity = 'normal',
  reducedMotion = false,
  theme,
  accent,
}) {
  const canvasRef = useRef(null);
  const refreshPaletteRef = useRef(null);

  useEffect(() => {
    if (intensity === 'off') return undefined;
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!context) return undefined;

    const pointerFine = window.matchMedia('(hover: hover) and (pointer: fine)');
    const animateBackground = () => !reducedMotion && pointerFine.matches;
    let width = 0;
    let height = 0;
    let stars = [];
    let palette = readPalette();
    let frame = 0;
    let lastTime = 0;
    let offsetX = 0;
    let offsetY = 0;
    let targetX = 0;
    let targetY = 0;

    const draw = (time, still = false) => {
      context.clearRect(0, 0, width, height);
      offsetX = still ? 0 : offsetX + (targetX - offsetX) * 0.025;
      offsetY = still ? 0 : offsetY + (targetY - offsetY) * 0.025;

      const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0;
      lastTime = time;

      for (const star of stars) {
        if (!still) {
          star.y -= elapsed * (1.1 + star.size * 0.7);
          if (star.y < -4) star.y = height + 4;
        }

        const twinkle = still ? 1 : 0.82 + Math.sin(time * 0.0007 * star.twinkle + star.phase) * 0.18;
        context.globalAlpha = star.alpha * twinkle;
        context.fillStyle = palette[star.token];
        context.fillRect(Math.round(star.x + offsetX), Math.round(star.y + offsetY), star.size, star.size);
      }

      context.globalAlpha = 1;
      if (!still && animateBackground()) frame = window.requestAnimationFrame(draw);
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      stars = createStars(width, height, intensity);
      if (!animateBackground()) draw(0, true);
    };

    const onPointerMove = (event) => {
      if (!animateBackground()) return;
      targetX = ((width / 2 - event.clientX) / (width / 2 || 1)) * 2.5;
      targetY = ((height / 2 - event.clientY) / (height / 2 || 1)) * 2.5;
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
    };

    const onPointerTypeChange = () => {
      window.cancelAnimationFrame(frame);
      lastTime = 0;
      if (animateBackground()) frame = window.requestAnimationFrame(draw);
      else draw(0, true);
    };

    refreshPaletteRef.current = () => {
      palette = readPalette();
      if (!animateBackground()) draw(0, true);
    };

    resize();
    if (animateBackground()) frame = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize, { passive: true });

    if (!reducedMotion) {
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('pointerleave', onPointerLeave, { passive: true });
      pointerFine.addEventListener?.('change', onPointerTypeChange);
    }

    return () => {
      refreshPaletteRef.current = null;
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
      pointerFine.removeEventListener?.('change', onPointerTypeChange);
    };
  }, [intensity, reducedMotion]);

  useEffect(() => {
    // The root theme was applied during layout, so recolor the same star positions.
    refreshPaletteRef.current?.();
  }, [theme, accent]);

  if (intensity === 'off') return null;
  return <canvas ref={canvasRef} aria-hidden="true" className="starfield-background" />;
}
