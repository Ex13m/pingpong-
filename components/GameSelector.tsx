import React from 'react';
import {
  Atom,
  Blocks,
  Bomb,
  Box,
  CircleDot,
  Cpu,
  Crosshair,
  Disc3,
  Flag,
  Flame,
  Gamepad2,
  Ghost,
  LayoutGrid,
  Magnet,
  Orbit,
  Scissors,
  Shield,
  Sparkles,
  Swords,
  Target,
  Waves,
  Zap,
} from 'lucide-react';
import { ArcadeGameId, ModernDesignConfig, VisualTheme } from '../types';

interface GameSelectorProps {
  selectedGame: ArcadeGameId;
  onSelectGame: (game: ArcadeGameId) => void;
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  isIgorMode: boolean;
}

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
    tagline: 'Артиллерия и кратеры',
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

export const GameSelector: React.FC<GameSelectorProps> = ({
  selectedGame,
  onSelectGame,
  theme,
  modernDesign,
  isIgorMode,
}) => {
  const isAtari = theme === 'atari';

  return (
    <section aria-label="Выбор игры Atari" className="w-full">
      <div className="flex md:grid md:grid-cols-3 gap-2 md:gap-2.5 overflow-x-auto md:overflow-visible snap-x snap-mandatory no-scrollbar pb-1 md:pb-0 -mx-1 px-1 md:mx-0 md:px-0">
        {ARCADE_GAMES.map((game, idx) => {
          const active = selectedGame === game.id;
          const Icon = game.icon;

          return (
            <button
              key={game.id}
              type="button"
              onClick={() => onSelectGame(game.id)}
              style={{
                animationDelay: `${idx * 24}ms`,
                ...(active && !isAtari && !isIgorMode
                  ? {
                      backgroundColor: modernDesign.cabinetBg,
                      borderColor: modernDesign.accentHex,
                    }
                  : {}),
              }}
              className={`motion-card-enter shrink-0 w-[156px] md:w-auto snap-start min-h-[54px] px-3 py-2.5 rounded-xl border text-left transition-transform active:scale-95 cursor-pointer flex items-center gap-2.5 ${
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
            </button>
          );
        })}
      </div>
    </section>
  );
};
