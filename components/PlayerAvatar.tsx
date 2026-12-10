import React, { createContext, useContext, useState } from 'react';

export interface AvatarPreset {
  id: string;
  value: string;
  label: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
  renderSvg: () => React.ReactNode;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'tron_rider',
    value: 'preset:tron_rider',
    label: 'Трон-Гонщик',
    bgFrom: '#0c192c',
    bgTo: '#0e3b5c',
    accent: '#22d3ee',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#0c192c" />
        <polygon points="0,64 64,0 64,64" fill="#0e4a6b" opacity="0.65" />
        <path d="M14 54 C14 38 22 32 32 32 C42 32 50 38 50 54" fill="#164e63" />
        <circle cx="32" cy="27" r="15" fill="#0f172a" stroke="#22d3ee" strokeWidth="2.5" />
        <path d="M20 26 L44 26 L41 32 L23 32 Z" fill="#22d3ee" />
        <path d="M24 17 L32 13 L40 17" fill="none" stroke="#67e8f9" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'pixel_king',
    value: 'preset:pixel_king',
    label: 'Король Бабла',
    bgFrom: '#291a05',
    bgTo: '#6b4209',
    accent: '#facc15',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#3b2206" />
        <polygon points="12,44 16,20 26,31 32,14 38,31 48,20 52,44" fill="#facc15" stroke="#fef08a" strokeWidth="2" />
        <rect x="12" y="44" width="40" height="8" rx="2" fill="#d97706" />
        <circle cx="32" cy="28" r="3" fill="#ef4444" />
        <circle cx="21" cy="36" r="2.5" fill="#38bdf8" />
        <circle cx="43" cy="36" r="2.5" fill="#34d399" />
      </svg>
    ),
  },
  {
    id: 'cyber_cat',
    value: 'preset:cyber_cat',
    label: 'Неон-Кот',
    bgFrom: '#230b2e',
    bgTo: '#4c145e',
    accent: '#f472b6',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#2b0c3b" />
        <polygon points="14,32 16,12 28,22" fill="#f472b6" />
        <polygon points="50,32 48,12 36,22" fill="#f472b6" />
        <circle cx="32" cy="36" r="17" fill="#1e1b4b" stroke="#f472b6" strokeWidth="2.5" />
        <rect x="20" y="31" width="10" height="5" rx="2" fill="#38bdf8" />
        <rect x="34" y="31" width="10" height="5" rx="2" fill="#38bdf8" />
        <polygon points="32,39 29,43 35,43" fill="#fb7185" />
      </svg>
    ),
  },
  {
    id: 'neon_fox',
    value: 'preset:neon_fox',
    label: 'Турбо-Лис',
    bgFrom: '#2b1205',
    bgTo: '#7c2d12',
    accent: '#fb923c',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#3b1507" />
        <polygon points="14,14 28,24 16,34" fill="#f97316" />
        <polygon points="50,14 36,24 48,34" fill="#f97316" />
        <polygon points="14,30 32,54 50,30 42,20 22,20" fill="#fb923c" />
        <polygon points="22,36 32,54 42,36" fill="#ffedd5" />
        <circle cx="25" cy="31" r="2.8" fill="#0f172a" />
        <circle cx="39" cy="31" r="2.8" fill="#0f172a" />
        <circle cx="32" cy="48" r="3" fill="#0f172a" />
      </svg>
    ),
  },
  {
    id: 'astro_pilot',
    value: 'preset:astro_pilot',
    label: 'Космо-Пилот',
    bgFrom: '#09152b',
    bgTo: '#1e3a8a',
    accent: '#60a5fa',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#0f1d3d" />
        <circle cx="14" cy="14" r="1.5" fill="#fff" />
        <circle cx="52" cy="18" r="1.5" fill="#93c5fd" />
        <circle cx="32" cy="34" r="18" fill="#e2e8f0" stroke="#60a5fa" strokeWidth="2.5" />
        <ellipse cx="32" cy="33" rx="13" ry="10" fill="#0f172a" />
        <path d="M23 29 Q32 24 41 29" fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'retro_alien',
    value: 'preset:retro_alien',
    label: 'Захватчик 78',
    bgFrom: '#072419',
    bgTo: '#065f46',
    accent: '#34d399',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#06281e" />
        <g fill="#34d399">
          <rect x="18" y="14" width="5" height="5" />
          <rect x="41" y="14" width="5" height="5" />
          <rect x="23" y="19" width="5" height="5" />
          <rect x="36" y="19" width="5" height="5" />
          <rect x="18" y="24" width="28" height="16" />
          <rect x="12" y="29" width="6" height="12" />
          <rect x="46" y="29" width="6" height="12" />
          <rect x="20" y="40" width="6" height="7" />
          <rect x="38" y="40" width="6" height="7" />
        </g>
        <rect x="23" y="29" width="5" height="5" fill="#06281e" />
        <rect x="36" y="29" width="5" height="5" fill="#06281e" />
      </svg>
    ),
  },
  {
    id: 'banana_boss',
    value: 'preset:banana_boss',
    label: 'Нано-Банан 3',
    bgFrom: '#292205',
    bgTo: '#574607',
    accent: '#fde047',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#2c2405" />
        <path d="M44 12 C48 28 38 48 16 50 C26 42 34 30 34 14 Z" fill="#fde047" stroke="#f59e0b" strokeWidth="2.5" />
        <rect x="33" y="10" width="7" height="5" rx="2" fill="#854d0e" />
        <circle cx="35" cy="27" r="2.2" fill="#0f172a" />
        <circle cx="41" cy="29" r="2.2" fill="#0f172a" />
        <path d="M33 34 Q37 38 41 34" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    id: 'laser_skull',
    value: 'preset:laser_skull',
    label: 'Глитч-Череп',
    bgFrom: '#260812',
    bgTo: '#5c0e26',
    accent: '#fb7185',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#2d0914" />
        <path d="M16 32 C16 18 24 13 32 13 C40 13 48 18 48 32 C48 39 44 43 42 45 L42 51 L22 51 L22 45 C20 43 16 39 16 32 Z" fill="#f8fafc" />
        <circle cx="25" cy="31" r="4.5" fill="#f43f5e" />
        <circle cx="39" cy="31" r="4.5" fill="#f43f5e" />
        <polygon points="32,36 29,41 35,41" fill="#1e293b" />
        <line x1="27" y1="46" x2="27" y2="51" stroke="#1e293b" strokeWidth="2" />
        <line x1="32" y1="46" x2="32" y2="51" stroke="#1e293b" strokeWidth="2" />
        <line x1="37" y1="46" x2="37" y2="51" stroke="#1e293b" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'gold_dragon',
    value: 'preset:gold_dragon',
    label: 'Дракон Арены',
    bgFrom: '#2e0b05',
    bgTo: '#7f1d1d',
    accent: '#f59e0b',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#3a0c0a" />
        <polygon points="14,14 26,24 18,32" fill="#f59e0b" />
        <polygon points="50,14 38,24 46,32" fill="#f59e0b" />
        <polygon points="18,24 32,16 46,24 44,44 32,52 20,44" fill="#dc2626" stroke="#fbbf24" strokeWidth="2" />
        <polygon points="22,30 29,33 23,36" fill="#fef08a" />
        <polygon points="42,30 35,33 41,36" fill="#fef08a" />
        <path d="M26 43 L32 46 L38 43" fill="none" stroke="#fef08a" strokeWidth="2" />
      </svg>
    ),
  },
  {
    id: 'synth_owl',
    value: 'preset:synth_owl',
    label: 'Синт-Сова',
    bgFrom: '#101033',
    bgTo: '#312e81',
    accent: '#a78bfa',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#171642" />
        <circle cx="32" cy="36" r="18" fill="#4338ca" stroke="#a78bfa" strokeWidth="2" />
        <circle cx="24" cy="32" r="7" fill="#fef08a" />
        <circle cx="40" cy="32" r="7" fill="#fef08a" />
        <circle cx="24" cy="32" r="3.2" fill="#0f172a" />
        <circle cx="40" cy="32" r="3.2" fill="#0f172a" />
        <polygon points="32,35 28,42 36,42" fill="#f59e0b" />
      </svg>
    ),
  },
  {
    id: 'robo_dog',
    value: 'preset:robo_dog',
    label: 'Робо-Пёс 72',
    bgFrom: '#0f172a',
    bgTo: '#334155',
    accent: '#38bdf8',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#1e293b" />
        <rect x="10" y="22" width="8" height="20" rx="3" fill="#64748b" />
        <rect x="46" y="22" width="8" height="20" rx="3" fill="#64748b" />
        <rect x="17" y="18" width="30" height="30" rx="7" fill="#cbd5e1" stroke="#38bdf8" strokeWidth="2.5" />
        <rect x="22" y="26" width="20" height="8" rx="3" fill="#0f172a" />
        <circle cx="27" cy="30" r="2.5" fill="#38bdf8" />
        <circle cx="37" cy="30" r="2.5" fill="#38bdf8" />
        <rect x="28" y="39" width="8" height="4" rx="2" fill="#334155" />
      </svg>
    ),
  },
  {
    id: 'arcade_hero',
    value: 'preset:arcade_hero',
    label: 'Аркадный Про',
    bgFrom: '#1f160c',
    bgTo: '#4a3217',
    accent: '#fbbf24',
    renderSvg: () => (
      <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
        <rect width="64" height="64" fill="#291c0f" />
        <rect x="12" y="20" width="40" height="26" rx="10" fill="#18181b" stroke="#fbbf24" strokeWidth="2.5" />
        <rect x="20" y="30" width="10" height="3.5" rx="1" fill="#fbbf24" />
        <rect x="23.25" y="26.75" width="3.5" height="10" rx="1" fill="#fbbf24" />
        <circle cx="40" cy="30" r="3" fill="#ef4444" />
        <circle cx="45" cy="35" r="3" fill="#22c55e" />
      </svg>
    ),
  },
];

const PRESET_MAP = new Map<string, AvatarPreset>(AVATAR_PRESETS.map((p) => [p.value, p]));

const AVATAR_PRESET_REGEX = /^preset:[a-z0-9_]{1,24}$/;
const AVATAR_HTTPS_REGEX = /^https:\/\/lh[0-9a-zA-Z-]*\.googleusercontent\.com\/[^\s"'<>]{1,460}$/;
const AVATAR_DATA_REGEX = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;

/**
 * Strictly validates an avatar string to stay in sync with firestore.rules and firebase-blueprint.json.
 * Blocks javascript:, svg+xml, arbitrary third-party tracking URLs, malformed data URLs, and oversized payloads (>8192 bytes).
 */
export function sanitizeAvatarValue(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 8192) return '';
  if (AVATAR_PRESET_REGEX.test(trimmed)) return trimmed;
  if (trimmed.length <= 512 && AVATAR_HTTPS_REGEX.test(trimmed)) return trimmed;
  if (AVATAR_DATA_REGEX.test(trimmed)) return trimmed;
  return '';
}

/**
 * Center-crops and compresses any uploaded image file into a compact square thumbnail data URL (<= 7600 chars)
 * so it syncs cleanly to Firestore and renders instantaneously across all 14 games.
 */
export async function compressAvatarImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Выберите изображение (JPG, PNG или WebP).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Файл слишком большой (максимум 15 МБ).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Не удалось прочитать изображение.'));
      el.src = objectUrl;
    });

    const sw = img.naturalWidth || img.width;
    const sh = img.naturalHeight || img.height;
    if (sw < 1 || sh < 1) {
      throw new Error('Пустое изображение.');
    }

    const side = Math.min(sw, sh);
    const sx = Math.floor((sw - side) / 2);
    const sy = Math.floor((sh - side) / 2);

    const attempts: Array<{ size: number; mime: string; quality: number }> = [
      { size: 64, mime: 'image/webp', quality: 0.72 },
      { size: 64, mime: 'image/webp', quality: 0.52 },
      { size: 64, mime: 'image/jpeg', quality: 0.68 },
      { size: 56, mime: 'image/jpeg', quality: 0.58 },
      { size: 48, mime: 'image/jpeg', quality: 0.5 },
      { size: 40, mime: 'image/jpeg', quality: 0.45 },
    ];

    const canvas = document.createElement('canvas');
    for (const attempt of attempts) {
      canvas.width = attempt.size;
      canvas.height = attempt.size;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Браузер не поддерживает обработку изображений.');
      ctx.clearRect(0, 0, attempt.size, attempt.size);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, side, side, 0, 0, attempt.size, attempt.size);

      const dataUrl = canvas.toDataURL(attempt.mime, attempt.quality);
      const valid = sanitizeAvatarValue(dataUrl);
      if (valid && valid.length <= 7600) {
        return valid;
      }
    }
    throw new Error('Не удалось сжать картинку до размера миниатюры. Попробуйте другое фото.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function getInitials(name: string): string {
  const clean = (name || 'P1').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

function hashColor(name: string): string {
  const palette = ['#f59e0b', '#22d3ee', '#fb7185', '#34d399', '#a78bfa', '#fb923c', '#38bdf8'];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return palette[Math.abs(hash) % palette.length];
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg' | 'xl', string> = {
  xs: 'w-5 h-5 text-[9px]',
  sm: 'w-7 h-7 text-[10px]',
  md: 'w-9 h-9 text-xs',
  lg: 'w-12 h-12 text-sm',
  xl: 'w-20 h-20 text-xl',
};

export interface PlayerAvatarProps {
  avatar?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  ringColor?: string;
  className?: string;
  onClick?: () => void;
  title?: string;
  isBoss?: boolean;
  reloadKey?: number;
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatar,
  name = 'Игрок',
  size = 'sm',
  ringColor,
  className = '',
  onClick,
  title,
  isBoss = false,
  reloadKey = 0,
}) => {
  // 0 = primary load (no-referrer), 1 = retry once without referrerPolicy, 2 = initials fallback
  const [imgStage, setImgStage] = useState<0 | 1 | 2>(0);
  const safeAvatar = sanitizeAvatarValue(avatar);
  const preset = safeAvatar ? PRESET_MAP.get(safeAvatar) : undefined;
  const isImageSrc = Boolean(
    safeAvatar && !preset && (safeAvatar.startsWith('https://') || safeAvatar.startsWith('data:image/'))
  );

  // Reset image load stage whenever avatar value or explicit reloadKey changes
  React.useEffect(() => {
    setImgStage(0);
  }, [safeAvatar, reloadKey]);

  const fallbackColor = isBoss ? '#f43f5e' : hashColor(name);

  const innerContent = isBoss ? (
    <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
      <rect width="64" height="64" fill="#350817" />
      <polygon points="10,18 22,28 32,12 42,28 54,18 48,48 16,48" fill="#f43f5e" stroke="#fda4af" strokeWidth="2" />
      <rect x="20" y="30" width="9" height="5" rx="1.5" fill="#fef08a" />
      <rect x="35" y="30" width="9" height="5" rx="1.5" fill="#fef08a" />
      <path d="M23 41 L28 39 L32 42 L36 39 L41 41" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ) : preset ? (
    preset.renderSvg()
  ) : isImageSrc && imgStage < 2 ? (
    <img
      key={`${safeAvatar}-${reloadKey}-${imgStage}`}
      src={safeAvatar}
      alt={`Аватар ${name}`}
      referrerPolicy={imgStage === 0 ? 'no-referrer' : undefined}
      onError={() => {
        setImgStage((prev) => {
          if (prev === 0 && safeAvatar.startsWith('https://')) return 1;
          return 2;
        });
      }}
      className="w-full h-full object-cover object-center block"
    />
  ) : (
    <span
      className="w-full h-full flex items-center justify-center font-bold tracking-tight text-slate-950 select-none"
      style={{ backgroundColor: fallbackColor }}
    >
      {getInitials(name)}
    </span>
  );

  const sharedClasses = `relative inline-flex items-center justify-center rounded-full overflow-hidden shrink-0 border-2 shadow-sm ${SIZE_CLASSES[size]} ${className}`;
  const borderStyle = {
    borderColor: ringColor || (isBoss ? '#fb7185' : 'rgba(251, 191, 36, 0.75)'),
  };

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        title={title || `Сменить аватар (${name})`}
        aria-label={title || `Сменить аватар (${name})`}
        style={borderStyle}
        className={`${sharedClasses} cursor-pointer transition-transform hover:scale-110 active:scale-95 focus-visible:outline-2 focus-visible:outline-amber-400`}
      >
        {innerContent}
      </button>
    );
  }

  return (
    <span style={borderStyle} className={sharedClasses} title={title || name}>
      {innerContent}
    </span>
  );
};

// --- Global Avatar Context so all 14 games display live avatar miniatures cleanly ---

export interface AvatarContextValue {
  playerAvatar: string;
  openAvatarPicker: () => void;
  avatarDirectory: Record<string, string>;
}

const AvatarContext = createContext<AvatarContextValue>({
  playerAvatar: '',
  openAvatarPicker: () => {},
  avatarDirectory: {},
});

export const AvatarProvider: React.FC<{
  playerAvatar: string;
  openAvatarPicker: () => void;
  avatarDirectory: Record<string, string>;
  children: React.ReactNode;
}> = ({ playerAvatar, openAvatarPicker, avatarDirectory, children }) => (
  <AvatarContext.Provider value={{ playerAvatar, openAvatarPicker, avatarDirectory }}>
    {children}
  </AvatarContext.Provider>
);

export function usePlayerAvatar(): AvatarContextValue {
  return useContext(AvatarContext);
}

/**
 * Compact clickable miniature avatar badge rendered inside every arena's HUD bar
 * (works in normal view AND inside fullscreen mode!).
 */
export const InGameAvatarThumb: React.FC<{
  name: string;
  avatarOverride?: string;
  ringColor?: string;
  isBoss?: boolean;
  clickable?: boolean;
}> = ({ name, avatarOverride, ringColor, isBoss = false, clickable = true }) => {
  const { playerAvatar, openAvatarPicker } = usePlayerAvatar();
  const effectiveAvatar = avatarOverride !== undefined ? avatarOverride : playerAvatar;

  return (
    <PlayerAvatar
      avatar={effectiveAvatar}
      name={name}
      size="sm"
      ringColor={ringColor}
      isBoss={isBoss}
      onClick={clickable && !isBoss ? openAvatarPicker : undefined}
      title={clickable && !isBoss ? 'Нажмите, чтобы сменить аватарку' : name}
    />
  );
};
