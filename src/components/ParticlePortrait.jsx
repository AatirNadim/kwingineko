import { useEffect, useRef, useState, useCallback } from 'react';

/**
 * ParticlePortrait
 *
 * Implements a cursor-reactive and touch-interactive particle dispersion matrix for Aatir Nadim's portrait.
 * Samples /assets/aatir-portrait.png onto a calibrated raster grid of rectangular
 * phosphor-like cells. Hovering or touch dragging pushes particles radially outward
 * with organic scatter, revealing the underlying photographic portrait underneath.
 *
 * Mobile-optimized:
 * - touch-pan-y enabled so touch interactions do not block vertical page scroll.
 * - Dynamic column calibration maintains silky 60fps across low-power mobile viewports.
 * - Touch coordinates tracked relative to canvas bounding box with impulse waves on touch start.
 */
export default function ParticlePortrait({ className = '', reducedMotion = false }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const imageRef = useRef(null);

  const [isLoaded, setIsLoaded] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false, isTouch: false });
  const [particleCount, setParticleCount] = useState(0);
  const cursorActive = coords.active && !reducedMotion;

  // Animation and physics state stored in refs to avoid React re-render overhead
  const stateRef = useRef({
    particles: [],
    pointer: { x: -9999, y: -9999, active: false, radius: 62, power: 2.2 },
    shockwaves: [],
    width: 220,
    height: 275,
    dpr: 1,
    rafId: null,
    isSleeping: false,
    ringColor: 'rgba(166, 226, 46, 0.2)',
    crosshairColor: 'rgba(249, 38, 114, 0.25)',
  });

  const drawStill = useCallback(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    const { particles, width, height, dpr } = stateRef.current;
    context.save();
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    for (const particle of particles) {
      context.fillStyle = particle.color;
      context.fillRect(
        Math.round(particle.originX - particle.w * 0.5),
        Math.round(particle.originY - particle.h * 0.5),
        particle.w,
        particle.h,
      );
    }
    context.restore();
  }, []);

  // Build the particle grid from the cropped image data
  const initParticles = useCallback((img, canvasWidth, canvasHeight) => {
    // A failed image also reports complete=true, but cannot be sampled by canvas.
    if (!img.complete || !img.naturalWidth || !img.naturalHeight) return;

    // 4:5 aspect ratio crop matching object-position: center 22%
    // Native dimensions: 953 x 1651
    const nativeW = img.naturalWidth || 953;
    const nativeH = img.naturalHeight || 1651;
    const cropW = nativeW;
    const cropH = nativeW * 1.25; // 4:5 ratio
    const cropX = 0;
    const cropY = Math.round(0.22 * (nativeH - cropH)); // ~101px

    // Off-screen canvas for sampling pixel colors
    const offscreen = document.createElement('canvas');
    offscreen.width = canvasWidth;
    offscreen.height = canvasHeight;
    const offCtx = offscreen.getContext('2d', { willReadFrequently: true });
    if (!offCtx) return;

    offCtx.drawImage(
      img,
      cropX, cropY, cropW, cropH,
      0, 0, canvasWidth, canvasHeight
    );

    const imgData = offCtx.getImageData(0, 0, canvasWidth, canvasHeight);
    const data = imgData.data;

    // Grid resolution: calibrate columns smoothly based on canvas width:
    // target ~38-42 cols on mobile (<240px) up to ~56-60 cols on desktop
    const cols = canvasWidth < 300
      ? Math.max(88, Math.min(112, Math.round(canvasWidth / 2.7)))
      : Math.max(120, Math.min(176, Math.round(canvasWidth / 2.3)));
    const rows = Math.round(cols * 1.25);
    const stepX = canvasWidth / cols;
    const stepY = canvasHeight / rows;

    // Rectangular particle dash size (slightly wider than tall, matching terminal raster)
    const pWidth = Math.max(1, stepX * 0.78);
    const pHeight = Math.max(1, stepY * 0.62);

    const newParticles = [];

    for (let r = 0; r < rows; r++) {
      const py = Math.floor((r + 0.5) * stepY);
      for (let c = 0; c < cols; c++) {
        const px = Math.floor((c + 0.5) * stepX);
        const idx = (py * canvasWidth + px) * 4;

        const red = data[idx];
        const green = data[idx + 1];
        const blue = data[idx + 2];
        const alpha = data[idx + 3] / 255;

        // Skip completely transparent or near pitch-black border pixels to reduce draw calls
        const luminance = (0.299 * red + 0.587 * green + 0.114 * blue) / 255;
        if (alpha < 0.1) continue;

        // Warm Monokai tone calibration: slightly boost warm ochre/amber for retro digital look
        const rWarm = Math.min(255, Math.round(red * 1.05 + 8));
        const gWarm = Math.min(255, Math.round(green * 0.98 + 4));
        const bWarm = Math.min(255, Math.round(blue * 0.92));

        const baseAlpha = luminance < 0.15 ? 0.35 : 0.92;

        newParticles.push({
          originX: px,
          originY: py,
          x: px,
          y: py,
          vx: 0,
          vy: 0,
          w: pWidth,
          h: pHeight,
          color: `rgba(${rWarm}, ${gWarm}, ${bWarm}, ${baseAlpha})`,
          luminance,
          // Jitter weight for organic scattering
          jitterWeight: 0.7 + Math.random() * 0.6,
        });
      }
    }

    stateRef.current.particles = newParticles;
    setParticleCount(newParticles.length);
    if (reducedMotion) drawStill();
  }, [drawStill, reducedMotion]);

  // Main animation loop
  useEffect(() => {
    if (reducedMotion) {
      stateRef.current.pointer.active = false;
      stateRef.current.shockwaves.length = 0;
      setCoords({ x: 0, y: 0, active: false, isTouch: false });
      drawStill();
      return;
    }

    let active = true;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      if (!active) return;

      const state = stateRef.current;
      const { particles, pointer, shockwaves, width, height, dpr } = state;

      // Update shockwaves
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i];
        sw.radius += sw.speed;
        sw.intensity *= 0.965;
        if (sw.radius > sw.maxRadius || sw.intensity < 0.05) {
          shockwaves.splice(i, 1);
        }
      }

      let totalMovement = 0;
      const spring = 0.035;
      const friction = 0.78;
      const repelRadius = pointer.radius;
      const repelRadiusSq = repelRadius * repelRadius;

      // Physics update
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        // 1. Cursor / Touch repulsion
        if (pointer.active) {
          const dx = p.x - pointer.x;
          const dy = p.y - pointer.y;
          const distSq = dx * dx + dy * dy;

          if (distSq < repelRadiusSq && distSq > 0.001) {
            const dist = Math.sqrt(distSq);
            const normDist = 1 - dist / repelRadius;
            const force = Math.pow(normDist, 1.4) * pointer.power * 0.45 * p.jitterWeight;
            const angle = Math.atan2(dy, dx);

            // Radial repulsion
            p.vx += Math.cos(angle) * force;
            p.vy += Math.sin(angle) * force;

            // Organic tangent swirl + dispersion scatter
            const swirl = (Math.random() - 0.5) * force * 0.18;
            p.vx += -Math.sin(angle) * swirl;
            p.vy += Math.cos(angle) * swirl;
          }
        }

        // 2. Shockwave impulses
        for (let s = 0; s < shockwaves.length; s++) {
          const sw = shockwaves[s];
          const sdx = p.x - sw.x;
          const sdy = p.y - sw.y;
          const sdist = Math.sqrt(sdx * sdx + sdy * sdy);
          const diff = Math.abs(sdist - sw.radius);
          if (diff < 16 && sdist > 0.1) {
            const waveForce = (1 - diff / 16) * sw.intensity;
            p.vx += (sdx / sdist) * waveForce;
            p.vy += (sdy / sdist) * waveForce;
          }
        }

        // 3. Restitution spring to home coordinate
        const ax = (p.originX - p.x) * spring;
        const ay = (p.originY - p.y) * spring;

        p.vx = (p.vx + ax) * friction;
        p.vy = (p.vy + ay) * friction;

        p.x += p.vx;
        p.y += p.vy;

        totalMovement += Math.abs(p.vx) + Math.abs(p.vy);
      }

      // Check if particles have settled and pointer is idle
      if (!pointer.active && shockwaves.length === 0 && totalMovement < 0.15) {
        state.isSleeping = true;
        // Snap to resting positions
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          p.x = p.originX;
          p.y = p.originY;
          p.vx = 0;
          p.vy = 0;
        }
      } else {
        state.isSleeping = false;
      }

      // Render frame
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        ctx.fillStyle = p.color;
        // Crisp rectangular dash centered at (x, y)
        ctx.fillRect(
          Math.round(p.x - p.w * 0.5),
          Math.round(p.y - p.h * 0.5),
          p.w,
          p.h
        );
      }

      // Draw subtle retro aperture target ring at cursor if active
      if (pointer.active) {
        ctx.save();
        ctx.strokeStyle = state.ringColor;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 4]);
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, pointer.radius * 0.95, 0, Math.PI * 2);
        ctx.stroke();

        // Crosshair ticks
        const tick = 5;
        ctx.strokeStyle = state.crosshairColor;
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(pointer.x - tick, pointer.y);
        ctx.lineTo(pointer.x + tick, pointer.y);
        ctx.moveTo(pointer.x, pointer.y - tick);
        ctx.lineTo(pointer.x, pointer.y + tick);
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // Schedule next frame
      state.rafId = requestAnimationFrame(render);
    };

    stateRef.current.rafId = requestAnimationFrame(render);

    return () => {
      active = false;
      if (stateRef.current.rafId) {
        cancelAnimationFrame(stateRef.current.rafId);
      }
    };
  }, [drawStill, reducedMotion]);

  // Resize and initialize canvas when container dimensions or image changes
  const updateDimensions = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const rect = container.getBoundingClientRect();
    if (!rect.width) return;
    const width = Math.round(rect.width);
    // Keep strict 4:5 aspect ratio
    const height = Math.round(width * 1.25);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    stateRef.current.width = width;
    stateRef.current.height = height;
    stateRef.current.dpr = dpr;

    if (imageRef.current?.complete && imageRef.current.naturalWidth > 0) {
      initParticles(imageRef.current, width, height);
    }
  }, [initParticles]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    updateDimensions();

    const resizeObserver = new ResizeObserver(() => {
      updateDimensions();
    });
    resizeObserver.observe(container);

    window.addEventListener('resize', updateDimensions, { passive: true });
    window.addEventListener('orientationchange', updateDimensions, { passive: true });

    return () => {
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateDimensions);
      window.removeEventListener('orientationchange', updateDimensions);
    };
  }, [updateDimensions]);

  const activatePointer = (x, y, isTouch) => {
    const state = stateRef.current;
    if (!state.pointer.active) {
      const styles = getComputedStyle(document.documentElement);
      const lime = styles.getPropertyValue('--lime').trim() || '166 226 46';
      const pink = styles.getPropertyValue('--pink').trim() || '249 38 114';
      state.ringColor = `rgb(${lime} / 0.2)`;
      state.crosshairColor = `rgb(${pink} / 0.25)`;
    }
    state.pointer.x = x;
    state.pointer.y = y;
    state.pointer.active = true;
    state.isSleeping = false;
    setCoords({ x: Math.round(x), y: Math.round(y), active: true, isTouch });
  };

  // Pointer event handlers (Mouse / Stylus)
  const handlePointerMove = (e) => {
    if (e.pointerType === 'touch') return; // Handled by touch events
    const rect = canvasRef.current.getBoundingClientRect();
    activatePointer(e.clientX - rect.left, e.clientY - rect.top, false);
  };

  const handlePointerLeave = () => {
    stateRef.current.pointer.active = false;
    stateRef.current.pointer.x = -9999;
    stateRef.current.pointer.y = -9999;
    setCoords({ x: 0, y: 0, active: false, isTouch: false });
  };

  const handleClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Trigger impulse shockwave
    stateRef.current.shockwaves.push({
      x,
      y,
      radius: 5,
      maxRadius: stateRef.current.width * 0.4,
      speed: 2.4,
      intensity: 0.9,
    });

    stateRef.current.isSleeping = false;
  };

  // Touch event handlers (Touchscreen devices)
  // CRITICAL: We do not call e.preventDefault() so touch-pan-y can scroll down freely
  const handleTouchStart = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    activatePointer(x, y, true);

    // Touch tap shockwave impulse
    stateRef.current.shockwaves.push({
      x,
      y,
      radius: 6,
      maxRadius: stateRef.current.width * 0.4,
      speed: 2.2,
      intensity: 0.9,
    });

  };

  const handleTouchMove = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    const touch = e.touches[0];
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const y = touch.clientY - rect.top;

    activatePointer(x, y, true);
  };

  const handleTouchEnd = () => {
    stateRef.current.pointer.active = false;
    stateRef.current.pointer.x = -9999;
    stateRef.current.pointer.y = -9999;
    setCoords({ x: 0, y: 0, active: false, isTouch: false });
  };

  return (
    <div className={`relative flex flex-col ${className}`}>
      {/* Monokai Terminal Frame */}
      <div className="relative overflow-hidden border border-line bg-surface p-1.5 shadow-panel transition-colors duration-200 hover:border-lime/70 sm:p-2">
        {/* Retro Header Strip */}
        <div className="mb-1.5 flex items-center justify-between border-b border-line-subtle pb-1 px-1 font-mono text-[9.5px] tracking-wider">
          <div className="flex items-center gap-1.5 text-ink-secondary">
            <span
              className={`h-1.5 w-1.5 rounded-full transition-colors ${
                cursorActive ? 'bg-pink' : 'bg-lime'
              }`}
            />
            <span className="font-semibold text-ink">AATIR / 001</span>
          </div>
          <div className="flex items-center gap-2 text-[9px] text-muted">
            <span className="text-lime">{reducedMotion ? 'STATIC MESH' : cursorActive ? (coords.isTouch ? 'TOUCH DISPERSE' : 'INTERACTION') : 'LIVE MESH'}</span>
            <span className="hidden sm:inline text-muted-dim">|</span>
            <span className="hidden sm:inline text-yellow">{particleCount ? `${particleCount} PTS` : 'LOADING'}</span>
          </div>
        </div>

        {/* Interactive Viewport (Canvas + Underlayer Reveal) */}
        {/* touch-pan-y allows unhindered vertical page scrolling on mobile */}
        <div
          ref={containerRef}
          onPointerMove={reducedMotion ? undefined : handlePointerMove}
          onPointerLeave={reducedMotion ? undefined : handlePointerLeave}
          onClick={reducedMotion ? undefined : handleClick}
          onTouchStart={reducedMotion ? undefined : handleTouchStart}
          onTouchMove={reducedMotion ? undefined : handleTouchMove}
          onTouchEnd={reducedMotion ? undefined : handleTouchEnd}
          onTouchCancel={reducedMotion ? undefined : handleTouchEnd}
          className={`relative aspect-[4/5] w-full overflow-hidden bg-surface-well select-none touch-pan-y ${reducedMotion ? '' : 'cursor-crosshair'}`}
        >
          {/* Underlayer: Retro Monokai Calibrated Pixel & Phosphor Mesh */}
          <div
            className={`pointer-events-none absolute inset-0 z-0 overflow-hidden will-change-[opacity] transition-opacity duration-300 ease-out ${
              cursorActive ? 'opacity-85' : 'opacity-30'
            }`}
          >
            {/* Base photographic portrait with warm Monokai color grading */}
            <img
              ref={imageRef}
              src="/assets/aatir-portrait.png"
              alt="Portrait of Aatir Nadim"
              fetchpriority="high"
              decoding="async"
              width="953"
              height="1651"
              onLoad={() => {
                setImageFailed(false);
                setIsLoaded(true);
                updateDimensions();
              }}
              onError={() => setImageFailed(true)}
              className="h-full w-full object-cover object-[center_22%] contrast-125 brightness-90 saturate-[0.85] sepia-[0.2]"
            />

            {/* Fine 3px x 2px raster mesh, matching the denser portrait particle grid */}
            <div
              aria-hidden="true"
              className="absolute inset-0 mix-blend-multiply opacity-50 [image-rendering:pixelated]"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(0deg, rgba(24, 25, 21, 0.22) 0px, rgba(24, 25, 21, 0.22) 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, rgba(24, 25, 21, 0.16) 0px, rgba(24, 25, 21, 0.16) 1px, transparent 1px, transparent 3px)',
                backgroundSize: '3px 3px',
              }}
            />

            {/* Phosphor Shadow Mask & Vignette Shadowing */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 mix-blend-screen"
              style={{
                backgroundImage:
                  'linear-gradient(90deg, rgba(255, 0, 0, 0.05), rgba(0, 255, 0, 0.03), rgba(0, 0, 255, 0.05))',
                backgroundSize: '3px 100%',
                boxShadow: 'inset 0 0 24px rgba(20, 21, 17, 0.85)',
              }}
            />
          </div>

          {/* Particle Matrix Canvas */}
          <canvas
            ref={canvasRef}
            className={`pointer-events-none absolute inset-0 z-10 transition-opacity duration-300 ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Loading indicator */}
          {!isLoaded && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface font-mono text-[9px] tracking-wider text-muted">
              {imageFailed ? 'PORTRAIT UNAVAILABLE' : 'INITIALIZING MESH...'}
            </div>
          )}

          {/* Retro Corner Brackets */}
          <div className="pointer-events-none absolute left-1 top-1 h-2 w-2 border-l border-t border-lime/60" />
          <div className="pointer-events-none absolute right-1 top-1 h-2 w-2 border-r border-t border-lime/60" />
          <div className="pointer-events-none absolute bottom-1 left-1 h-2 w-2 border-b border-l border-lime/60" />
          <div className="pointer-events-none absolute bottom-1 right-1 h-2 w-2 border-b border-r border-lime/60" />
        </div>

        {/* Retro Status Footer */}
        <div className="mt-1.5 flex items-center justify-between px-1 font-mono text-[9px] tracking-wider text-muted">
          <div className="flex items-center gap-2">
            <span className="text-muted-dim">
              {reducedMotion ? 'MOTION: REDUCED' : cursorActive
                ? `${coords.isTouch ? 'TOUCH' : 'CURSOR'}: X:${String(coords.x).padStart(3, '0')} Y:${String(coords.y).padStart(3, '0')}`
                : 'CURSOR: HOVER / TOUCH'}
            </span>
          </div>
          <div className="text-right text-pink font-medium">
            {reducedMotion ? 'REPEL: OFF' : cursorActive ? 'DISPERSION ACTIVE' : 'REPEL: READY'}
          </div>
        </div>
      </div>

      {/* Film Strip Style Sub-label */}
      <div className="mt-1 flex items-center justify-between px-1 font-mono text-[9.5px] tracking-widest text-muted">
        <span>ENGINEER // CORE</span>
        <span>NO. 001</span>
      </div>
    </div>
  );
}
