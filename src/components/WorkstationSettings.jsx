import { useLayoutEffect, useRef, useState } from 'react';
import { Cat, Check, Monitor, Palette, RotateCcw, Sparkles, X } from 'lucide-react';
import { CAT_COATS, CAT_PATTERNS, CAT_SIZES } from '../catAppearance.js';
import { WORKSTATION_THEMES, normalizeAccent, resolveThemeAccent } from '../workstationThemes.js';
import DeskCatSprite from './DeskCatSprite.jsx';
import './WorkstationSettings.css';

const TABS = [
  { id: 'colors', label: 'Colors', icon: Palette },
  { id: 'display', label: 'Display', icon: Monitor },
  { id: 'desk', label: 'Desk', icon: Cat },
];

const STARFIELD_OPTIONS = [
  ['off', 'Off'],
  ['low', 'Low'],
  ['normal', 'Normal'],
  ['high', 'High'],
];

const MOTION_OPTIONS = [
  ['system', 'Follow system'],
  ['reduced', 'Reduce motion'],
];

const COAT_OPTIONS = CAT_COATS.map(({ id, label, fur }) => [id, label, fur]);
const PATTERN_OPTIONS = CAT_PATTERNS.map(({ id, label }) => [id, label]);
const SIZE_OPTIONS = CAT_SIZES.map(({ id, label }) => [id, label]);

function ChoiceGroup({ label, description, name, options, value, onChange }) {
  return (
    <fieldset className="settings-group min-w-0">
      <legend className="settings-group-label">{label}</legend>
      {description && <p className="settings-description">{description}</p>}
      <div className="settings-choices" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
        {options.map(([id, text, swatch]) => (
          <label className="settings-choice" key={id}>
            <input className="sr-only" type="radio" name={name} checked={value === id} onChange={() => onChange(id)} />
            {swatch ? (
              <span className="settings-coat-label">
                <span className="settings-coat-swatch" style={{ backgroundColor: swatch }} aria-hidden="true" />
                {text}
              </span>
            ) : <span>{text}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SettingSwitch({ id, label, description, checked, onChange }) {
  return (
    <label className="settings-switch-row" htmlFor={id}>
      <span className="min-w-0">
        <span id={`${id}-label`} className="settings-group-label block">{label}</span>
        <span id={`${id}-description`} className="settings-description block">{description}</span>
      </span>
      <input
        type="checkbox"
        role="switch"
        className="sr-only"
        id={id}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-description`}
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="settings-switch" aria-hidden="true">{checked ? 'ON' : 'OFF'}</span>
    </label>
  );
}

function DeskPanel({ settings, onChange }) {
  const { catAppearance } = settings;
  const changeAppearance = (field, value) => {
    onChange({ catAppearance: { ...catAppearance, [field]: value } });
  };

  return (
    <div className="settings-content-stack">
      <section className="settings-cat-appearance" aria-labelledby="settings-cat-appearance-title">
        <div className="settings-cat-preview">
          <div>
            <h3 id="settings-cat-appearance-title" className="settings-group-label">Cat appearance</h3>
            <p className="settings-description">Applies to the sidebar cat and the cat that follows you.</p>
          </div>
          <div className="settings-cat-preview-sprite" aria-hidden="true">
            <DeskCatSprite appearance={catAppearance} />
          </div>
        </div>
        <ChoiceGroup label="Coat color" name="workstation-cat-coat" options={COAT_OPTIONS} value={catAppearance.coat} onChange={(coat) => changeAppearance('coat', coat)} />
        <ChoiceGroup label="Pattern" name="workstation-cat-pattern" options={PATTERN_OPTIONS} value={catAppearance.pattern} onChange={(pattern) => changeAppearance('pattern', pattern)} />
        <ChoiceGroup label="Size" name="workstation-cat-size" options={SIZE_OPTIONS} value={catAppearance.size} onChange={(size) => changeAppearance('size', size)} />
      </section>
      <section className="settings-desk-behavior" aria-labelledby="settings-desk-behavior-title">
        <h3 id="settings-desk-behavior-title" className="settings-group-label">Behavior and sound</h3>
        <SettingSwitch id="workstation-cat-follow" label="Cat follows you" description="Let the desk cat follow your pointer or touch." checked={settings.followCursor} onChange={(followCursor) => onChange({ followCursor })} />
        <SettingSwitch id="workstation-cat-sound" label="Cat sounds" description="Play a sound when the cat gets hungry." checked={settings.catSound} onChange={(catSound) => onChange({ catSound })} />
        <SettingSwitch id="workstation-cookie-sound" label="Fortune cookie sound" description="Play a snap when the cookie cracks." checked={settings.cookieSound} onChange={(cookieSound) => onChange({ cookieSound })} />
      </section>
    </div>
  );
}

function ColorsPanel({ settings, onChange, luckyHex, hexDraft, setHexDraft }) {
  const [editing, setEditing] = useState(false);
  const paletteAccent = resolveThemeAccent(settings.theme);
  const appliedAccent = resolveThemeAccent(settings.theme, settings.accent);
  const selectedAccent = settings.accent ?? paletteAccent;
  const typedAccent = hexDraft === null ? null : normalizeAccent(hexDraft);
  const invalid = !editing && hexDraft !== null && !typedAccent;
  const canResetAccent = Boolean(settings.accent) || hexDraft !== null;

  const applyAccent = (accent) => {
    setHexDraft(null);
    onChange({ accent });
  };

  const updateHex = (event) => {
    const next = event.target.value;
    setHexDraft(next);
    const normalized = normalizeAccent(next);
    if (normalized) onChange({ accent: normalized });
  };

  return (
    <div className="settings-content-stack">
      <fieldset className="settings-group min-w-0">
        <legend className="settings-group-label">Palette</legend>
        <div className="settings-presets">
          {WORKSTATION_THEMES.map(({ id, label, swatches }) => (
            <label key={id} className="settings-preset">
              <input className="sr-only" type="radio" name="workstation-palette" checked={settings.theme === id} onChange={() => onChange({ theme: id })} />
              <span className="settings-swatch-strip" aria-hidden="true">
                {swatches.map((swatch, index) => <span key={index} style={{ backgroundColor: swatch }} />)}
              </span>
              <span className="settings-preset-caption">
                <span>{label}</span>
                {settings.theme === id && <Check size={14} aria-hidden="true" className="shrink-0 text-lime" />}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="settings-group min-w-0">
        <legend className="settings-group-label">Accent color</legend>
        <div className="settings-accent-controls">
          <input
            className="settings-color-picker"
            type="color"
            aria-label="Pick an accent color"
            value={selectedAccent}
            onChange={(event) => applyAccent(normalizeAccent(event.target.value))}
          />
          <input
            className="settings-hex"
            type="text"
            aria-label="Accent hex code"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? 'workstation-hex-error' : undefined}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={7}
            value={hexDraft ?? selectedAccent}
            onChange={updateHex}
            onFocus={() => setEditing(true)}
            onBlur={() => {
              setEditing(false);
              if (typedAccent) setHexDraft(null);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
          <button
            type="button"
            className="settings-button settings-palette-accent"
            aria-disabled={!canResetAccent || undefined}
            onClick={() => { if (canResetAccent) applyAccent(null); }}
          >
            Use palette accent
          </button>
        </div>
        {invalid ? (
          <p id="workstation-hex-error" className="settings-description" role="status">Enter a six-digit hex color, such as #A6E22E.</p>
        ) : settings.accent && appliedAccent !== settings.accent ? (
          <p className="settings-description">Shown as {appliedAccent} for contrast.</p>
        ) : null}

        {luckyHex ? (
          <button type="button" className="settings-button settings-lucky" aria-pressed={settings.accent === luckyHex} onClick={() => applyAccent(luckyHex)}>
            <Sparkles size={15} className="shrink-0 text-yellow" aria-hidden="true" />
            <span>Use lucky color</span>
            <span className="settings-lucky-hex">
              <span style={{ backgroundColor: luckyHex }} aria-hidden="true" />{luckyHex}
            </span>
          </button>
        ) : (
          <p className="settings-lucky-hint settings-description">
            <Sparkles size={15} className="shrink-0 text-yellow" aria-hidden="true" />
            Crack a fortune cookie to get a lucky color.
          </p>
        )}
      </fieldset>
    </div>
  );
}

function isOutsideDialog(event) {
  if (event.target !== event.currentTarget) return false;
  const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

function SettingsDialog({ onClose, settings, onChange, onReset, luckyHex, returnFocusRef, storageAvailable = true }) {
  const dialogRef = useRef(null);
  const tabRefs = useRef([]);
  const contentRef = useRef(null);
  const startedOnBackdrop = useRef(false);
  const [activeTab, setActiveTab] = useState(0);
  const [hexDraft, setHexDraft] = useState(null);
  const [status, setStatus] = useState('');

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const returnTo = returnFocusRef?.current;
    const { overflow } = document.body.style;
    dialog.showModal();
    document.body.style.overflow = 'hidden';

    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      returnTo?.focus({ preventScroll: true });
    };
  }, [returnFocusRef]);

  const selectTab = (index) => {
    if (index === activeTab) return;
    setActiveTab(index);
    contentRef.current.scrollTop = 0;
  };

  const handleTabKeys = (event) => {
    let next = activeTab;
    if (event.key === 'ArrowRight') next = (activeTab + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') next = (activeTab + TABS.length - 1) % TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = TABS.length - 1;
    else return;
    event.preventDefault();
    selectTab(next);
    tabRefs.current[next].focus();
  };

  const changeSettings = (patch) => {
    setStatus('');
    onChange(patch);
  };

  return (
    <dialog
      ref={dialogRef}
      id="workstation-settings"
      className="workstation-settings"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workstation-settings-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onPointerDown={(event) => { startedOnBackdrop.current = isOutsideDialog(event); }}
      onClick={(event) => {
        if (startedOnBackdrop.current && isOutsideDialog(event)) onClose();
      }}
    >
      <div className="settings-window">
        <header className="settings-titlebar">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="settings-title-icon" aria-hidden="true"><Monitor size={17} /></span>
            <h2 id="workstation-settings-title">Workstation settings</h2>
          </div>
          <button type="button" className="settings-close" aria-label="Close workstation settings" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="settings-tabs" role="tablist" aria-label="Settings categories" onKeyDown={handleTabKeys}>
          {TABS.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id}
              ref={(tab) => { tabRefs.current[index] = tab; }}
              id={`workstation-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === index}
              aria-controls={`workstation-panel-${id}`}
              tabIndex={activeTab === index ? 0 : -1}
              onClick={() => selectTab(index)}
            >
              <Icon size={15} aria-hidden="true" />{label}
            </button>
          ))}
        </div>

        <div ref={contentRef} className="settings-scroll">
          <div id="workstation-panel-colors" role="tabpanel" aria-labelledby="workstation-tab-colors" hidden={activeTab !== 0}>
            <ColorsPanel settings={settings} onChange={changeSettings} luckyHex={luckyHex} hexDraft={hexDraft} setHexDraft={setHexDraft} />
          </div>
          <div id="workstation-panel-display" role="tabpanel" aria-labelledby="workstation-tab-display" hidden={activeTab !== 1}>
            <div className="settings-content-stack">
              <SettingSwitch id="workstation-crt" label="CRT scanlines" description="Add scanlines and a soft vignette." checked={settings.crt} onChange={(crt) => changeSettings({ crt })} />
              <ChoiceGroup label="Starfield" description="Choose how many stars appear in the background." name="workstation-starfield" options={STARFIELD_OPTIONS} value={settings.starfield} onChange={(starfield) => changeSettings({ starfield })} />
              <ChoiceGroup label="Motion" description="Limit animations and keep the stars still." name="workstation-motion" options={MOTION_OPTIONS} value={settings.motion} onChange={(motion) => changeSettings({ motion })} />
            </div>
          </div>
          <div id="workstation-panel-desk" role="tabpanel" aria-labelledby="workstation-tab-desk" hidden={activeTab !== 2}>
            <DeskPanel settings={settings} onChange={changeSettings} />
          </div>
        </div>

        <footer className="settings-footer">
          <span className="settings-save-note">
            <span className="settings-save-light" aria-hidden="true" />
            <span role="status">{status || (storageAvailable ? 'Saved in this browser' : 'For this visit')}</span>
          </span>
          <button type="button" className="settings-button" onClick={() => {
            setHexDraft(null);
            setStatus('Defaults restored');
            onReset();
          }}>
            <RotateCcw size={13} aria-hidden="true" /> Reset defaults
          </button>
        </footer>
      </div>
    </dialog>
  );
}

export default function WorkstationSettings({ isOpen, ...props }) {
  return isOpen ? <SettingsDialog {...props} /> : null;
}
