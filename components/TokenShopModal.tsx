import React, { useState } from 'react';
import {
  Check,
  Coins,
  Crown,
  Flame,
  History,
  Shield,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../game/soundEngine';
import { TokenLedgerEntry, VisualTheme } from '../types';

export type IgorEffectId =
  | 'neon_storm'
  | 'golden_shield'
  | 'turbo_overdrive'
  | 'boss_crusher';

export interface IgorEffectItem {
  id: IgorEffectId;
  name: string;
  price: number;
  summary: string;
  accent: string;
  badge: string;
}

export const IGOR_EFFECT_CATALOG: IgorEffectItem[] = [
  {
    id: 'neon_storm',
    name: 'Неон-шторм и молнии',
    price: 500,
    summary: 'Электрическая неоновая аура, вспышки молний по краям поля и усиленный визуальный удар в режиме И-И-горь.',
    accent: 'text-cyan-300 border-cyan-500/50 bg-cyan-950/35',
    badge: 'FX · МОЛНИИ',
  },
  {
    id: 'golden_shield',
    name: 'Золотой щит и искры',
    price: 1000,
    summary: 'Золотое свечение кабинета, VIP-окантовка арены и фонтан золотых искр при активации финтов.',
    accent: 'text-amber-300 border-amber-500/50 bg-amber-950/35',
    badge: 'FX · ЗОЛОТО',
  },
  {
    id: 'turbo_overdrive',
    name: 'Турбо-перегрузка плазмы',
    price: 1500,
    summary: 'Красная плазменная пульсация, турбо-сигнал при запуске боя и спецэффект перегрузки энергии.',
    accent: 'text-rose-300 border-rose-500/50 bg-rose-950/35',
    badge: 'FX · ПЛАЗМА',
  },
  {
    id: 'boss_crusher',
    name: 'Анти-чит корона босса',
    price: 2500,
    summary: 'Голографическая корона охотника на И-И-горя, радужный контур арены и элитный статус в бою.',
    accent: 'text-emerald-300 border-emerald-500/50 bg-emerald-950/35',
    badge: 'FX · VIP-КОРОНА',
  },
];

interface TokenPack {
  id: string;
  usd: number;
  tokens: number;
  title: string;
  tagline: string;
  popular?: boolean;
}

const TOKEN_PACKS: TokenPack[] = [
  {
    id: 'pack_10',
    usd: 10,
    tokens: 10000,
    title: '10 000 токенов',
    tagline: 'Базовый курс: $10 = 10к токенов',
    popular: true,
  },
  {
    id: 'pack_20',
    usd: 20,
    tokens: 20000,
    title: '20 000 токенов',
    tagline: 'Двойной стек для крупных ставок',
  },
  {
    id: 'pack_50',
    usd: 50,
    tokens: 50000,
    title: '50 000 токенов',
    tagline: 'Максимум для хайроллеров и всех FX',
  },
];

interface TokenShopModalProps {
  open: boolean;
  initialTab?: 'topup' | 'igor_fx';
  theme: VisualTheme;
  tokens: number;
  ownedEffects: IgorEffectId[];
  activeEffects: IgorEffectId[];
  ledger: TokenLedgerEntry[];
  onClose: () => void;
  onTopUp: (tokensAmount: number, usdAmount: number) => Promise<void>;
  onBuyEffect: (effect: IgorEffectItem) => Promise<boolean>;
  onToggleEffect: (effectId: IgorEffectId) => void;
}

export const TokenShopModal: React.FC<TokenShopModalProps> = ({
  open,
  initialTab = 'topup',
  theme,
  tokens,
  ownedEffects,
  activeEffects,
  ledger,
  onClose,
  onTopUp,
  onBuyEffect,
  onToggleEffect,
}) => {
  const [tab, setTab] = useState<'topup' | 'igor_fx'>(initialTab);
  const [selectedPack, setSelectedPack] = useState<TokenPack>(TOKEN_PACKS[0]);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setTab(initialTab);
      setFeedback(null);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const isAtari = theme === 'atari';

  const handlePurchasePack = async (pack: TokenPack) => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      await onTopUp(pack.tokens, pack.usd);
      soundEngine.unlock();
      soundEngine.playScore(true);
      setFeedback(`Зачислено +${pack.tokens.toLocaleString('ru-RU')} 🪙 ($${pack.usd})!`);
    } finally {
      setBusy(false);
    }
  };

  const handleBuyFx = async (effect: IgorEffectItem) => {
    if (busy) return;
    if (tokens < effect.price) {
      setFeedback(`Не хватает ${(effect.price - tokens).toLocaleString('ru-RU')} 🪙 — докупите пакет $10 = 10 000 токенов!`);
      setTab('topup');
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const ok = await onBuyEffect(effect);
      if (ok) {
        soundEngine.unlock();
        soundEngine.playPowerup();
        setFeedback(`Спецэффект «${effect.name}» куплен и активирован для режима И-И-горь!`);
      }
    } finally {
      setBusy(false);
    }
  };

  const renderFxIcon = (id: IgorEffectId) => {
    switch (id) {
      case 'neon_storm':
        return <Zap className="w-4 h-4" />;
      case 'golden_shield':
        return <Shield className="w-4 h-4" />;
      case 'turbo_overdrive':
        return <Flame className="w-4 h-4" />;
      case 'boss_crusher':
        return <Crown className="w-4 h-4" />;
    }
  };

  return (
    <div className="fixed inset-0 z-[72] bg-black/82 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div
        className={`w-full max-w-2xl rounded-2xl border-2 overflow-hidden shadow-2xl my-auto ${
          isAtari
            ? 'bg-[#17120d] border-amber-500/70 text-[#f5efe6]'
            : 'bg-slate-950 border-cyan-500/50 text-slate-100'
        }`}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-gradient-to-r from-amber-500/15 via-transparent to-rose-500/15">
          <div className="flex items-center gap-3 min-w-0">
            <Coins className="w-6 h-6 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold truncate">
                Банк токенов и спецэффекты И-И-горя
              </h2>
              <div className="text-xs text-amber-300 font-mono-tabular font-semibold">
                Ваш баланс: {tokens.toLocaleString('ru-RU')} 🪙 · Курс: $10 = 10 000 🪙
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
            aria-label="Закрыть магазин"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switch Tabs */}
        <div className="px-5 pt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('topup');
              setFeedback(null);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'topup'
                ? 'bg-amber-500 text-[#14100b]'
                : 'bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <Coins className="w-4 h-4" />
            Докупить токены ($10 = 10к)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('igor_fx');
              setFeedback(null);
            }}
            className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
              tab === 'igor_fx'
                ? 'bg-rose-500 text-white'
                : 'bg-white/5 text-rose-200 hover:bg-rose-500/15'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            Спецэффекты И-И-горя ({ownedEffects.length}/{IGOR_EFFECT_CATALOG.length})
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
          {feedback && (
            <div className="px-4 py-2.5 rounded-xl border border-emerald-400/50 bg-emerald-950/50 text-emerald-200 text-xs sm:text-sm font-semibold">
              {feedback}
            </div>
          )}

          {tab === 'topup' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {TOKEN_PACKS.map((pack) => {
                  const selected = selectedPack.id === pack.id;
                  return (
                    <button
                      key={pack.id}
                      type="button"
                      onClick={() => setSelectedPack(pack)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer relative ${
                        selected
                          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(245,158,11,0.2)]'
                          : 'border-white/15 bg-white/5 hover:border-amber-400/50'
                      }`}
                    >
                      {pack.popular && (
                        <span className="inline-block mb-2 px-2 py-0.5 rounded bg-amber-400 text-[#140d04] text-[10px] font-bold uppercase tracking-wide">
                          $10 = 10к
                        </span>
                      )}
                      <div className="text-lg font-bold font-mono-tabular text-amber-300">
                        +{pack.tokens.toLocaleString('ru-RU')} 🪙
                      </div>
                      <div className="text-2xl font-extrabold text-white font-mono-tabular mt-1">
                        ${pack.usd}
                      </div>
                      <div className="text-[11px] text-slate-300 mt-1.5 leading-snug">
                        {pack.tagline}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-xl border border-amber-500/40 bg-black/35 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="space-y-1 text-center sm:text-left">
                  <div className="text-sm font-bold text-white">
                    Выбран пакет: +{selectedPack.tokens.toLocaleString('ru-RU')} токенов за ${selectedPack.usd}
                  </div>
                  <div className="text-xs text-slate-400 leading-relaxed">
                    Безопасное аркадное демо-пополнение: виртуальные фишки для ставок в зале и спецэффектов И-И-горя зачисляются мгновенно без реального списания денег с карты.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handlePurchasePack(selectedPack)}
                  className="px-5 py-3 rounded-xl bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#140d04] font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {busy
                    ? 'Зачисление...'
                    : `Докупить +${selectedPack.tokens.toLocaleString('ru-RU')} 🪙 ($${selectedPack.usd})`}
                </button>
              </div>

              {/* Recent Ledger */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5" />
                  Последние операции по кошельку
                </div>
                {ledger.length === 0 ? (
                  <div className="text-xs text-slate-400 py-3 px-4 rounded-lg bg-white/5 border border-white/10">
                    Стартовый бонус: 10 000 🪙. Сыграйте онлайн на ставку, запустите симуляцию проигрыша или купите спецэффект И-И-горя!
                  </div>
                ) : (
                  <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-white/[0.03] overflow-hidden">
                    {ledger.slice(0, 6).map((item) => (
                      <div key={item.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-100 truncate">{item.label}</div>
                          <div className="text-[11px] text-slate-400 font-mono-tabular">
                            Остаток: {item.balanceAfter.toLocaleString('ru-RU')} 🪙
                          </div>
                        </div>
                        <span
                          className={`font-mono-tabular font-bold shrink-0 ${
                            item.delta >= 0 ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {item.delta >= 0 ? `+${item.delta.toLocaleString('ru-RU')}` : item.delta.toLocaleString('ru-RU')} 🪙
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Покупайте спецэффекты за свои игровые токены — они украшают и усиливают ваши бои в режиме <strong className="text-rose-300">«И-И-горь»</strong> во всех 8 играх Atari!
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {IGOR_EFFECT_CATALOG.map((fx) => {
                  const owned = ownedEffects.includes(fx.id);
                  const active = activeEffects.includes(fx.id);
                  const canAfford = tokens >= fx.price;
                  return (
                    <div
                      key={fx.id}
                      className={`p-4 rounded-xl border flex flex-col justify-between gap-3 ${fx.accent}`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold flex items-center gap-1.5">
                            {renderFxIcon(fx.id)}
                            {fx.name}
                          </span>
                          <span className="text-[10px] font-mono-tabular px-2 py-0.5 rounded bg-black/40 border border-white/15">
                            {fx.badge}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200/90 leading-relaxed">{fx.summary}</p>
                      </div>

                      {owned ? (
                        <button
                          type="button"
                          onClick={() => onToggleEffect(fx.id)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            active
                              ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                              : 'bg-white/10 text-slate-200 hover:bg-white/20'
                          }`}
                        >
                          <Check className="w-3.5 h-3.5" />
                          {active ? 'Активен в И-И-горе (Выкл)' : 'Куплено · Включить FX'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleBuyFx(fx)}
                          className={`w-full py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            canAfford
                              ? 'bg-amber-400 hover:bg-amber-300 text-[#140d04]'
                              : 'bg-rose-500/25 border border-rose-400/60 text-rose-100 hover:bg-rose-500/40'
                          }`}
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {canAfford
                            ? `Купить за ${fx.price.toLocaleString('ru-RU')} 🪙`
                            : `Нужно ${fx.price.toLocaleString('ru-RU')} 🪙 · Докупить`}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
