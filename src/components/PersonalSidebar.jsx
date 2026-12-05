import { useState } from 'react';
import { ChevronRight, SlidersHorizontal } from 'lucide-react';
import readingConfig from '../reading.config.json';
import DeskCompanion from './DeskCompanion.jsx';
import FortuneWidget from './FortuneWidget.jsx';
import NightSkyWidget from './NightSkyWidget.jsx';
import ReadingWidget from './ReadingWidget.jsx';
import SocialLinks from './SocialLinks.jsx';

export default function PersonalSidebar({
  followEnabled,
  onToggleFollow,
  catStatus,
  catHungry,
  catAppearance,
  onFeedCat,
  onOpenSettings,
  cookieSound,
  onCookieSoundChange,
  onLuckyHex,
  reducedMotion,
}) {
  const [selectedTopicIds, setSelectedTopicIds] = useState(() => {
    try {
      const saved = JSON.parse(window.localStorage.getItem('reading-topic-selection'));
      if (Array.isArray(saved)) {
        const valid = saved.filter((id) => readingConfig.topics.some((topic) => topic.id === id));
        return valid.slice(0, readingConfig.maxSelectedTopics);
      }
    } catch {
      /* Use configured defaults when storage is unavailable or invalid. */
    }
    return readingConfig.defaultSelectedTopicIds;
  });

  const [topic, setTopic] = useState(readingConfig.defaultSelectedTopicIds[0]);

  const toggleTopic = (id) => {
    const next = selectedTopicIds.includes(id)
      ? selectedTopicIds.filter((topicId) => topicId !== id)
      : selectedTopicIds.length < readingConfig.maxSelectedTopics
      ? [...selectedTopicIds, id]
      : selectedTopicIds;
    setSelectedTopicIds(next);
    try {
      window.localStorage.setItem('reading-topic-selection', JSON.stringify(next));
    } catch {
      /* Preference remains available for this visit. */
    }
    if (!next.includes(topic)) setTopic(next[0] ?? '');
  };

  return (
    <aside className="grid content-start gap-5 sm:grid-cols-2 lg:grid-cols-1 lg:gap-6 pt-1">
      <button
        type="button"
        aria-haspopup="dialog"
        data-workstation-settings-trigger
        onClick={onOpenSettings}
        className="group hidden min-h-[46px] w-full items-center gap-2.5 border border-line bg-surface px-2.5 text-left font-mono text-[11px] text-ink shadow-panel transition-colors hover:border-lime/60 hover:bg-surface-well focus-visible:outline focus-visible:outline-2 focus-visible:outline-yellow lg:flex"
      >
        <span className="grid h-7 w-7 shrink-0 place-items-center border border-line-subtle bg-surface-well text-lime group-hover:border-lime/40">
          <SlidersHorizontal size={14} aria-hidden="true" />
        </span>
        <span className="flex-1">Workstation settings</span>
        <ChevronRight size={14} className="shrink-0 text-muted group-hover:text-lime" aria-hidden="true" />
      </button>

      {/* Direct Navigation & External Profiles */}
      <SocialLinks />

      {/* Quiet, purposeful RSS Reading Feed */}
      <ReadingWidget
        topic={topic}
        selectedTopicIds={selectedTopicIds}
        onTopicChange={setTopic}
        onToggleTopic={toggleTopic}
      />

      {/* Fortune Cookie Workstation Oracle */}
      <FortuneWidget
        soundEnabled={cookieSound}
        onToggleSound={onCookieSoundChange}
        onLuckyHex={onLuckyHex}
        reducedMotion={reducedMotion}
      />

      {/* Desk Companion (Positioned safely below hero particle portrait) */}
      <DeskCompanion
        followEnabled={followEnabled}
        onToggleFollow={onToggleFollow}
        catStatus={catStatus}
        hungry={catHungry}
        appearance={catAppearance}
        onFeed={onFeedCat}
      />

      {/* Ambient Mindful Pause */}
      <NightSkyWidget />

      {/* Open Source Engineering Badge */}
      <div className="flex items-center gap-[10px] border border-dashed border-line bg-surface-card px-3 py-[11px] font-mono text-[10px] tracking-wide text-lime">
        <span className="text-lg">◎</span>
        <span>
          BUILT IN THE OPEN
          <small className="mt-[3px] block text-[9.5px] tracking-wider text-muted">
            CURIOUS BY DEFAULT
          </small>
        </span>
      </div>
    </aside>
  );
}
