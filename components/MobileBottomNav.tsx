import React from 'react';
import { Flame, Gamepad2, Globe, Trophy, Users } from 'lucide-react';
import { ModernDesignConfig, VisualTheme } from '../types';

export type MobileNavTab = 'cpu' | 'iigor' | 'local2p' | 'online' | 'leaderboard';

interface MobileBottomNavProps {
  activeTab: MobileNavTab;
  onSelectTab: (tab: MobileNavTab) => void;
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
}

const ITEMS: Array<{
  id: MobileNavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'cpu', label: 'Игры', icon: Gamepad2 },
  { id: 'iigor', label: 'И-И-горь', icon: Flame },
  { id: 'local2p', label: 'На 2-х', icon: Users },
  { id: 'online', label: 'Онлайн', icon: Globe },
  { id: 'leaderboard', label: 'Топ', icon: Trophy },
];

/**
 * Thumb-zone fixed mobile bottom navigation bar (56px + safe-area inset).
 * Rendered strictly on phone viewports (< 768px) to keep sticky surface <= 15% of screen height.
 */
export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  theme,
  modernDesign,
}) => {
  const isAtari = theme === 'atari';

  return (
    <nav
      aria-label="Мобильная навигация"
      className={`md:hidden fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-xl pb-safe ${
        isAtari
          ? 'bg-[#17120e]/95 border-[#4a3928]'
          : 'bg-slate-950/92 border-white/12'
      }`}
    >
      <div className="grid grid-cols-5 items-center h-14 px-1">
        {ITEMS.map((item) => {
          const active = activeTab === item.id;
          const Icon = item.icon;
          const isIgor = item.id === 'iigor';

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 rounded-xl transition-transform active:scale-95 cursor-pointer ${
                active
                  ? isIgor
                    ? 'text-rose-400'
                    : isAtari
                      ? 'text-amber-400'
                      : ''
                  : isIgor
                    ? 'text-rose-300/70'
                    : 'text-[#b5a898]'
              }`}
              style={
                active && !isIgor && !isAtari
                  ? { color: modernDesign.accentHex }
                  : undefined
              }
            >
              <Icon className={`w-5 h-5 ${active ? 'scale-110 transition-transform' : ''}`} />
              <span className="text-[10px] font-semibold tracking-tight whitespace-nowrap leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
