import React, { useState } from 'react';
import { Monitor, Music, Palette, Radio, Shuffle, SlidersHorizontal, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { NANO_BANANA_DESIGNS } from '../game/nanoBananaThemes';
import { soundEngine } from '../game/soundEngine';
import { AppLanguage } from '../services/i18n';
import { ForgedGameSpec, ModernDesignConfig, MusicTrack, VisualTheme } from '../types';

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
  forgedGames?: ForgedGameSpec[];
  lang?: AppLanguage;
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
  forgedGames = [],
  lang = 'ru',
  muted,
  onToggleMute,
  musicEnabled,
  onToggleMusic,
  sfxEnabled,
  onToggleSfx,
  crtScanlines,
  onToggleCrt,
}) => {
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const isAtari = theme === 'atari';
  const isModern = theme === 'modern';
  const isNano = theme === 'nano';
  const forgedSongItems = forgedGames
    .filter((g) => Boolean(g.atariSong))
    .map((g) => ({
      id: g.id as MusicTrack,
      label: lang === 'en' ? g.atariSong!.titleEn : g.atariSong!.titleRu,
      gameTitle: lang === 'en' ? g.titleEn : g.titleRu,
    }));

  return (
    <>
      {/* Mobile Compact 1-Row Style & Quick Audio Bar (< 768px) */}
      <div
        className={`md:hidden w-full flex items-center justify-between gap-2 px-2.5 py-2 border backdrop-blur-md ${
          isAtari
            ? 'bg-[#1c1611]/90 border-[#4b3a29] rounded-xl'
            : 'rounded-xl bg-slate-950/75'
        }`}
        style={
          !isAtari
            ? { borderColor: modernDesign.cabinetBorder }
            : undefined
        }
      >
        <div
          className={`flex-1 min-w-0 inline-flex items-center p-0.5 rounded-lg gap-0.5 ${
            isAtari ? 'bg-[#100d0a] border border-[#3a2d20]' : 'bg-black/50 border border-white/10'
          }`}
        >
          <button
            type="button"
            onClick={() => onThemeChange('atari')}
            className={`flex-1 min-h-[38px] px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              isAtari ? 'bg-amber-500 text-[#14100b]' : 'text-slate-300'
            }`}
          >
            Atari
          </button>
          <button
            type="button"
            onClick={() => (isModern ? onRegenerateModernDesign() : onThemeChange('modern'))}
            className={`flex-1 min-h-[38px] px-2 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              isModern ? '' : 'text-slate-300'
            }`}
            style={
              isModern
                ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex }
                : undefined
            }
          >
            Модерн
          </button>
          <button
            type="button"
            onClick={() => (isNano ? onCycleNanoDesign() : onThemeChange('nano'))}
            className={`flex-1 min-h-[38px] px-2 text-[11px] font-bold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              isNano ? '' : 'text-amber-200/90'
            }`}
            style={
              isNano
                ? { backgroundColor: modernDesign.accentHex, color: modernDesign.accentTextHex }
                : undefined
            }
          >
            Nano {isNano ? `${nanoIndex + 1}/5` : '3'}
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Включить звук' : 'Выключить звук'}
          className={`min-h-[40px] min-w-[40px] rounded-lg border flex items-center justify-center shrink-0 cursor-pointer ${
            muted
              ? 'bg-rose-950/75 border-rose-500/60 text-rose-200'
              : 'bg-white/5 border-white/15 text-slate-100'
          }`}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          aria-label="Настройки звука и стиля"
          className={`min-h-[40px] px-2.5 rounded-lg border flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer ${
            isAtari
              ? 'bg-[#2a2118] border-[#5a4530] text-amber-200'
              : 'bg-white/5 border-white/15 text-slate-100'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Вид</span>
        </button>
      </div>

      {/* Mobile Slide-Up Bottom Sheet for Music, SFX, CRT & Nano Designs */}
      {mobileSheetOpen && (
        <div
          className="md:hidden fixed inset-0 z-[65] bg-black/70 backdrop-blur-sm flex items-end justify-center"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`motion-sheet-up w-full rounded-t-3xl border-t p-5 pb-8 space-y-5 max-h-[82dvh] overflow-y-auto ${
              isAtari
                ? 'bg-[#17120e] border-[#5a4530] text-[#f4efe6]'
                : 'bg-slate-950 border-white/15 text-slate-100'
            }`}
          >
            <div className="w-10 h-1.5 rounded-full bg-white/25 mx-auto -mt-1" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold">Стиль арены и звук</h3>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/5 text-slate-300 cursor-pointer"
                aria-label="Закрыть настройки"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isModern && (
              <button
                type="button"
                onClick={onRegenerateModernDesign}
                className="w-full min-h-[46px] px-4 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Shuffle className="w-4 h-4" style={{ color: modernDesign.accentHex }} />
                Сгенерировать новый дизайн ({modernDesign.name})
              </button>
            )}

            {isNano && (
              <div className="space-y-2">
                <div className="text-xs text-[#b5a898] font-medium">5 стилей Nano Banana 3:</div>
                <div className="grid grid-cols-2 gap-2">
                  {NANO_BANANA_DESIGNS.map((design, idx) => {
                    const active = idx === nanoIndex;
                    return (
                      <button
                        key={design.id}
                        type="button"
                        onClick={() => onSelectNanoIndex(idx)}
                        className={`min-h-[44px] px-3 py-2 text-xs font-bold rounded-xl border text-left truncate cursor-pointer ${
                          active
                            ? ''
                            : 'border-white/15 bg-white/5 text-slate-200'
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
                      >
                        {idx + 1}. {design.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <div className="text-xs text-[#b5a898] font-medium">Музыкальный трек:</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'bellaciao', label: 'Белла Чао' },
                    { id: 'arcade72', label: 'Аркада 72' },
                    { id: 'korobeiniki', label: 'Коробейники' },
                    { id: 'kalinka', label: 'Калинка' },
                  ] as Array<{ id: MusicTrack; label: string }>
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onTrackChange(item.id)}
                    className={`min-h-[44px] px-2 text-xs font-semibold rounded-xl border cursor-pointer ${
                      track === item.id
                        ? isAtari
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'border-white/15 bg-white/5 text-slate-300'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              {forgedSongItems.length > 0 && (
                <div className="pt-1 space-y-1.5">
                  <div className="text-[11px] text-emerald-300/90 font-medium">
                    Atari-хиты новых игр:
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {forgedSongItems.slice(0, 8).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onTrackChange(item.id)}
                        className={`min-h-[40px] px-3 text-xs font-semibold rounded-xl border text-left truncate cursor-pointer ${
                          track === item.id
                            ? isAtari
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                            : 'border-white/15 bg-white/5 text-slate-200'
                        }`}
                      >
                        ♫ {item.label} · {item.gameTitle}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onToggleMusic}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  musicEnabled && !muted
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                    : 'border-white/15 text-slate-400'
                }`}
              >
                <Music className="w-4 h-4" />
                Музыка
              </button>
              <button
                type="button"
                onClick={onToggleSfx}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center cursor-pointer ${
                  sfxEnabled && !muted
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                    : 'border-white/15 text-slate-400'
                }`}
              >
                Эффекты
              </button>
              <button
                type="button"
                onClick={onToggleCrt}
                className={`min-h-[44px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
                  crtScanlines
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
                    : 'border-white/15 text-slate-400'
                }`}
              >
                <Monitor className="w-4 h-4" />
                CRT
              </button>
            </div>

            <button
              type="button"
              onClick={() => soundEngine.playRadioCommsCheck()}
              className="w-full min-h-[44px] px-4 rounded-xl border border-emerald-400/50 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Radio className="w-4 h-4" />
              Рация (Тест)
            </button>
          </div>
        </div>
      )}

      {/* Desktop Full Horizontal Audio & Style Deck (md+) */}
      <div
        className={`hidden md:flex w-full flex-wrap items-center justify-between gap-3 px-4 py-2.5 border backdrop-blur-md transition-colors ${
          isAtari
            ? 'bg-[#1c1611]/88 border-[#4b3a29] rounded-lg'
            : 'rounded-xl'
        }`}
        style={
          !isAtari
            ? {
                backgroundColor: `${modernDesign.cabinetBg}dd`,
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
                { id: 'bellaciao', label: 'Белла Чао' },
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

          {forgedSongItems.length > 0 && (
            <select
              aria-label="Atari-хиты новых игр"
              value={track.startsWith('forged:') ? track : ''}
              onChange={(e) => {
                if (e.target.value) {
                  onTrackChange(e.target.value as MusicTrack);
                }
              }}
              className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border cursor-pointer max-w-[190px] truncate ${
                track.startsWith('forged:')
                  ? isAtari
                    ? 'bg-[#36291c] border-amber-400/60 text-amber-200'
                    : 'bg-slate-800 border-cyan-400/60 text-cyan-200'
                  : isAtari
                    ? 'bg-[#100d0a] border-[#3a2d20] text-[#d7cab8]'
                    : 'bg-slate-950 border-slate-800 text-slate-300'
              }`}
            >
              <option value="">
                ♫ Atari-хиты ({forgedSongItems.length})
              </option>
              {forgedSongItems.map((item) => (
                <option key={item.id} value={item.id}>
                  ♫ {item.label}
                </option>
              ))}
            </select>
          )}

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
            onClick={() => soundEngine.playRadioCommsCheck()}
            className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              isAtari
                ? 'bg-[#211b14] border-emerald-500/50 text-emerald-300 hover:bg-emerald-950/50'
                : 'bg-slate-800/90 border-emerald-500/45 text-emerald-300 hover:bg-emerald-950/50'
            }`}
            title="Проверка рации"
          >
            <Radio className="w-3.5 h-3.5" />
            Рация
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
    </>
  );
};
