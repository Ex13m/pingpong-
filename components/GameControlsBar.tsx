import React from 'react';
import { Keyboard, Mouse, Sparkles } from 'lucide-react';
import { ArcadeGameId, ForgedGameSpec, ModernDesignConfig, VisualTheme } from '../types';
import { NATIVE_MOUSE_GAMES } from '../game/useCanvasMousePilot';

interface GameControlsBarProps {
  gameId: ArcadeGameId;
  forgedGame?: ForgedGameSpec | null;
  mode: 'cpu' | 'local2p' | 'iigor';
  theme: VisualTheme;
  modernDesign: ModernDesignConfig;
  lang: 'ru' | 'en';
  mousePilotEnabled: boolean;
  onToggleMousePilot: () => void;
}

interface ControlSpec {
  p1Keys: string;
  p2Keys: string;
  mouseHint: string;
}

const GAME_CONTROLS_MAP: Record<ArcadeGameId, ControlSpec> = {
  pong: {
    p1Keys: 'W / S — ракетка · Пробел — суперудар',
    p2Keys: '↑ / ↓ — ракетка P2',
    mouseHint: 'Мышь вверх/вниз — ракетка · ЛКМ — суперудар',
  },
  squash3d: {
    p1Keys: 'W/A/S/D — ракетка · Пробел — закрутка',
    p2Keys: '↑/↓/←/→ — ракетка P2',
    mouseHint: 'Мышь — свободное движение ракетки · ЛКМ — мощный удар',
  },
  cybertowers: {
    p1Keys: 'A / D — бег меха · W — ранец (полёт) · Пробел — лазер · Q — ховер-ранец',
    p2Keys: '← / → — бег P2 · ↑ — ранец · Enter — лазер',
    mouseHint: 'Мышь — прицел пушки · ЛКМ — лазер · ПКМ — ранец',
  },
  tron: {
    p1Keys: 'W / A / S / D — поворот светоцикла · Пробел — турбо',
    p2Keys: '↑ / ↓ / ← / → — светоцикл P2 · Enter — турбо',
    mouseHint: 'Движение мышью — мгновенный поворот · ЛКМ — турбо',
  },
  pinball: {
    p1Keys: 'A / ← — левый флиппер · D / → — правый флиппер · Пробел — запуск шара',
    p2Keys: '↑ / ↓ / Enter — флипперы P2',
    mouseHint: 'ЛКМ левая/правая половина — флипперы · ПКМ — запуск',
  },
  orbit: {
    p1Keys: 'A / D — угол по орбите · Пробел — импульс',
    p2Keys: '← / → — орбита P2 · Enter — импульс',
    mouseHint: 'Мышь вокруг центра — орбитальный щит · ЛКМ — импульс',
  },
  qix: {
    p1Keys: 'W / A / S / D — резка поля · Shift / Пробел — быстрый срез',
    p2Keys: '↑ / ↓ / ← / → — резка P2',
    mouseHint: 'Движение мышью — направление линии · ЛКМ — быстрый срез',
  },
  airhockey: {
    p1Keys: 'W / A / S / D — бита · Пробел — мощный удар',
    p2Keys: '↑ / ↓ / ← / → — бита P2',
    mouseHint: 'Мышь на поле — прямое управление битой',
  },
  laserduel: {
    p1Keys: 'W / S — движение · A / D — наклон зеркала · Пробел — лазер',
    p2Keys: '↑ / ↓ — движение · ← / → — зеркало P2 · Enter — залп',
    mouseHint: 'Мышь — позиция и угол · ЛКМ — выстрел лазером',
  },
  tetrisduel: {
    p1Keys: 'A / D — сдвиг · W — поворот · S — ускорить · Пробел — сброс',
    p2Keys: '← / → — сдвиг · ↑ — поворот · ↓ — ускорить · Enter — сброс',
    mouseHint: 'Мышь — выбор колонки · ЛКМ — поворот · ПКМ — сброс · Колесо — вниз',
  },
  mechasumo: {
    p1Keys: 'W / A / S / D — мех · Пробел — таранный рывок · Shift — блок',
    p2Keys: '↑ / ↓ / ← / → — мех P2 · Enter — рывок',
    mouseHint: 'Мышь — направление движения · ЛКМ — таран · ПКМ — щит',
  },
  cybervolley: {
    p1Keys: 'A / D — бег · W — прыжок · Пробел — смэш',
    p2Keys: '← / → — бег P2 · ↑ — прыжок · Enter — смэш',
    mouseHint: 'Мышь влево/вправо — бег · ПКМ — прыжок · ЛКМ — смэш',
  },
  glitchrally: {
    p1Keys: 'A / D — руль · W / Пробел — нитро · S — тормоз',
    p2Keys: '← / → — руль P2 · ↑ / Enter — нитро',
    mouseHint: 'Мышь влево/вправо — руление · ЛКМ — нитро-ускорение',
  },
  magnetsoccer: {
    p1Keys: 'W / A / S / D — игрок · Пробел — магнит-удар · Shift — притяжение',
    p2Keys: '↑ / ↓ / ← / → — P2 · Enter — удар',
    mouseHint: 'Мышь — направление бега · ЛКМ — удар · ПКМ — магнит',
  },
  circuitduel: {
    p1Keys: 'W / A / S / D — поворот цепи · Пробел — импульс тока',
    p2Keys: '↑ / ↓ / ← / → — P2 · Enter — импульс',
    mouseHint: 'Движение мышью — поворот цепи · ЛКМ — импульс',
  },
  tanks: {
    p1Keys: 'W / A / S / D — танк · Пробел — выстрел · Shift — мина/щит',
    p2Keys: '↑ / ↓ / ← / → — танк P2 · Enter — выстрел',
    mouseHint: 'Движение мышью — ведение танка · ЛКМ — выстрел · ПКМ — спец',
  },
  bomberman: {
    p1Keys: 'W / A / S / D — бег · Пробел — поставить бомбу',
    p2Keys: '↑ / ↓ / ← / → — P2 · Enter — бомба',
    mouseHint: 'Движение мышью — направление бега · ЛКМ — бомба',
  },
  pacman: {
    p1Keys: 'W / A / S / D или ↑ / ↓ / ← / → — движение по лабиринту',
    p2Keys: '↑ / ↓ / ← / → — призрак/игрок P2',
    mouseHint: 'Свайп/движение мышью по полю — мгновенный поворот',
  },
  asteroids: {
    p1Keys: 'A / D — поворот · W — тяга · Пробел — плазма · Shift — гиперпрыжок',
    p2Keys: '← / → — поворот · ↑ — тяга · Enter — огонь',
    mouseHint: 'Мышь влево/вправо/вверх — поворот и тяга · ЛКМ — огонь · ПКМ — прыжок',
  },
  breakout: {
    p1Keys: 'A / D или ← / → — платформа · Пробел — запуск шара',
    p2Keys: '← / → — платформа P2',
    mouseHint: 'Мышь влево/вправо — точное управление платформой · ЛКМ — запуск',
  },
  invaders: {
    p1Keys: 'A / D или ← / → — пушка · Пробел — лазерный залп',
    p2Keys: '← / → — пушка P2 · Enter — залп',
    mouseHint: 'Мышь влево/вправо — движение пушки · ЛКМ — огонь',
  },
  snake: {
    p1Keys: 'W / A / S / D или ↑ / ↓ / ← / → — поворот змейки',
    p2Keys: '↑ / ↓ / ← / → — змейка P2',
    mouseHint: 'Движение мышью в сторону — быстрый поворот змейки',
  },
};

export const GameControlsBar: React.FC<GameControlsBarProps> = ({
  gameId,
  forgedGame,
  mode,
  theme,
  modernDesign,
  lang,
  mousePilotEnabled,
  onToggleMousePilot,
}) => {
  const isAtari = theme === 'atari';
  const spec = GAME_CONTROLS_MAP[gameId];
  const isNativeMouse = Boolean(forgedGame) || NATIVE_MOUSE_GAMES.has(gameId);

  const p1Text = forgedGame
    ? lang === 'en'
      ? forgedGame.controlsEn
      : forgedGame.controlsRu
    : gameId === 'cybertowers' && mode === 'iigor'
      ? 'A / D — бег меха · W — ранец (полёт) · Пробел — лазер · E / Shift — ракета · Q — ховер-ранец'
      : spec.p1Keys;

  const mouseText = forgedGame
    ? 'Мышь на поле — движение/прицел · ЛКМ — огонь · ПКМ — способность'
    : gameId === 'cybertowers' && mode === 'iigor'
      ? 'Мышь — прицел пушек · ЛКМ — лазер · ПКМ — ракета'
      : spec.mouseHint;

  return (
    <div
      className={`w-full border px-3.5 py-2.5 flex flex-col gap-2 text-xs ${
        isAtari
          ? 'bg-[#16110c]/92 border-[#4d3b29] rounded-lg text-[#e8dfd1]'
          : 'rounded-xl bg-slate-950/80 text-slate-200'
      }`}
      style={!isAtari ? { borderColor: modernDesign.cabinetBorder } : undefined}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold text-amber-300">
          <Keyboard className="w-4 h-4 shrink-0" />
          <span>Управление в игре</span>
          {mode === 'iigor' && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-200 text-[10px]">
              <Sparkles className="w-3 h-3" />
              1–4 Финты
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {isNativeMouse ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">
              <Mouse className="w-3.5 h-3.5" />
              Мышь активна
            </span>
          ) : (
            <button
              type="button"
              onClick={onToggleMousePilot}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                mousePilotEnabled
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200 hover:bg-emerald-500/25'
                  : 'bg-white/5 border-white/15 text-slate-400 hover:text-slate-200'
              }`}
              title="Включить или выключить управление мышью на игровом поле"
            >
              <Mouse className="w-3.5 h-3.5" />
              {mousePilotEnabled ? 'Мышь на поле: ВКЛ' : 'Мышь на поле: ВЫКЛ'}
            </button>
          )}
          <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
            P — пауза · F — экран · M — звук
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px] sm:text-xs leading-relaxed">
        <div className="flex items-start gap-1.5">
          <span className="font-bold text-amber-300 shrink-0">Клавиатура:</span>
          <span className="text-slate-200">
            {p1Text}
            {mode === 'local2p' && !forgedGame ? ` · P2: ${spec.p2Keys}` : ''}
          </span>
        </div>
        <div className="flex items-start gap-1.5">
          <span className="font-bold text-cyan-300 shrink-0">Мышь:</span>
          <span className="text-slate-200">{mouseText}</span>
        </div>
      </div>
    </div>
  );
};
