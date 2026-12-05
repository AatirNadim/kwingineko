import { DEFAULT_CAT_APPEARANCE, getCatCoat, getCatSize } from '../catAppearance.js';

export default function DeskCatSprite({ appearance = DEFAULT_CAT_APPEARANCE, blinking = false, animateTail = false }) {
  const coat = getCatCoat(appearance.coat);
  const { desk: size } = getCatSize(appearance.size);
  const { fur, outline, marking, face } = coat;
  const tuxedo = appearance.pattern === 'tuxedo';
  const tabby = appearance.pattern === 'tabby';
  const patches = appearance.pattern === 'patches';

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      className="select-none"
    >
      {/* Soft ground contact */}
      <ellipse cx="24" cy="44" rx="14" ry="2.5" fill="#141512" opacity="0.6" />

      {/* Tail with ambient idle swish */}
      <path
        d="M32 38 C38 38 41 33 40 27 C39 25 36 26 37 28 C38 31 36 34 31 35"
        fill="none"
        stroke={coat.id === 'charcoal' ? '#3c3e34' : outline}
        strokeWidth="3"
        strokeLinecap="round"
        className={animateTail ? 'animate-tail-swish' : undefined}
      />

      {/* Body */}
      <path
        d="M17 26 C15 31 14 39 16 42 C18 43 30 43 32 42 C34 39 33 31 31 26 Z"
        fill={fur}
        stroke={outline}
        strokeWidth="1.2"
      />

      {/* Chest bib */}
      {tuxedo && (
        <path
          d="M20 28 C22 28 26 28 28 28 C29 33 27 38 24 39 C21 38 19 33 20 28 Z"
          fill="#f8f8f2"
          opacity="0.9"
        />
      )}
      {tabby && (
        <path
          d="M16.7 31 Q19 32.2 21 32.2 M16 35 Q18.6 36.3 20.6 36.3 M31.3 31 Q29 32.2 27 32.2 M32 35 Q29.4 36.3 27.4 36.3"
          fill="none"
          stroke={marking}
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      )}
      {patches && (
        <path
          d="M16.6 32.3 C19 30.7 21.8 31.6 22.9 34 C24.4 37.2 20.4 37.9 20.1 40.5 L16.5 40.5 C15.8 38.7 16 35.2 16.6 32.3 Z"
          fill={marking}
        />
      )}

      {/* Front Paws */}
      <ellipse cx="20" cy="42" rx="3.2" ry="2" fill={tuxedo ? '#f8f8f2' : fur} stroke={outline} strokeWidth="0.8" />
      <ellipse cx="28" cy="42" rx="3.2" ry="2" fill={tuxedo ? '#f8f8f2' : fur} stroke={outline} strokeWidth="0.8" />

      {/* Collar with Bell */}
      <path d="M18 27 Q24 30 30 27" fill="none" stroke="#f92672" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="24" cy="29" r="1.8" fill="#e6db74" stroke={fur} strokeWidth="0.6" />

      {/* Head */}
      <path
        d="M14 17 C13 24 16 27 24 27 C32 27 35 24 34 17 C34 11 31 11 24 11 C17 11 14 11 14 17 Z"
        fill={fur}
        stroke={outline}
        strokeWidth="1.2"
      />

      {/* Left Ear */}
      <path d="M15 14 L12 5 L20 11 Z" fill={fur} stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M15 13 L13.5 7 L18.5 11 Z" fill="#f92672" opacity="0.85" />

      {/* Right Ear */}
      <path d="M33 14 L36 5 L28 11 Z" fill={fur} stroke={outline} strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M33 13 L34.5 7 L29.5 11 Z" fill="#f92672" opacity="0.85" />

      {tabby && (
        <path d="M19.8 12 L22 15 L21.5 11.7 Z M23 11.7 L24 15.8 L25 11.7 Z M26.5 11.7 L26 15 L28.2 12 Z" fill={marking} />
      )}
      {patches && (
        <path
          d="M26.3 11.8 C30.4 11.9 33.3 12.7 33.4 17.4 C33.6 21.2 32.6 23.3 30.7 23.4 C28.5 23.5 27.8 21.8 28.2 19.5 C28.7 16.8 25 15.5 26.3 11.8 Z"
          fill={marking}
        />
      )}

      {/* Whiskers */}
      <g stroke="#b4b19e" strokeWidth="0.8" opacity="0.75" strokeLinecap="round">
        <line x1="11" y1="20" x2="6" y2="19" />
        <line x1="11" y1="22" x2="6" y2="23" />
        <line x1="37" y1="20" x2="42" y2="19" />
        <line x1="37" y1="22" x2="42" y2="23" />
      </g>

      {/* Eyes */}
      {blinking ? (
        <g stroke={face} strokeWidth="1.6" strokeLinecap="round" fill="none">
          <path d="M17 19 Q19.5 16.5 22 19" />
          <path d="M26 19 Q28.5 16.5 31 19" />
        </g>
      ) : (
        <g>
          {/* Irises */}
          <ellipse cx="19.5" cy="18" rx="2.8" ry="3.2" fill="#a6e22e" />
          <ellipse cx="28.5" cy="18" rx="2.8" ry="3.2" fill="#a6e22e" />
          {/* Pupils */}
          <ellipse cx="19.5" cy="18" rx="1.3" ry="2.6" fill="#141512" />
          <ellipse cx="28.5" cy="18" rx="1.3" ry="2.6" fill="#141512" />
          {/* Catchlight */}
          <circle cx="18.8" cy="16.8" r="0.9" fill="#f8f8f2" />
          <circle cx="27.8" cy="16.8" r="0.9" fill="#f8f8f2" />
        </g>
      )}

      {/* Nose */}
      <polygon points="23,21 25,21 24,22.2" fill="#f92672" />

      {/* Mouth */}
      <path
        d="M22 22.8 Q23 24 24 23 Q25 24 26 22.8"
        fill="none"
        stroke={face}
        strokeWidth="0.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
