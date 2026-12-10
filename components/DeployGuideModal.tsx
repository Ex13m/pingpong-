import React from 'react';
import { X } from 'lucide-react';
import { VisualTheme } from '../types';

interface DeployGuideModalProps {
  open: boolean;
  onClose: () => void;
  theme: VisualTheme;
}

export const DeployGuideModal: React.FC<DeployGuideModalProps> = ({
  open,
  onClose,
  theme,
}) => {
  if (!open) return null;
  const isAtari = theme === 'atari';

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className={`max-w-xl w-full p-6 border space-y-5 ${
          isAtari
            ? 'bg-[#1b1510] border-[#634c34] rounded-xl text-[#f4efe6]'
            : 'bg-slate-900 border-slate-700 rounded-2xl text-slate-100'
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-lg font-bold">
            Публикация на GitHub и Netlify
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Закрыть"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-[#c7bbb0] leading-relaxed">
          Проект уже полностью настроен для статического деплоя через GitHub + Netlify (добавлен файл{' '}
          <span className="font-mono-tabular text-amber-300">netlify.toml</span>). Онлайн-лобби, дуэли 1 на 1 и таблица рекордов работают напрямую через Firebase Firestore без отдельного Node-сервера.
        </p>

        <ol className="space-y-3 text-sm leading-relaxed text-[#e6ddd1]">
          <li>
            <strong className="text-amber-300">1. Загрузите проект в GitHub.</strong>{' '}
            Нажмите экспорт или запушьте репозиторий в ваш GitHub вместе с файлами{' '}
            <span className="font-mono-tabular">netlify.toml</span> и{' '}
            <span className="font-mono-tabular">firebase-applet-config.json</span>.
          </li>
          <li>
            <strong className="text-amber-300">2. Подключите репозиторий в Netlify.</strong>{' '}
            Netlify автоматически возьмёт команду сборки{' '}
            <span className="font-mono-tabular">npm run build</span> и папку{' '}
            <span className="font-mono-tabular">dist</span>.
          </li>
          <li>
            <strong className="text-amber-300">3. Разрешите домен Netlify для Google-входа.</strong>{' '}
            В Firebase Console откройте{' '}
            <span className="font-mono-tabular">Authentication → Settings → Authorized domains</span>{' '}
            и добавьте ваш адрес{' '}
            <span className="font-mono-tabular">ваш-сайт.netlify.app</span>. После этого все игроки на вашем домене смогут входить и играть между собой в одном общем зале!
          </li>
        </ol>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className={`px-5 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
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
