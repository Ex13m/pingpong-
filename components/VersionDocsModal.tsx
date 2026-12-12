import React, { useState } from 'react';
import { BookOpen, CheckCircle2, Flame, History, ShieldCheck, Sparkles, Tag, Trophy, X } from 'lucide-react';
import { ArcadeGameId, DailyAgentStatus, ForgedGameSpec, VisualTheme } from '../types';
import {
  APP_CODENAME,
  APP_RELEASE_DATE,
  APP_VERSION,
  IGOR_WIN_RULES,
  RELEASE_NOTES,
} from '../version';

interface VersionDocsModalProps {
  open: boolean;
  initialTab?: 'changelog' | 'docs';
  theme: VisualTheme;
  winScore: number;
  selectedGame: ArcadeGameId;
  forgedGames?: ForgedGameSpec[];
  agentStatus?: DailyAgentStatus | null;
  onClose: () => void;
}

const ORDERED_GAMES: ArcadeGameId[] = [
  'squash3d',
  'tron',
  'pinball',
  'orbit',
  'qix',
  'airhockey',
  'laserduel',
  'tetrisduel',
  'mechasumo',
  'cybervolley',
  'glitchrally',
  'magnetsoccer',
  'cybertowers',
  'circuitduel',
  'pong',
  'tanks',
  'bomberman',
  'pacman',
  'asteroids',
  'breakout',
  'invaders',
  'snake',
];

export const VersionDocsModal: React.FC<VersionDocsModalProps> = ({
  open,
  initialTab = 'changelog',
  theme,
  winScore,
  selectedGame,
  forgedGames = [],
  agentStatus = null,
  onClose,
}) => {
  const [tab, setTab] = useState<'changelog' | 'docs'>(initialTab);

  React.useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  if (!open) return null;

  const isAtari = theme === 'atari';
  const panelBg = isAtari
    ? 'bg-[#17120e] border-[#523d28] text-[#f4efe6]'
    : 'bg-slate-950 border-slate-700/80 text-slate-100';
  const cardBg = isAtari
    ? 'bg-[#211912] border-[#423222]'
    : 'bg-slate-900/85 border-slate-800';
  const muted = isAtari ? 'text-[#b5a898]' : 'text-slate-400';

  const tagStyle = (tag: 'major' | 'feature' | 'fix') => {
    if (tag === 'major') return 'bg-amber-500/20 text-amber-300 border-amber-400/40';
    if (tag === 'feature') return 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40';
    return 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40';
  };

  const tagLabel = (tag: 'major' | 'feature' | 'fix') =>
    tag === 'major' ? 'КРУПНЫЙ РЕЛИЗ' : tag === 'feature' ? 'ОБНОВЛЕНИЕ' : 'ИСПРАВЛЕНИЕ';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Версия и документация проекта"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-4xl max-h-[88dvh] rounded-2xl border shadow-2xl flex flex-col overflow-hidden ${panelBg}`}
      >
        {/* Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            isAtari ? 'border-[#3d2e20] bg-[#1d1610]' : 'border-slate-800 bg-slate-900/90'
          }`}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-400/50 bg-amber-500/15 text-amber-300 font-mono-tabular text-xs font-bold">
                <Tag className="w-3.5 h-3.5" />
                v{APP_VERSION}
              </span>
              <h2 className="text-base sm:text-lg font-bold truncate">
                Документация и история версий
              </h2>
            </div>
            <p className={`text-xs mt-1 ${muted}`}>
              {APP_CODENAME} · Сборка от {APP_RELEASE_DATE}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg border border-white/15 hover:bg-white/10 text-slate-300 hover:text-white cursor-pointer shrink-0"
            aria-label="Закрыть окно"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div
          className={`px-5 py-2.5 border-b flex flex-wrap items-center gap-2 shrink-0 ${
            isAtari ? 'border-[#3d2e20] bg-[#140f0c]' : 'border-slate-800/80 bg-slate-950'
          }`}
        >
          <button
            type="button"
            onClick={() => setTab('changelog')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'changelog'
                ? isAtari
                  ? 'bg-amber-500 text-[#14100b]'
                  : 'bg-cyan-500 text-slate-950'
                : 'border border-white/15 hover:bg-white/5 text-slate-300'
            }`}
          >
            <History className="w-4 h-4" />
            История версий ({RELEASE_NOTES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('docs')}
            className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              tab === 'docs'
                ? isAtari
                  ? 'bg-amber-500 text-[#14100b]'
                  : 'bg-cyan-500 text-slate-950'
                : 'border border-white/15 hover:bg-white/5 text-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Правила побед И-И-горя и Документация
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {tab === 'changelog' ? (
            <div className="space-y-4">
              {forgedGames.length > 0 && (
                <article className={`p-4 rounded-xl border space-y-2.5 ${cardBg} ring-1 ring-emerald-400/40`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular font-bold text-sm sm:text-base text-emerald-300">
                        Авто-выпуски ИИ-агента ({forgedGames.length})
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                        АВТО-ТЕСТ OK · FIREBASE
                      </span>
                      {agentStatus?.githubAutoPublishEnabled && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-400/40">
                          GITHUB SYNC ВКЛ
                        </span>
                      )}
                      {agentStatus?.intervalDays && agentStatus?.monthlyLimit && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/15 text-amber-200 border border-amber-400/35">
                          1 ИГРА / {agentStatus.intervalDays} ДН. · {agentStatus.monthlyCreatedCount ?? 0}/{agentStatus.monthlyLimit} В МЕС.
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-mono-tabular ${muted}`}>
                      {forgedGames[0]?.dateKey}
                    </span>
                  </div>
                  <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#e6dfd5]">
                    {forgedGames.slice(0, 12).map((fg) => (
                      <li key={fg.id} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-amber-200">{fg.dateKey} · {fg.titleRu}</strong>{' '}
                          ({fg.inspiredBy}) — {fg.taglineRu}
                          {fg.atariSong ? (
                            <span className="text-emerald-300"> · ♫ {fg.atariSong.titleRu}</span>
                          ) : null}
                        </span>
                      </li>
                    ))}
                  </ul>
                </article>
              )}
              {RELEASE_NOTES.map((rel, idx) => (
                <article
                  key={rel.version}
                  className={`p-4 rounded-xl border space-y-2.5 ${cardBg} ${
                    idx === 0 ? 'ring-1 ring-amber-400/40' : ''
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular font-bold text-sm sm:text-base text-white">
                        v{rel.version}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold border ${tagStyle(rel.tag)}`}
                      >
                        {tagLabel(rel.tag)}
                      </span>
                      {idx === 0 && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/40">
                          ТЕКУЩАЯ
                        </span>
                      )}
                    </div>
                    <span className={`text-xs font-mono-tabular ${muted}`}>{rel.date}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-amber-200">{rel.title}</h3>
                  <ul className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-[#e6dfd5]">
                    {rel.highlights.map((item, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Overview cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className={`p-3.5 rounded-xl border ${cardBg}`}>
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                    <Trophy className="w-4 h-4" />
                    22 игры в зале
                  </div>
                  <p className={`text-xs mt-1.5 leading-relaxed ${muted}`}>
                    14 авторских хитов И-И-горя + 8 классических хитов Atari с поддержкой 1P, И-И-горь, 2P и Онлайн 1 на 1.
                  </p>
                </div>
                <div className={`p-3.5 rounded-xl border ${cardBg}`}>
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
                    <Flame className="w-4 h-4" />
                    Финты И-И-горя (1–4)
                  </div>
                  <p className={`text-xs mt-1.5 leading-relaxed ${muted}`}>
                    Энергия копится автоматически и за удачные действия. Клавиши 1–4 активируют щит, усиление, заморозку и супер-удар.
                  </p>
                </div>
                <div className={`p-3.5 rounded-xl border ${cardBg}`}>
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <ShieldCheck className="w-4 h-4" />
                    Файлы документации
                  </div>
                  <p className={`text-xs mt-1.5 leading-relaxed ${muted}`}>
                    Ведётся в <code className="text-white">CHANGELOG.md</code>,{' '}
                    <code className="text-white">docs/PROJECT_DOCS.md</code> и{' '}
                    <code className="text-white">version.ts</code>.
                  </p>
                </div>
              </div>

              {/* Complete Boss II-Gor Win Conditions Table */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm sm:text-base font-bold flex items-center gap-2 text-rose-300">
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    Точные условия победы над боссом «И-И-горь» (все 22 игры)
                  </h3>
                  <span className={`text-xs font-mono-tabular ${muted}`}>
                    Текущий лимит дуэлей: до {winScore}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {ORDERED_GAMES.map((gId) => {
                    const rule = IGOR_WIN_RULES[gId];
                    const isCurrent = gId === selectedGame;
                    return (
                      <div
                        key={gId}
                        className={`p-3 rounded-xl border transition-colors ${cardBg} ${
                          isCurrent ? 'border-amber-400/75 ring-1 ring-amber-400/40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs sm:text-sm text-white">
                            {rule.title}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              rule.category === 'originals'
                                ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                                : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            }`}
                          >
                            {rule.category === 'originals' ? 'Хит И-И-горя' : 'Классика'}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-emerald-300 mt-1.5">
                          Победа: {rule.winCondition(winScore)}
                        </div>
                        <div className={`text-[11px] mt-1 leading-snug ${muted}`}>
                          {rule.controls}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {forgedGames.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-sm sm:text-base font-bold flex items-center gap-2 text-emerald-300">
                    <Sparkles className="w-4 h-4 text-emerald-400" />
                    Накопленный архив игр ИИ-агента ({forgedGames.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {forgedGames.map((fg) => (
                      <div key={fg.id} className={`p-3 rounded-xl border ${cardBg}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs sm:text-sm text-white">
                            {fg.titleRu}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded border bg-emerald-500/15 text-emerald-300 border-emerald-500/40">
                            {fg.dateKey}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-emerald-300 mt-1.5">
                          {fg.rulesRu}
                        </div>
                        <div className={`text-[11px] mt-1 leading-snug ${muted}`}>
                          {fg.controlsRu}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={`px-5 py-3 border-t flex flex-wrap items-center justify-between gap-3 text-xs shrink-0 ${
            isAtari ? 'border-[#3d2e20] bg-[#140f0c]' : 'border-slate-800 bg-slate-900/70'
          }`}
        >
          <span className={muted}>
            Горячие клавиши: <strong className="text-white">F</strong> — полный экран ·{' '}
            <strong className="text-white">P / Esc</strong> — пауза ·{' '}
            <strong className="text-white">1–4</strong> — финты И-И-горя
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-1.5 rounded-lg font-bold cursor-pointer ${
              isAtari
                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            Понятно
          </button>
        </div>
      </div>
    </div>
  );
};
