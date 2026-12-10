import React from 'react';
import { Monitor, Music, Palette, Shuffle, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { NANO_BANANA_DESIGNS } from '../game/nanoBananaThemes';
import { ModernDesignConfig, MusicTrack, VisualTheme } from '../types';

interface AudioDeckProps {
  theme: VisualTheme;
  onThemeChange: (theme: VisualTheme) => void;
  modernDesign: ModernDesignConfig;
  onRegenerateModernDesign: () => void;
  nanoIndex: number;
  onSelectNanoIndex: (index: number) => void;
  onCycleNanoDesign: () => void;
  track: MusicTrack;
  onTrackChange: (track: MusicTrack) => void;
  muted: boolean;
  onToggleMute: () => void;
  musicEnabled: boolean;
  onToggleMusic: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  crtScanlines: boolean;
  onToggleCrt: () => void;
}

export const AudioDeck: React.FC<AudioDeckProps> = ({
  theme,
  onThemeChange,
  modernDesign,
  onRegenerateModernDesign,
  nanoIndex,
  onSelectNanoIndex,
  onCycleNanoDesign,
  track,
  onTrackChange,
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  sfxEnabled,
  onToggleSfx,
  crtScanlines,
  onToggleCrt,
}) => {
  const isAtari = theme === 'atari';
  const isModern = theme === 'modern';
  const isNano = theme === 'nano';

  return (
    <div
      className={`w-full flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border transition-colors ${
        isAtari
          ? 'bg-[#1c1611] border-[#4b3a29] rounded-lg'
          : 'rounded-xl'
      }`}
      style={
        !isAtari
          ? {
              backgroundColor: modernDesign.cabinetBg,
              borderColor: modernDesign.cabinetBorder,
            }
          : undefined
      }
    >
      {/* 3-Way Visual Mode Switcher: Atari 1972 | Супер Модерн | Nano Banana 3 */}
      <div className="flex items-center gap-2.5 flex-wrap">
        <span className="text-xs text-[#a89b89] font-medium whitespace-nowrap">
          Стиль:
        </span>
        <div
          className={`inline-flex items-center p-1 rounded-lg flex-wrap gap-0.5 ${
            isAtari ? 'bg-[#100d0a] border border-[#3a2d20]' : 'bg-black/45 border border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() => onThemeChange('atari')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isAtari
                ? 'bg-amber-500 text-[#14100b]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Atari 1972
          </button>

          <button
            type="button"
            onClick={() => {
              if (isModern) {
                onRegenerateModernDesign();
              } else {
                onThemeChange('modern');
              }
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isModern
                ? ''
                : 'text-[#b6a997] hover:text-[#f4efe6]'
            }`}
            style={
              isModern
                ? {
                    backgroundColor: modernDesign.accentHex,
                    color: modernDesign.accentTextHex,
                  }
                : undefined
            }
            title="Случайный дизайн — меняет геометрию поля, формы объектов и палитру"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Супер Модерн
          </button>

          <button
            type="button"
            onClick={() => {
              if (isNano) {
                onCycleNanoDesign();
              } else {
                onThemeChange('nano');
              }
            }}
            className={`px-3 py-1.5 text-xs font-bold rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isNano
                ? ''
                : 'text-amber-200/85 hover:text-amber-200'
            }`}
            style={
              isNano
                ? {
                    backgroundColor: modernDesign.accentHex,
                    color: modernDesign.accentTextHex,
                  }
                : undefined
            }
            title="Nano Banana 3 — нажмите, чтобы переключать 5 уникальных 3D-арт дизайнов"
          >
            <Palette className="w-3.5 h-3.5" />
            Nano Banana 3 {isNano ? `(${nanoIndex + 1}/5)` : ''}
          </button>
        </div>

        {/* Sub-controls for Super Modern */}
        {isModern && (
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRegenerateModernDesign}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="Сгенерировать новый случайный дизайн арены"
            >
              <Shuffle className="w-3.5 h-3.5" style={{ color: modernDesign.accentHex }} />
              Новый вид
            </button>
            <span className="hidden xl:inline text-xs text-slate-300/85 whitespace-nowrap">
              {modernDesign.name}
            </span>
          </div>
        )}

        {/* Sub-controls for Nano Banana 3: 5 Direct Switchable Art Buttons */}
        {isNano && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {NANO_BANANA_DESIGNS.map((design, idx) => {
              const active = idx === nanoIndex;
              return (
                <button
                  key={design.id}
                  type="button"
                  onClick={() => onSelectNanoIndex(idx)}
                  className={`px-2 py-1 text-[11px] font-bold rounded-md border transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'text-[#0b0a08]'
                      : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: design.accentHex,
                          borderColor: design.accentHex,
                          color: design.accentTextHex,
                        }
                      : undefined
                  }
                  title={`${idx + 1}. ${design.name} — ${design.subtitle}`}
                >
                  {idx + 1}. {design.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Music Tracks & Mute Controls */}
      <div className="flex items-center gap-2 flex-wrap">
        <div
          className={`inline-flex items-center p-1 rounded-lg ${
            isAtari ? 'bg-[#100d0a] border border-[#3a2d20]' : 'bg-slate-950 border border-slate-800'
          }`}
        >
          {(
            [
              { id: 'arcade72', label: 'Аркада 72' },
              { id: 'korobeiniki', label: 'Коробейники' },
              { id: 'kalinka', label: 'Калинка' },
            ] as Array<{ id: MusicTrack; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onTrackChange(item.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                track === item.id
                  ? isAtari
                    ? 'bg-[#36291c] text-amber-300'
                    : 'bg-slate-800 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleMusic}
          aria-pressed={musicEnabled && !muted}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            musicEnabled && !muted
              ? isAtari
                ? 'bg-[#2a2118] border-amber-500/50 text-amber-200'
                : 'bg-slate-800 border-cyan-500/40 text-cyan-200'
              : 'bg-transparent border-slate-700/70 text-slate-400 hover:text-slate-200'
          }`}
        >
          <Music className="w-3.5 h-3.5" />
          Музыка
        </button>

        <button
          type="button"
          onClick={onToggleSfx}
          aria-pressed={sfxEnabled && !muted}
          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            sfxEnabled && !muted
              ? isAtari
                ? 'bg-[#2a2118] border-amber-500/50 text-amber-200'
                : 'bg-slate-800 border-cyan-500/40 text-cyan-200'
              : 'bg-transparent border-slate-700/70 text-slate-400 hover:text-slate-200'
          }`}
        >
          SFX
        </button>

        <button
          type="button"
          onClick={onToggleCrt}
          aria-pressed={crtScanlines}
          className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            crtScanlines
              ? isAtari
                ? 'bg-[#2a2118] border-amber-500/50 text-amber-200'
                : 'bg-slate-800 border-cyan-500/40 text-cyan-200'
              : 'bg-transparent border-slate-700/70 text-slate-400 hover:text-slate-200'
          }`}
          title="Включить или выключить CRT-линии кинескопа"
        >
          <Monitor className="w-3.5 h-3.5" />
          CRT
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={muted}
          className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            muted
              ? 'bg-rose-950/70 border-rose-500/60 text-rose-200'
              : isAtari
                ? 'bg-[#2a2118] border-[#57422e] text-[#f4efe6] hover:border-amber-400/60'
                : 'bg-slate-800 border-slate-700 text-slate-100 hover:border-cyan-400/60'
          }`}
          title="Полный мьют (клавиша M)"
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          {muted ? 'Мьют вкл' : 'Звук'}
        </button>
      </div>
    </div>
  );
};
