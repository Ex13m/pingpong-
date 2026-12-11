import React, { useRef, useState } from 'react';
import { Camera, Check, Sparkles, Trash2, Upload, UserCircle2, X } from 'lucide-react';
import { VisualTheme } from '../types';
import {
  AVATAR_PRESETS,
  compressAvatarImageFile,
  PlayerAvatar,
  sanitizeAvatarValue,
} from './PlayerAvatar';

interface AvatarPickerModalProps {
  open: boolean;
  theme: VisualTheme;
  playerName: string;
  currentAvatar: string;
  googlePhotoUrl?: string | null;
  isSignedIn?: boolean;
  onRequestSignIn?: () => Promise<void> | void;
  onSaveAvatar: (nextAvatar: string) => Promise<void> | void;
  onClose: () => void;
}

export const AvatarPickerModal: React.FC<AvatarPickerModalProps> = ({
  open,
  theme,
  playerName,
  currentAvatar,
  googlePhotoUrl,
  isSignedIn = false,
  onRequestSignIn,
  onSaveAvatar,
  onClose,
}) => {
  const isAtari = theme === 'atari';
  const [draft, setDraft] = useState<string>(currentAvatar);
  const [googleReloadKey, setGoogleReloadKey] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const wasOpenRef = useRef(false);

  // Only initialize draft on open transition so background profile snapshots never overwrite the user's pick
  React.useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraft(currentAvatar);
      setErrorMsg(null);
      setGoogleReloadKey((k) => k + 1);
    }
    wasOpenRef.current = open;
  }, [open, currentAvatar]);

  if (!open) return null;

  const safeGooglePhoto = sanitizeAvatarValue(googlePhotoUrl || '');
  const isGoogleSelected = Boolean(safeGooglePhoto && draft === safeGooglePhoto);

  const selectGooglePhoto = () => {
    if (!safeGooglePhoto) return;
    setErrorMsg(null);
    setDraft(safeGooglePhoto);
    setGoogleReloadKey((k) => k + 1);
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setUploading(true);
    try {
      const compressed = await compressAvatarImageFile(file);
      setDraft(compressed);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Не удалось загрузить картинку.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      await onSaveAvatar(sanitizeAvatarValue(draft));
      onClose();
    } catch {
      setErrorMsg('Не удалось сохранить аватар на сервере. Попробуйте ещё раз.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Выбор и загрузка аватара игрока"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border p-5 sm:p-6 space-y-5 shadow-2xl ${
          isAtari
            ? 'bg-[#1a140f] border-[#5b452f] text-[#f4efe6]'
            : 'bg-slate-950 border-slate-700 text-slate-100'
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Camera className={isAtari ? 'w-5 h-5 text-amber-400' : 'w-5 h-5 text-cyan-400'} />
              Аватарка игрока
            </h2>
            <p className="text-xs text-[#b5a898] mt-0.5">
              Ваша миниатюра автоматически отображается в рейтинге бабла, в онлайне и во всех 22 играх!
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть окно выбора аватара"
            className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 hover:bg-white/15 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Preview + Miniature In-Game Preview */}
        <div className="p-4 rounded-xl bg-black/35 border border-white/10 flex flex-col sm:flex-row items-center gap-4">
          <PlayerAvatar
            avatar={draft}
            name={playerName}
            size="xl"
            ringColor={isAtari ? '#f59e0b' : '#22d3ee'}
            reloadKey={googleReloadKey}
          />
          <div className="flex-1 min-w-0 text-center sm:text-left space-y-2">
            <div className="text-sm font-bold text-white truncate">{playerName}</div>
            <div className="text-xs text-[#b5a898]">
              Так миниатюра выглядит внутри любой игры:
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/60 border border-white/10 text-xs font-mono-tabular">
              <PlayerAvatar
                avatar={draft}
                name={playerName}
                size="sm"
                ringColor={isAtari ? '#f59e0b' : '#22d3ee'}
                reloadKey={googleReloadKey}
              />
              <span className="font-sans font-bold text-amber-300 truncate max-w-[120px]">
                {playerName}
              </span>
              <span className="text-slate-400">·</span>
              <span className="text-white font-bold">1 250</span>
            </div>
          </div>
        </div>

        {/* Upload Own Image + Google Photo + Reset */}
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => void handleFileSelected(e.target.files?.[0])}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className={`min-h-[42px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 ${
              isAtari
                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Сжимаем фото...' : 'Загрузить своё фото'}
          </button>

          {safeGooglePhoto ? (
            <button
              type="button"
              onClick={selectGooglePhoto}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                isGoogleSelected
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                  : 'border-white/20 bg-white/5 hover:bg-white/10 text-slate-100'
              }`}
            >
              {isGoogleSelected ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <UserCircle2 className="w-4 h-4 text-emerald-400" />
              )}
              Фото из Google
            </button>
          ) : !isSignedIn && onRequestSignIn ? (
            <button
              type="button"
              onClick={() => void onRequestSignIn()}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-xs font-semibold flex items-center gap-1.5 text-slate-200 cursor-pointer"
            >
              <UserCircle2 className="w-4 h-4 text-emerald-400" />
              Войти для фото Google
            </button>
          ) : null}

          {draft && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setDraft('');
              }}
              className="min-h-[42px] px-3 py-2 rounded-xl border border-rose-500/40 text-rose-300 hover:bg-rose-950/50 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Сбросить
            </button>
          )}
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/50 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {/* Google Account Avatar + 12 Curated Arcade Preset Avatars */}
        <div className="space-y-2.5">
          <div className="text-xs font-semibold text-[#c7bbb0] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            Или выберите готовый аркадный аватар:
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {safeGooglePhoto && (
              <button
                type="button"
                onClick={selectGooglePhoto}
                className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                  isGoogleSelected
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-emerald-400/50'
                }`}
              >
                <PlayerAvatar
                  avatar={safeGooglePhoto}
                  name={playerName}
                  size="md"
                  ringColor={isGoogleSelected ? '#34d399' : 'rgba(52,211,153,0.45)'}
                  reloadKey={googleReloadKey}
                />
                <span className="text-[11px] font-medium truncate w-full text-center">
                  Аватар Google
                </span>
              </button>
            )}
            {AVATAR_PRESETS.map((preset) => {
              const selected = draft === preset.value;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setDraft(preset.value);
                  }}
                  className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    selected
                      ? isAtari
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-white/[0.03] border-white/10 text-slate-300 hover:border-white/30'
                  }`}
                >
                  <PlayerAvatar
                    avatar={preset.value}
                    name={preset.label}
                    size="md"
                    ringColor={selected ? preset.accent : 'rgba(255,255,255,0.2)'}
                  />
                  <span className="text-[11px] font-medium truncate w-full text-center">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-white/15 text-xs sm:text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="button"
            disabled={saving || uploading}
            onClick={() => void handleSave()}
            className={`min-h-[42px] px-5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
              isAtari
                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
            }`}
          >
            <Check className="w-4 h-4" />
            {saving ? 'Сохраняем...' : 'Сохранить аватар'}
          </button>
        </div>
      </div>
    </div>
  );
};
