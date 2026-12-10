import React from 'react';
import { Bomb, Crosshair, Gamepad2, LayoutGrid, Shield } from 'lucide-react';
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
}

const ARCADE_GAMES: GameCatalogItem[] = [
  {
    id: 'tanks',
    title: 'Танчики',
    year: '1977',
    tagline: 'Лабиринт и снаряды',
    icon: Shield,
  },
  {
    id: 'bomberman',
    title: 'Бомбермен',
    year: '1983',
    tagline: 'Бомбы и бонусы',
    icon: Bomb,
  },
  {
    id: 'pong',
    title: 'Пинг-Понг',
    year: '1972',
    tagline: 'Классика + Онлайн',
    icon: Gamepad2,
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
    tagline: 'Космос и НЛО',
    icon: Crosshair,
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
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {ARCADE_GAMES.map((game) => {
          const active = selectedGame === game.id;
          const Icon = game.icon;

          return (
            <button
              key={game.id}
              type="button"
              onClick={() => onSelectGame(game.id)}
              className={`px-3.5 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                active
                  ? isIgorMode
                    ? 'bg-rose-500/20 border-rose-400 text-white shadow-[0_0_24px_rgba(244,63,94,0.2)]'
                    : isAtari
                      ? 'bg-[#2a2016] border-amber-400 text-amber-200'
                      : 'text-white'
                  : isAtari
                    ? 'bg-[#17120e] border-[#3d2f21] text-[#c7bbb0] hover:border-[#6e553b] hover:text-white'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/[0.07] hover:text-white'
              }`}
              style={
                active && !isAtari && !isIgorMode
                  ? {
                      backgroundColor: modernDesign.cabinetBg,
                      borderColor: modernDesign.accentHex,
                    }
                  : undefined
              }
            >
              <div
                className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                  active
                    ? isIgorMode
                      ? 'bg-rose-500 text-white'
                      : isAtari
                        ? 'bg-amber-500 text-[#14100b]'
                        : ''
                    : 'bg-white/5 text-slate-300'
                }`}
                style={
                  active && !isAtari && !isIgorMode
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
                <div className="text-[11px] opacity-75 truncate mt-0.5">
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
