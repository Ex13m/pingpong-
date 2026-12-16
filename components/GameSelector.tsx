import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Atom,
  Blocks,
  Bomb,
  Bot,
  Box,
  CircleDot,
  Clock,
  Cpu,
  Crosshair,
  Disc3,
  Flag,
  Flame,
  Gamepad2,
  Ghost,
  Heart,
  LayoutGrid,
  Magnet,
  Orbit,
  RefreshCw,
  Scissors,
  Shield,
  Sparkles,
  Swords,
  Target,
  Waves,
  Zap,
} from 'lucide-react';
import {
  ArcadeGameId,
  DailyAgentStatus,
  ForgedGameSpec,
  ModernDesignConfig,
  VisualTheme,
} from '../types';
import { useLanguage } from '../services/i18n';

interface GameSelectorProps {
  selectedGame: ArcadeGameId;
  selectedForgedId: string | null;
  onSelectGame: (game: ArcadeGameId) => void;
  onSelectForgedGame: (spec: ForgedGameSpec) => void;
  favoriteGames: string[];
  onToggleFavorite: (id: string) => void;
  forgedGames: ForgedGameSpec[];
  agentStatus: DailyAgentStatus | null;
  agentLoading: boolean;
  agentError: string | null;
  onRunDailyAgent: (force: boolean, hint?: string) => void;
  isAdmin?: boolean;
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  isIgorMode: boolean;
}

type CatalogFilter = 'all' | 'favorites' | 'daily' | 'igor' | 'atari';

interface GameCatalogItem {
  id: ArcadeGameId;
  title: string;
  year: string;
  tagline: string;
  icon: React.ComponentType<{ className?: string }>;
  featured?: boolean;
}

const ARCADE_GAMES: GameCatalogItem[] = [
  {
    id: 'squash3d',
    title: 'Гипер-Сквош 3D',
    year: 'И-И-горь',
    tagline: '3D-туннель и смаз',
    icon: Box,
    featured: true,
  },
  {
    id: 'tron',
    title: 'Трон-Байки',
    year: 'И-И-горь',
    tagline: 'Лазеры и прыжок',
    icon: Zap,
    featured: true,
  },
  {
    id: 'pinball',
    title: 'Глитч-Пинбол',
    year: 'И-И-горь',
    tagline: 'Мультибол и дуэль',
    icon: Disc3,
    featured: true,
  },
  {
    id: 'orbit',
    title: 'Грави-Рогатка',
    year: 'И-И-горь',
    tagline: 'Чёрные дыры 1 на 1',
    icon: Atom,
    featured: true,
  },
  {
    id: 'qix',
    title: 'Свет-Крой 81',
    year: 'И-И-горь',
    tagline: 'Захват поля 75%',
    icon: Scissors,
    featured: true,
  },
  {
    id: 'airhockey',
    title: 'Кибер-Аэрохоккей',
    year: 'И-И-горь',
    tagline: 'Плазма-шайба 1 на 1',
    icon: CircleDot,
    featured: true,
  },
  {
    id: 'laserduel',
    title: 'Лазер-Рикошет 84',
    year: 'И-И-горь',
    tagline: 'Зеркала и 4 рикошета',
    icon: Sparkles,
    featured: true,
  },
  {
    id: 'tetrisduel',
    title: 'Тетрис-Дуэль 84',
    year: 'И-И-горь',
    tagline: '2 стакана и мусор-линии',
    icon: Blocks,
    featured: true,
  },
  {
    id: 'mechasumo',
    title: 'Меха-Сумо',
    year: 'И-И-горь',
    tagline: 'Ринг сжимается 1 на 1',
    icon: Swords,
    featured: true,
  },
  {
    id: 'cybervolley',
    title: 'Кибер-Волейбол',
    year: 'И-И-горь',
    tagline: 'Смэши и кольцо x2',
    icon: Target,
    featured: true,
  },
  {
    id: 'glitchrally',
    title: 'Глитч-Ралли',
    year: 'И-И-горь',
    tagline: 'Дрифт, нитро и масло',
    icon: Flag,
    featured: true,
  },
  {
    id: 'magnetsoccer',
    title: 'Магнит-Футбол',
    year: 'И-И-горь',
    tagline: 'Притяжение и порталы',
    icon: Magnet,
    featured: true,
  },
  {
    id: 'cybertowers',
    title: 'Кибер-Башни',
    year: 'И-И-горь',
    tagline: 'Мехи, ракеты, лазеры и ранец',
    icon: Flame,
    featured: true,
  },
  {
    id: 'circuitduel',
    title: 'Гонка Хакер-Сетка',
    year: 'И-И-горь',
    tagline: 'Собери ток и вирус',
    icon: Cpu,
    featured: true,
  },
  {
    id: 'tanks',
    title: 'Танчики',
    year: '1977',
    tagline: 'Лабиринт и броня',
    icon: Shield,
  },
  {
    id: 'bomberman',
    title: 'Бомбермен',
    year: '1983',
    tagline: 'Бомбы и турбо',
    icon: Bomb,
  },
  {
    id: 'pacman',
    title: 'Пакман',
    year: '1980',
    tagline: 'Призраки и пилюли',
    icon: Ghost,
  },
  {
    id: 'asteroids',
    title: 'Астероиды',
    year: '1979',
    tagline: 'Космос и гиперпрыжок',
    icon: Orbit,
  },
  {
    id: 'breakout',
    title: 'Арканоид',
    year: '1976',
    tagline: 'Кирпичи и x3 шар',
    icon: LayoutGrid,
  },
  {
    id: 'invaders',
    title: 'Захватчики',
    year: '1978',
    tagline: 'Флот и красное НЛО',
    icon: Crosshair,
  },
  {
    id: 'snake',
    title: 'Змейка',
    year: '1976',
    tagline: 'Ускорение и дуэль',
    icon: Waves,
  },
  {
    id: 'pong',
    title: 'Пинг-Понг',
    year: '1972',
    tagline: 'Классика + Онлайн',
    icon: Gamepad2,
  },
];

function formatCountdownUntil(isoDate: string | undefined, isEn: boolean): string {
  if (!isoDate) return isEn ? 'Daily 00:05 UTC' : 'Раз в день · 00:05 UTC';
  const diffMs = Date.parse(isoDate) - Date.now();
  if (!Number.isFinite(diffMs) || diffMs <= 0) {
    return isEn ? 'Ready for today’s drop' : 'Готов к выпуску дня';
  }
  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return isEn ? `Next drop in ${hours}h ${minutes}m` : `Следующая через ${hours}ч ${minutes}м`;
}

export const GameSelector: React.FC<GameSelectorProps> = ({
  selectedGame,
  selectedForgedId,
  onSelectGame,
  onSelectForgedGame,
  favoriteGames,
  onToggleFavorite,
  forgedGames,
  agentStatus,
  agentLoading,
  agentError,
  onRunDailyAgent,
  isAdmin = false,
  theme,
  modernDesign,
  isIgorMode,
}) => {
  const { lang } = useLanguage();
  const isEn = lang === 'en';
  const isAtari = theme === 'atari';
  const [activeFilter, setActiveFilter] = useState<CatalogFilter>('all');
  const [agentHint, setAgentHint] = useState('');

  const favSet = useMemo(() => new Set(favoriteGames), [favoriteGames]);

  const todayGame = useMemo(() => {
    if (forgedGames.length === 0) return null;
    if (agentStatus?.todayKey) {
      const match = forgedGames.find((g) => g.dateKey === agentStatus.todayKey);
      if (match) return match;
    }
    return forgedGames[0];
  }, [forgedGames, agentStatus?.todayKey]);

  const filteredForged = useMemo(() => {
    if (activeFilter === 'favorites') return forgedGames.filter((g) => favSet.has(g.id));
    if (activeFilter === 'daily' || activeFilter === 'all') return forgedGames;
    return [];
  }, [activeFilter, forgedGames, favSet]);

  const filteredBuiltIn = useMemo(() => {
    if (activeFilter === 'daily') return [];
    if (activeFilter === 'favorites') return ARCADE_GAMES.filter((g) => favSet.has(g.id));
    if (activeFilter === 'igor') return ARCADE_GAMES.filter((g) => g.featured);
    if (activeFilter === 'atari') return ARCADE_GAMES.filter((g) => !g.featured);
    return ARCADE_GAMES;
  }, [activeFilter, favSet]);

  const totalVisible = filteredForged.length + filteredBuiltIn.length;

  return (
    <section aria-label="Выбор игры Atari" className="w-full space-y-2.5">
      {/* Daily Arcade Scout & Game Forge Agent Strip */}
      <div
        className={`rounded-xl border px-3.5 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 ${
          isAtari
            ? 'bg-[#1a130d]/95 border-amber-500/40 text-[#f4efe6]'
            : 'bg-slate-950/80 border-cyan-400/35 text-slate-100'
        }`}
      >
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
              isAtari
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
            }`}
          >
            <Bot className={`w-4 h-4 ${agentLoading ? 'animate-pulse' : ''}`} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm font-bold">
              <span>{isEn ? 'Daily Arcade Scout Agent' : 'Ежедневный ИИ-Агент игр'}</span>
              <span className="text-[11px] font-mono-tabular opacity-75 inline-flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {formatCountdownUntil(agentStatus?.nextScheduledRunAt, isEn)}
              </span>
            </div>
            <div className="text-[11px] sm:text-xs opacity-80 truncate">
              {todayGame ? (
                <span>
                  {isEn ? 'Today’s forged hit:' : 'Игра дня:'}{' '}
                  <button
                    type="button"
                    onClick={() => onSelectForgedGame(todayGame)}
                    className="font-bold underline underline-offset-2 text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    {isEn ? todayGame.titleEn : todayGame.titleRu}
                  </button>{' '}
                  ({isEn ? 'inspired by' : 'вдохновлена'} {todayGame.inspiredBy})
                </span>
              ) : agentLoading ? (
                <span>
                  {isEn
                    ? 'Searching trending unusual arcade games and forging today’s playable hit...'
                    : 'Ищем необычный хит дня в сети и собираем игру в нашем стиле...'}
                </span>
              ) : (
                <span>
                  {isEn
                    ? 'Scouts one unusual hit arcade game daily via web search and builds it in our style.'
                    : 'Раз в день ищет необычную популярную аркаду и собирает игру в нашем стиле.'}
                </span>
              )}
            </div>
          </div>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              type="text"
              value={agentHint}
              onChange={(e) => setAgentHint(e.target.value.slice(0, 60))}
              placeholder={
                isEn ? 'Optional genre hint (e.g. disc duel)' : 'Идея для агента (напр. диски)'
              }
              aria-label={isEn ? 'Optional theme hint for daily agent' : 'Подсказка темы для ИИ-агента'}
              className={`h-8 px-2.5 rounded-lg border text-xs w-44 sm:w-52 focus:outline-none ${
                isAtari
                  ? 'bg-[#120d09] border-[#4b3826] text-[#f4efe6] placeholder:text-[#8f7e6b] focus:border-amber-400'
                  : 'bg-black/50 border-white/15 text-white placeholder:text-slate-400 focus:border-cyan-400'
              }`}
            />
            <button
              type="button"
              disabled={agentLoading}
              onClick={() => {
                onRunDailyAgent(Boolean(todayGame) || Boolean(agentHint.trim()), agentHint.trim() || undefined);
              }}
              className={`h-8 px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-55 ${
                isAtari
                  ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                  : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${agentLoading ? 'animate-spin' : ''}`} />
              {agentLoading
                ? isEn
                  ? 'Forging...'
                  : 'Создаю игру...'
                : todayGame
                  ? isEn
                    ? 'Scout New Game'
                    : 'Найти новую игру'
                  : isEn
                    ? 'Forge Today’s Game'
                    : 'Создать игру дня'}
            </button>
          </div>
        )}
      </div>

      {agentError && (
        <div className="rounded-lg border border-rose-500/45 bg-rose-950/55 px-3 py-2 text-xs text-rose-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span className="truncate">{agentError}</span>
        </div>
      )}

      {/* Catalog Filter Bar (All / Favorites / Daily Agent / I-I-Gor / Atari) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              {
                id: 'all',
                labelRu: `Все (${ARCADE_GAMES.length + forgedGames.length})`,
                labelEn: `All (${ARCADE_GAMES.length + forgedGames.length})`,
              },
              {
                id: 'favorites',
                labelRu: `Избранное (${favoriteGames.length})`,
                labelEn: `Favorites (${favoriteGames.length})`,
                heart: true,
              },
              {
                id: 'daily',
                labelRu: `Агент дня (${forgedGames.length})`,
                labelEn: `Daily Agent (${forgedGames.length})`,
                bot: true,
              },
              {
                id: 'igor',
                labelRu: 'И-И-горь (14)',
                labelEn: 'I-I-Gor (14)',
              },
              {
                id: 'atari',
                labelRu: 'Классика Atari (8)',
                labelEn: 'Atari Classics (8)',
              },
            ] as Array<{
              id: CatalogFilter;
              labelRu: string;
              labelEn: string;
              heart?: boolean;
              bot?: boolean;
            }>
          ).map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? tab.heart
                      ? 'bg-rose-500 border-rose-400 text-white'
                      : tab.bot
                        ? 'bg-cyan-500 border-cyan-400 text-slate-950'
                        : isAtari
                          ? 'bg-amber-500 border-amber-400 text-[#14100b]'
                          : 'bg-cyan-500 border-cyan-400 text-slate-950'
                    : isAtari
                      ? 'bg-[#17120e]/85 border-[#3d2f21] text-[#c7bbb0] hover:border-amber-400 hover:text-white'
                      : 'bg-slate-950/65 border-white/12 text-slate-300 hover:border-cyan-400 hover:text-white'
                }`}
              >
                {tab.heart && (
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      active ? 'fill-white text-white' : 'text-rose-400'
                    }`}
                  />
                )}
                {tab.bot && <Bot className="w-3.5 h-3.5" />}
                <span>{isEn ? tab.labelEn : tab.labelRu}</span>
              </button>
            );
          })}
        </div>

        <span className="text-[11px] opacity-70 hidden sm:inline">
          {isEn
            ? 'Click ❤️ on any card to pin your favorites'
            : 'Нажмите ❤️ на карточке, чтобы добавить игру в избранное'}
        </span>
      </div>

      {/* Empty Filter State */}
      {totalVisible === 0 && (
        <div
          className={`rounded-xl border px-4 py-6 text-center text-xs sm:text-sm ${
            isAtari
              ? 'bg-[#17120e]/85 border-[#3d2f21] text-[#c7bbb0]'
              : 'bg-slate-950/65 border-white/12 text-slate-300'
          }`}
        >
          {activeFilter === 'favorites'
            ? isEn
              ? 'No favorite games yet — tap the heart icon on any game card to save it here.'
              : 'В избранном пока пусто — нажмите на сердечко ❤️ прямо на карточке любой игры.'
            : isAdmin
              ? isEn
                ? 'No daily agent games yet — click “Forge Today’s Game” above to scout and build one!'
                : 'Пока нет игр от ежедневного агента — нажмите «Создать игру дня» выше!'
              : isEn
                ? 'New AI-forged arcade games appear here automatically on schedule.'
                : 'Новые игры от ИИ-агента появляются здесь автоматически по расписанию.'}
        </div>
      )}

      {/* Game Cards Grid */}
      {totalVisible > 0 && (
        <div className="flex md:grid md:grid-cols-3 gap-2 md:gap-2.5 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 md:pb-0 -mx-1 px-1 md:mx-0 md:px-0">
          {/* Daily Forged Games (AI Scouted in House Style) */}
          {filteredForged.map((spec, idx) => {
            const active = selectedForgedId === spec.id;
            const liked = favSet.has(spec.id);
            const title = isEn ? spec.titleEn : spec.titleRu;
            const tagline = isEn ? spec.taglineEn : spec.taglineRu;

            return (
              <div
                key={spec.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectForgedGame(spec)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectForgedGame(spec);
                  }
                }}
                style={{
                  animationDelay: `${idx * 24}ms`,
                  borderColor: active ? spec.accentHex : undefined,
                }}
                className={`motion-card-enter shrink-0 w-[186px] md:w-auto snap-start min-h-[58px] pl-3 pr-2 py-2.5 rounded-xl border text-left transition-transform active:scale-95 cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? 'bg-cyan-500/20 text-white shadow-[0_0_24px_rgba(34,211,238,0.25)]'
                    : isAtari
                      ? 'bg-[#21170e]/95 border-amber-400/55 text-amber-100 hover:border-amber-300'
                      : 'bg-cyan-950/45 border-cyan-400/45 text-cyan-50 hover:border-cyan-300'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-slate-950"
                    style={{ backgroundColor: spec.accentHex }}
                  >
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold leading-tight truncate flex items-center gap-1">
                      <span className="truncate">{title}</span>
                    </div>
                    <div className="text-[10px] sm:text-[11px] opacity-80 truncate mt-0.5">
                      {spec.dateKey} · {tagline}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(spec.id);
                  }}
                  aria-label={
                    liked
                      ? isEn
                        ? `Remove ${title} from favorites`
                        : `Убрать ${title} из избранного`
                      : isEn
                        ? `Add ${title} to favorites`
                        : `Добавить ${title} в избранное`
                  }
                  aria-pressed={liked}
                  title={liked ? (isEn ? 'In favorites' : 'В избранном') : isEn ? 'Add to favorites' : 'В избранное'}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    liked
                      ? 'bg-rose-500/25 text-rose-400 hover:bg-rose-500/35'
                      : 'text-white/45 hover:text-rose-300 hover:bg-white/10'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                </button>
              </div>
            );
          })}

          {/* Built-In 22 Arcade Games */}
          {filteredBuiltIn.map((game, idx) => {
            const active = !selectedForgedId && selectedGame === game.id;
            const liked = favSet.has(game.id);
            const Icon = game.icon;

            return (
              <div
                key={game.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectGame(game.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectGame(game.id);
                  }
                }}
                style={{
                  animationDelay: `${(idx + filteredForged.length) * 20}ms`,
                  ...(active && !isAtari && !isIgorMode
                    ? {
                        backgroundColor: modernDesign.cabinetBg,
                        borderColor: modernDesign.accentHex,
                      }
                    : {}),
                }}
                className={`motion-card-enter shrink-0 w-[180px] md:w-auto snap-start min-h-[56px] pl-3 pr-2 py-2.5 rounded-xl border text-left transition-transform active:scale-95 cursor-pointer flex items-center justify-between gap-2 ${
                  active
                    ? isIgorMode || game.featured
                      ? 'bg-rose-500/20 border-rose-400 text-white shadow-[0_0_24px_rgba(244,63,94,0.2)]'
                      : isAtari
                        ? 'bg-[#2a2016]/95 border-amber-400 text-amber-200'
                        : 'text-white'
                    : game.featured
                      ? 'bg-rose-950/45 border-rose-500/45 text-rose-100 hover:border-rose-400'
                      : isAtari
                        ? 'bg-[#17120e]/85 border-[#3d2f21] text-[#c7bbb0] hover:border-[#6e553b] hover:text-white'
                        : 'bg-slate-950/65 border-white/12 text-slate-300 hover:bg-white/[0.08] hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active
                        ? isIgorMode || game.featured
                          ? 'bg-rose-500 text-white'
                          : isAtari
                            ? 'bg-amber-500 text-[#14100b]'
                            : ''
                        : game.featured
                          ? 'bg-rose-500/25 text-rose-300'
                          : 'bg-white/5 text-slate-300'
                    }`}
                    style={
                      active && !isAtari && !isIgorMode && !game.featured
                        ? {
                            backgroundColor: modernDesign.accentHex,
                            color: modernDesign.accentTextHex,
                          }
                        : undefined
                    }
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold leading-tight truncate">
                      {game.title}
                    </div>
                    <div className="text-[10px] sm:text-[11px] opacity-75 truncate mt-0.5">
                      {game.year} · {game.tagline}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleFavorite(game.id);
                  }}
                  aria-label={
                    liked
                      ? isEn
                        ? `Remove ${game.title} from favorites`
                        : `Убрать ${game.title} из избранного`
                      : isEn
                        ? `Add ${game.title} to favorites`
                        : `Добавить ${game.title} в избранное`
                  }
                  aria-pressed={liked}
                  title={liked ? (isEn ? 'In favorites' : 'В избранном') : isEn ? 'Add to favorites' : 'В избранное'}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    liked
                      ? 'bg-rose-500/25 text-rose-400 hover:bg-rose-500/35'
                      : 'text-white/40 hover:text-rose-300 hover:bg-white/10'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-rose-500 text-rose-500' : ''}`} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
