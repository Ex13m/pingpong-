import React, { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  BellRing,
  Check,
  Coins,
  EyeOff,
  Gamepad2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Skull,
  Swords,
  Trash2,
  Trophy,
  Users,
  Wifi,
} from 'lucide-react';
import { checkOnlineConnection } from '../services/firebase';
import {
  ArcadeGameId,
  MatchRoom,
  PlayerProfile,
  ScoreRecord,
  VisualTheme,
} from '../types';

export const GAME_LABELS: Record<ArcadeGameId, string> = {
  squash3d: 'Гипер-Сквош 3D',
  tron: 'Трон-Байки',
  pinball: 'Глитч-Пинбол',
  pong: 'Пинг-Понг 72',
  tanks: 'Танчики',
  bomberman: 'Бомбермен',
  pacman: 'Пакман',
  asteroids: 'Астероиды',
  breakout: 'Арканоид',
  invaders: 'Захватчики',
  snake: 'Змейка',
};

const GAME_OPTIONS: ArcadeGameId[] = [
  'pong',
  'squash3d',
  'tron',
  'pinball',
  'tanks',
  'bomberman',
  'pacman',
  'asteroids',
  'breakout',
  'invaders',
  'snake',
];

const STAKE_PRESETS = [0, 500, 1000, 2500, 5000, 10000];
const MUTED_PLAYERS_KEY = 'atari_arcade_muted_players_v1';

interface OnlineLobbyProps {
  theme: VisualTheme;
  user: User | null;
  authReady: boolean;
  gdprConsent: boolean;
  antiSpamVerified: boolean;
  onAcceptGdprAndAntiSpam: () => void;
  onDeleteGdprData: () => Promise<void>;
  callsign: string;
  onCallsignChange: (val: string) => void;
  onSaveCallsign: () => void;
  onSignIn: () => Promise<void>;
  myTokens: number;
  myDesiredStake: number;
  myDesiredGame: ArcadeGameId;
  onUpdateMyLobbyPrefs: (stake: number, gameId: ArcadeGameId) => Promise<void>;
  onOpenTokenShop: () => void;
  onStartLossSim: (stake?: number) => void;
  onlinePlayers: PlayerProfile[];
  publicRooms: MatchRoom[];
  activeRoom: MatchRoom | null;
  onPublishReadySlot: (
    winScore: number,
    crazyMode: boolean,
    stake: number,
    gameId: ArcadeGameId,
    targetUid?: string
  ) => Promise<void>;
  onJoinRoom: (room: MatchRoom) => Promise<void>;
  onCancelWaitingRoom: () => Promise<void>;
  leaderboard: ScoreRecord[];
  loadingLeaderboard: boolean;
  onRefreshLeaderboard: () => void;
  statusMessage: string | null;
  modeView: 'online' | 'leaderboard';
}

export const OnlineLobby: React.FC<OnlineLobbyProps> = ({
  theme,
  user,
  authReady,
  gdprConsent,
  antiSpamVerified,
  onAcceptGdprAndAntiSpam,
  onDeleteGdprData,
  callsign,
  onCallsignChange,
  onSaveCallsign,
  onSignIn,
  myTokens,
  myDesiredStake,
  myDesiredGame,
  onUpdateMyLobbyPrefs,
  onOpenTokenShop,
  onStartLossSim,
  onlinePlayers,
  publicRooms,
  activeRoom,
  onPublishReadySlot,
  onJoinRoom,
  onCancelWaitingRoom,
  leaderboard,
  loadingLeaderboard,
  onRefreshLeaderboard,
  statusMessage,
  modeView,
}) => {
  const isAtari = theme === 'atari';
  const [winScore, setWinScore] = useState(7);
  const [crazyMode, setCrazyMode] = useState(false);
  const [selectedStake, setSelectedStake] = useState<number>(myDesiredStake || 1000);
  const [customStakeInput, setCustomStakeInput] = useState<string>(String(myDesiredStake || 1000));
  const [selectedGame, setSelectedGame] = useState<ArcadeGameId>(myDesiredGame || 'pong');
  const [gameFilter, setGameFilter] = useState<'all' | ArcadeGameId>('all');
  const [busy, setBusy] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState<number>(0);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [pingResult, setPingResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pinging, setPinging] = useState(false);
  const [gdprCheckbox, setGdprCheckbox] = useState(gdprConsent);
  const [antiSpamChoice, setAntiSpamChoice] = useState<number | null>(antiSpamVerified ? 7 : null);
  const [confirmErase, setConfirmErase] = useState(false);
  const [mutedUids, setMutedUids] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(MUTED_PLAYERS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });

  React.useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    const id = window.setInterval(() => {
      const n = Date.now();
      setNowTick(n);
      if (n >= cooldownUntil) window.clearInterval(id);
    }, 300);
    return () => window.clearInterval(id);
  }, [cooldownUntil]);

  const cooldownSec = Math.max(0, Math.ceil((cooldownUntil - nowTick) / 1000));

  const triggerAntiSpamCooldown = (ms = 3500) => {
    const next = Date.now() + ms;
    setCooldownUntil(next);
    setNowTick(Date.now());
  };

  const toggleMutePlayer = (uid: string) => {
    setMutedUids((prev) => {
      const next = prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid];
      try {
        localStorage.setItem(MUTED_PLAYERS_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const surfaceClass = isAtari
    ? 'bg-[#1a1510]/90 backdrop-blur-md border border-[#4a3928] rounded-xl'
    : 'bg-slate-900/82 backdrop-blur-md border border-slate-800 rounded-2xl';

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';

  const handleCheckServer = async () => {
    setPinging(true);
    try {
      const res = await checkOnlineConnection();
      setPingResult({ ok: res.ok, message: res.message });
    } finally {
      setPinging(false);
    }
  };

  const waitingRooms = useMemo(
    () => publicRooms.filter((r) => r.status === 'waiting'),
    [publicRooms]
  );
  const activeMatches = useMemo(
    () => publicRooms.filter((r) => r.status === 'playing'),
    [publicRooms]
  );

  // Direct challenges sent specifically to me by another player in the list!
  const incomingChallenges = useMemo(
    () =>
      user
        ? waitingRooms.filter((r) => r.targetUid === user.uid && r.hostUid !== user.uid)
        : [],
    [waitingRooms, user]
  );

  const visiblePlayers = useMemo(() => {
    const list = onlinePlayers.filter((p) => !mutedUids.includes(p.uid));
    if (gameFilter === 'all') return list;
    return list.filter((p) => {
      const room = waitingRooms.find((r) => r.hostUid === p.uid);
      const wanted = room ? room.gameId : p.desiredGame;
      return wanted === gameFilter;
    });
  }, [onlinePlayers, mutedUids, gameFilter, waitingRooms]);

  if (!authReady) {
    return (
      <div className={`${surfaceClass} p-8 text-center text-sm ${mutedText}`}>
        Подключение к онлайн-залу...
      </div>
    );
  }

  // Signed-out Gate with GDPR & Anti-Spam transparency
  if (!user) {
    return (
      <div className={`${surfaceClass} p-6 sm:p-8 max-w-2xl mx-auto space-y-5`}>
        <div className="text-center space-y-2.5">
          <h2
            className={`text-lg sm:text-xl font-bold ${
              isAtari ? 'font-arcade text-amber-300 leading-relaxed' : 'text-white'
            }`}
          >
            {modeView === 'leaderboard'
              ? 'Таблица чемпионов Atari'
              : 'Онлайн-список игроков · Без кодов'}
          </h2>
          <p className={`text-sm leading-relaxed max-w-lg mx-auto ${mutedText}`}>
            Заходите в общий список игроков в сети — сразу видно, <strong className="text-white">кто онлайн</strong>, <strong className="text-amber-300">сколько поставил токенов</strong> и <strong className="text-cyan-300">во что хочет играть</strong>. Выбрали любого и сразу играете!
          </p>
        </div>

        {/* Transparent GDPR + Anti-Spam notice before sign-in */}
        <div className="p-4 rounded-xl bg-black/35 border border-emerald-500/35 text-left space-y-2 text-xs">
          <div className="font-bold text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            GDPR и защита от спама
          </div>
          <p className={mutedText}>
            В списке публикуются только ваш игровой ник, выбранная игра и ставка. Почта Google, реальное имя и IP-адрес скрыты. В любой момент можно удалить профиль одной кнопкой по правилам GDPR.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-black/30 border border-amber-500/35 text-xs font-mono-tabular">
          <Coins className="w-4 h-4 text-amber-400" />
          <span>
            Ваш банк: <strong className="text-amber-300">{myTokens.toLocaleString('ru-RU')} 🪙</strong>
          </span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenTokenShop}
            className="text-amber-300 hover:text-amber-200 font-bold underline underline-offset-4 cursor-pointer"
          >
            Посмотреть покупку токенов ($10 = 10к)
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => void onSignIn()}
            className={`min-h-[46px] px-6 py-3 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
              isAtari
                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            Войти в список игроков (Google)
          </button>
          {modeView === 'online' && (
            <>
              <button
                type="button"
                onClick={() => onStartLossSim(2500)}
                className="min-h-[46px] px-4 py-3 text-sm font-semibold rounded-xl border border-rose-500/60 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 flex items-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <Skull className="w-4 h-4" />
                Симуляция проигрыша
              </button>
              <button
                type="button"
                disabled={pinging}
                onClick={() => void handleCheckServer()}
                className="min-h-[46px] px-4 py-3 text-xs sm:text-sm font-medium rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Wifi className="w-4 h-4 text-emerald-400" />
                {pinging ? 'Проверка...' : 'Проверить сервер'}
              </button>
            </>
          )}
        </div>
        {pingResult && (
          <div className={`text-center text-xs font-mono-tabular ${pingResult.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
            {pingResult.message}
          </div>
        )}
        {statusMessage && (
          <div className="text-center text-xs text-amber-300 font-medium">{statusMessage}</div>
        )}
      </div>
    );
  }

  // Leaderboard View
  if (modeView === 'leaderboard') {
    return (
      <div className={`${surfaceClass} p-6 space-y-5`}>
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Trophy className={`w-5 h-5 ${isAtari ? 'text-amber-400' : 'text-cyan-400'}`} />
              Таблица чемпионов
            </h2>
            <p className={`text-xs mt-1 ${mutedText}`}>
              Рейтинг, победы в онлайне, победы над боссом И-И-горем и рекорды длинных серий
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshLeaderboard}
            disabled={loadingLeaderboard}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg border flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              isAtari
                ? 'border-[#5a4530] hover:border-amber-400 text-[#f4efe6]'
                : 'border-slate-700 hover:border-cyan-400 text-slate-200'
            }`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLeaderboard ? 'animate-spin' : ''}`} />
            Обновить
          </button>
        </div>

        {leaderboard.length === 0 ? (
          <div className={`py-10 text-center text-sm ${mutedText}`}>
            Пока нет записей в таблице. Сыграйте матч — ваш результат сохранится автоматически!
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className={`text-xs border-b ${isAtari ? 'border-[#3a2d20] text-[#a89b89]' : 'border-slate-800 text-slate-400'}`}>
                  <th className="py-2.5 pr-3 font-medium">#</th>
                  <th className="py-2.5 px-3 font-medium">Игрок</th>
                  <th className="py-2.5 px-3 font-medium text-right">Рейтинг</th>
                  <th className="py-2.5 px-3 font-medium text-right">Победы</th>
                  <th className="py-2.5 px-3 font-medium text-right">Победы над И-И-горем</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Макс. серия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {leaderboard.map((entry, idx) => {
                  const isMe = entry.uid === user.uid;
                  return (
                    <tr
                      key={entry.uid}
                      className={isMe ? (isAtari ? 'bg-amber-500/10' : 'bg-cyan-500/10') : ''}
                    >
                      <td className="py-3 pr-3 font-mono-tabular font-bold text-amber-400">
                        {idx + 1}
                      </td>
                      <td className="py-3 px-3 font-medium">
                        <span>{entry.callsign}</span>
                        {isMe && <span className={`ml-2 text-xs ${mutedText}`}>· Вы</span>}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-semibold">
                        {entry.rating.toLocaleString('ru-RU')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular">{entry.wins}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-rose-300">
                        {entry.igorWins}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono-tabular">{entry.bestRally}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  // Mandatory 1-Time GDPR + Anti-Spam Gate before showing in public player list
  if (!gdprConsent || !antiSpamVerified) {
    const humanOk = antiSpamChoice === 7;
    return (
      <div className={`${surfaceClass} p-6 sm:p-8 max-w-xl mx-auto space-y-5`}>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-400/50 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-white">
              Вход в список игроков: GDPR и Антиспам
            </h2>
            <p className={`text-xs ${mutedText}`}>
              Быстрое подтверждение 1 раз, чтобы в списке были только реальные игроки без ботов и спама.
            </p>
          </div>
        </div>

        {/* GDPR Notice */}
        <label className="flex items-start gap-3 p-4 rounded-xl bg-black/35 border border-white/10 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={gdprCheckbox}
            onChange={(e) => setGdprCheckbox(e.target.checked)}
            className="mt-1 w-4 h-4 accent-emerald-500 shrink-0"
          />
          <span className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            <strong>Согласие GDPR:</strong> разрешаю показывать в списке игроков только мой позывной, выбранную игру, размер ставки и статистику побед. Мой email не виден другим игрокам; я могу удалить все данные в 1 клик.
          </span>
        </label>

        {/* 1-Tap Anti-Spam Human Check */}
        <div className="p-4 rounded-xl bg-black/35 border border-white/10 space-y-3">
          <div className="text-xs sm:text-sm font-semibold text-white">
            Антиспам-проверка (вы не бот): сколько будет <span className="text-amber-300 font-mono-tabular">4 + 3</span>?
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {[6, 7, 9].map((ans) => (
              <button
                key={ans}
                type="button"
                onClick={() => setAntiSpamChoice(ans)}
                className={`min-h-[44px] py-2 rounded-lg border font-mono-tabular text-sm font-bold transition-colors cursor-pointer ${
                  antiSpamChoice === ans
                    ? ans === 7
                      ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                      : 'bg-rose-500/30 border-rose-400 text-rose-200'
                    : 'bg-white/5 border-white/15 text-slate-200 hover:border-amber-400'
                }`}
              >
                {ans}
              </button>
            ))}
          </div>
          {antiSpamChoice !== null && !humanOk && (
            <div className="text-xs text-rose-300">Неверный ответ — попробуйте ещё раз!</div>
          )}
        </div>

        <button
          type="button"
          disabled={!gdprCheckbox || !humanOk}
          onClick={onAcceptGdprAndAntiSpam}
          className={`w-full min-h-[46px] py-3 rounded-xl font-bold text-sm transition-colors cursor-pointer disabled:opacity-40 ${
            isAtari
              ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          Подтвердить и открыть список игроков
        </button>
      </div>
    );
  }

  const myWaitingRoom = waitingRooms.find((r) => r.hostUid === user.uid) || null;
  const readyCount = waitingRooms.length;

  const handleApplyMySlot = async (stakeVal: number, gameVal: ArcadeGameId) => {
    if (busy || cooldownSec > 0) return;
    const cleanStake = Math.max(0, Math.min(1000000, Math.round(stakeVal)));
    if (cleanStake > myTokens) {
      onOpenTokenShop();
      return;
    }
    setBusy(true);
    try {
      setSelectedStake(cleanStake);
      setCustomStakeInput(String(cleanStake));
      setSelectedGame(gameVal);
      await onUpdateMyLobbyPrefs(cleanStake, gameVal);
      await onPublishReadySlot(winScore, crazyMode, cleanStake, gameVal, '');
      triggerAntiSpamCooldown(3500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Live Network Summary & Wallet Strip */}
      <div className={`${surfaceClass} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4`}>
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Coins className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-[11px] text-[#c4b6a4]">Ваш баланс токенов</div>
              <div className="text-lg sm:text-xl font-extrabold font-mono-tabular text-amber-300">
                {myTokens.toLocaleString('ru-RU')} 🪙
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular">
            <span>
              В сети: <strong className="text-emerald-300">{onlinePlayers.length}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Готовы играть: <strong className="text-amber-300">{readyCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Идёт игр: <strong className="text-cyan-300">{activeMatches.length}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenTokenShop}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#140d04] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Купить токены ($10 = 10к)
          </button>
          <button
            type="button"
            onClick={() =>
              onStartLossSim(
                Math.min(Math.max(1000, myDesiredStake || 2500), Math.max(500, myTokens))
              )
            }
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-rose-500/60 bg-rose-950/45 hover:bg-rose-900/60 text-rose-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Skull className="w-4 h-4" />
            Симуляция проигрыша
          </button>
        </div>
      </div>

      {/* Incoming Direct 1-Click Challenges Banner */}
      {incomingChallenges.length > 0 && (
        <div className="p-4 rounded-xl border-2 border-emerald-400/75 bg-emerald-950/60 space-y-2.5">
          <div className="text-xs sm:text-sm font-bold text-emerald-200 flex items-center gap-2">
            <BellRing className="w-4 h-4 text-emerald-300" />
            Вас вызвали на матч! Нажмите, чтобы сразу начать:
          </div>
          <div className="space-y-2">
            {incomingChallenges.map((room) => {
              const canAfford = myTokens >= (room.stake || 0);
              return (
                <div
                  key={room.roomId}
                  className="p-3 rounded-lg bg-black/35 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="text-xs sm:text-sm">
                    <strong className="text-white">{room.hostName}</strong> зовёт в{' '}
                    <strong className="text-cyan-300">{GAME_LABELS[room.gameId]}</strong> · Ставка:{' '}
                    <strong className="text-amber-300 font-mono-tabular">
                      {room.stake > 0 ? `${room.stake.toLocaleString('ru-RU')} 🪙` : 'Без ставки'}
                    </strong>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (!canAfford) {
                        onOpenTokenShop();
                        return;
                      }
                      setBusy(true);
                      try {
                        await onJoinRoom(room);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    {canAfford ? 'Принять и играть!' : 'Докупить 🪙'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* My Listing Controls: Pick Game + Stake + Publish in List (Zero Codes!) */}
      <div className={`${surfaceClass} p-5 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
              <Swords className={`w-5 h-5 ${isAtari ? 'text-amber-400' : 'text-cyan-400'}`} />
              Ваша заявка в списке игроков
            </h2>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Укажите игру и ставку — вы появитесь в списке ниже. Любой игрок сможет нажать на вас и сразу начать игру без кодов!
            </p>
          </div>
          {myWaitingRoom && (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1">
                <Check className="w-3.5 h-3.5" />
                Вы открыты для игры ({GAME_LABELS[myWaitingRoom.gameId]} ·{' '}
                {myWaitingRoom.stake.toLocaleString('ru-RU')} 🪙)
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onCancelWaitingRoom();
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg border border-rose-500/50 text-rose-200 hover:bg-rose-950/50 text-xs font-semibold cursor-pointer"
              >
                Снять заявку
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Nickname */}
          <div className="md:col-span-3 space-y-1.5">
            <label className={`block text-xs font-medium ${mutedText}`}>Ваш ник (без ссылок)</label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={callsign}
                maxLength={24}
                onChange={(e) => onCallsignChange(e.target.value)}
                className={`w-full px-3 py-2 text-sm rounded-lg border ${
                  isAtari
                    ? 'bg-[#120e0b] border-[#4b3a29] text-[#f4efe6]'
                    : 'bg-slate-950 border-slate-700 text-slate-100'
                }`}
                placeholder="Ваш ник"
              />
              <button
                type="button"
                onClick={onSaveCallsign}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-white/20 hover:border-amber-400 text-white whitespace-nowrap cursor-pointer"
              >
                Ок
              </button>
            </div>
          </div>

          {/* Desired Game */}
          <div className="md:col-span-3 space-y-1.5">
            <label className={`block text-xs font-medium ${mutedText}`}>Во что хотите играть</label>
            <select
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value as ArcadeGameId)}
              className={`w-full px-3 py-2 text-sm rounded-lg border font-medium ${
                isAtari
                  ? 'bg-[#120e0b] border-[#4b3a29] text-amber-200'
                  : 'bg-slate-950 border-slate-700 text-cyan-200'
              }`}
            >
              {GAME_OPTIONS.map((gid) => (
                <option key={gid} value={gid}>
                  {GAME_LABELS[gid]}
                </option>
              ))}
            </select>
          </div>

          {/* Desired Stake */}
          <div className="md:col-span-3 space-y-1.5">
            <label className={`block text-xs font-medium ${mutedText}`}>Ставка на кон (🪙)</label>
            <input
              type="number"
              min={0}
              max={Math.max(0, myTokens)}
              step={100}
              value={customStakeInput}
              onChange={(e) => {
                setCustomStakeInput(e.target.value);
                setSelectedStake(Math.max(0, Math.round(Number(e.target.value) || 0)));
              }}
              className={`w-full px-3 py-2 text-sm rounded-lg border font-mono-tabular ${
                isAtari
                  ? 'bg-[#120e0b] border-[#4b3a29] text-amber-300'
                  : 'bg-slate-950 border-slate-700 text-amber-300'
              }`}
            />
          </div>

          {/* Publish / Ready Button */}
          <div className="md:col-span-3">
            <button
              type="button"
              disabled={busy || cooldownSec > 0}
              onClick={() => void handleApplyMySlot(selectedStake, selectedGame)}
              className={`w-full min-h-[42px] px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                isAtari
                  ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
              }`}
            >
              {cooldownSec > 0
                ? `Антиспам (${cooldownSec}с)...`
                : myWaitingRoom
                  ? 'Обновить мою заявку'
                  : 'Встать в список (Готов!)'}
            </button>
          </div>
        </div>

        {/* Quick Stake Presets + Rules */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {STAKE_PRESETS.map((val) => {
              const disabled = val > myTokens;
              return (
                <button
                  key={val}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setSelectedStake(val);
                    setCustomStakeInput(String(val));
                  }}
                  className={`px-2.5 py-1 text-xs font-mono-tabular font-bold rounded-md border transition-colors cursor-pointer disabled:opacity-35 ${
                    selectedStake === val
                      ? 'bg-amber-500 border-amber-400 text-[#14100b]'
                      : 'border-white/15 text-slate-300 hover:border-amber-400'
                  }`}
                >
                  {val === 0 ? 'Без ставки' : `${val.toLocaleString('ru-RU')} 🪙`}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select
              value={winScore}
              onChange={(e) => setWinScore(Number(e.target.value))}
              className="px-2.5 py-1 rounded-md border border-white/15 bg-black/35 text-slate-200 font-mono-tabular"
            >
              {[5, 7, 11].map((pts) => (
                <option key={pts} value={pts}>
                  До {pts} очков
                </option>
              ))}
            </select>
            <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={crazyMode}
                onChange={(e) => setCrazyMode(e.target.checked)}
                className="accent-rose-500"
              />
              Турбо-финты
            </label>
          </div>
        </div>

        {statusMessage && <div className="text-xs text-amber-300 font-medium">{statusMessage}</div>}
      </div>

      {/* MAIN LIVE PLAYER LIST — PICK ANYONE & PLAY (ZERO CODES!) */}
      <div className={`${surfaceClass} p-5 sm:p-6 space-y-4`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-400" />
              Игроки в сети сейчас ({visiblePlayers.length})
            </h3>
            <p className={`text-xs mt-0.5 ${mutedText}`}>
              Без кодов и паролей: выберите любого соперника, посмотрите его игру и ставку — и нажмите «Играть»!
            </p>
          </div>

          {/* Filter by desired game */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-0.5">
            <button
              type="button"
              onClick={() => setGameFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                gameFilter === 'all'
                  ? 'bg-amber-500 text-[#14100b]'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              Все игры ({onlinePlayers.length})
            </button>
            {(['pong', 'squash3d', 'tanks', 'bomberman'] as ArcadeGameId[]).map((gid) => (
              <button
                key={gid}
                type="button"
                onClick={() => setGameFilter(gid)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  gameFilter === gid
                    ? 'bg-amber-500 text-[#14100b]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {GAME_LABELS[gid]}
              </button>
            ))}
          </div>
        </div>

        {visiblePlayers.length === 0 ? (
          <div className={`py-10 text-center text-sm space-y-2 ${mutedText}`}>
            <div>По выбранному фильтру пока нет игроков.</div>
            <div className="text-xs">
              Нажмите «Встать в список (Готов!)» выше или сбросьте фильтр — как только кто-то зайдёт, он сразу увидит вас!
            </div>
          </div>
        ) : (
          <div className="divide-y divide-white/10">
            {visiblePlayers.map((p) => {
              const isMe = p.uid === user.uid;
              const openRoom = waitingRooms.find((r) => r.hostUid === p.uid);
              const wantedGame: ArcadeGameId = openRoom ? openRoom.gameId : p.desiredGame || 'pong';
              const offeredStake = openRoom ? openRoom.stake : p.desiredStake ?? 0;
              const canAfford = myTokens >= offeredStake;
              const inLiveMatch = p.status === 'in_match' && !openRoom;

              return (
                <div
                  key={p.uid}
                  className={`py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    isMe ? 'bg-white/[0.03] -mx-3 px-3 rounded-lg' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                      <span className="font-bold text-white truncate">{p.callsign}</span>
                      {isMe && <span className={`text-xs ${mutedText}`}>· Вы</span>}
                      <span aria-hidden="true" className="opacity-40">·</span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-300">
                        <Gamepad2 className="w-3.5 h-3.5" />
                        Хочет: {GAME_LABELS[wantedGame]}
                      </span>
                      <span aria-hidden="true" className="opacity-40">·</span>
                      <span className="text-xs font-mono-tabular font-bold text-amber-300">
                        {offeredStake > 0
                          ? `Ставка: ${offeredStake.toLocaleString('ru-RU')} 🪙`
                          : 'Без ставки'}
                      </span>
                    </div>
                    <div className={`text-xs font-mono-tabular flex flex-wrap items-center gap-x-2 gap-y-0.5 ${mutedText}`}>
                      <span>
                        Статус:{' '}
                        <strong
                          className={
                            openRoom
                              ? 'text-emerald-300'
                              : inLiveMatch
                                ? 'text-rose-300'
                                : 'text-slate-200'
                          }
                        >
                          {openRoom ? 'Готов к игре' : inLiveMatch ? 'Сейчас в матче' : 'В зале'}
                        </strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Банк: {(p.tokens ?? 10000).toLocaleString('ru-RU')} 🪙</span>
                      <span aria-hidden="true">·</span>
                      <span>Побед: {p.wins}</span>
                      {offeredStake > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-300">
                            Банк матча: {(offeredStake * 2).toLocaleString('ru-RU')} 🪙
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {!isMe && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy || inLiveMatch || cooldownSec > 0}
                        onClick={async () => {
                          if (!canAfford) {
                            onOpenTokenShop();
                            return;
                          }
                          setBusy(true);
                          try {
                            if (openRoom) {
                              await onJoinRoom(openRoom);
                            } else {
                              await onPublishReadySlot(
                                winScore,
                                crazyMode,
                                offeredStake,
                                wantedGame,
                                p.uid
                              );
                              triggerAntiSpamCooldown(3500);
                            }
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className={`min-h-[42px] px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 ${
                          !canAfford
                            ? 'bg-rose-500/25 border border-rose-400/60 text-rose-100 hover:bg-rose-500/40'
                            : openRoom
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : isAtari
                                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                        }`}
                      >
                        {!canAfford
                          ? 'Докупить 🪙'
                          : inLiveMatch
                            ? 'Идёт матч'
                            : openRoom
                              ? offeredStake > 0
                                ? `Играть · ${offeredStake.toLocaleString('ru-RU')} 🪙`
                                : 'Играть сейчас'
                              : offeredStake > 0
                                ? `Вызвать · ${offeredStake.toLocaleString('ru-RU')} 🪙`
                                : 'Вызвать на игру'}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleMutePlayer(p.uid)}
                        title="Антиспам: скрыть игрока из списка"
                        aria-label={`Скрыть игрока ${p.callsign}`}
                        className="min-h-[42px] w-10 rounded-lg border border-white/10 bg-white/5 hover:border-rose-400/60 hover:text-rose-300 text-slate-400 flex items-center justify-center cursor-pointer"
                      >
                        <EyeOff className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* GDPR & Anti-Spam Control Footer */}
      <div
        className={`${surfaceClass} p-4 flex flex-wrap items-center justify-between gap-3 text-xs`}
      >
        <div className="flex flex-wrap items-center gap-2.5 text-slate-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>GDPR-защита активна (email скрыт) · Антиспам-фильтр включён</span>
          {mutedUids.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMutedUids([]);
                try {
                  localStorage.removeItem(MUTED_PLAYERS_KEY);
                } catch {
                  // Ignore
                }
              }}
              className="underline underline-offset-4 text-amber-300 hover:text-amber-200 cursor-pointer"
            >
              Показать скрытых ({mutedUids.length})
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={pinging}
            onClick={() => void handleCheckServer()}
            className="px-3 py-1.5 rounded-lg border border-white/15 hover:border-emerald-400 text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <Wifi className="w-3.5 h-3.5 text-emerald-400" />
            {pinging ? 'Проверка...' : pingResult ? pingResult.message : 'Проверить сервер'}
          </button>

          {!confirmErase ? (
            <button
              type="button"
              onClick={() => setConfirmErase(true)}
              className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-300 hover:bg-rose-950/50 flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Удалить мои данные (GDPR)
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onDeleteGdprData();
                  } finally {
                    setBusy(false);
                    setConfirmErase(false);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-500 text-white font-bold cursor-pointer"
              >
                Подтвердить удаление
              </button>
              <button
                type="button"
                onClick={() => setConfirmErase(false)}
                className="px-2.5 py-1.5 rounded-lg border border-white/20 text-slate-300 cursor-pointer"
              >
                Отмена
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
