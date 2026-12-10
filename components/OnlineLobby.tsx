import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  Coins,
  Copy,
  Flame,
  Plus,
  RefreshCw,
  Skull,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import { sanitizeRoomCode } from '../services/firebase';
import { MatchRoom, PlayerProfile, ScoreRecord, VisualTheme } from '../types';

interface OnlineLobbyProps {
  theme: VisualTheme;
  user: User | null;
  authReady: boolean;
  callsign: string;
  onCallsignChange: (val: string) => void;
  onSaveCallsign: () => void;
  onSignIn: () => Promise<void>;
  myTokens: number;
  myDesiredStake: number;
  onUpdateMyStake: (stake: number) => Promise<void>;
  onOpenTokenShop: () => void;
  onStartLossSim: (stake?: number) => void;
  onlinePlayers: PlayerProfile[];
  publicRooms: MatchRoom[];
  activeRoom: MatchRoom | null;
  onCreateRoom: (winScore: number, crazyMode: boolean, stake: number) => Promise<void>;
  onJoinRoom: (room: MatchRoom) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
  onCancelWaitingRoom: () => Promise<void>;
  leaderboard: ScoreRecord[];
  loadingLeaderboard: boolean;
  onRefreshLeaderboard: () => void;
  statusMessage: string | null;
  modeView: 'online' | 'leaderboard';
}

const STAKE_PRESETS = [0, 500, 1000, 2500, 5000, 10000];

export const OnlineLobby: React.FC<OnlineLobbyProps> = ({
  theme,
  user,
  authReady,
  callsign,
  onCallsignChange,
  onSaveCallsign,
  onSignIn,
  myTokens,
  myDesiredStake,
  onUpdateMyStake,
  onOpenTokenShop,
  onStartLossSim,
  onlinePlayers,
  publicRooms,
  activeRoom,
  onCreateRoom,
  onJoinRoom,
  onJoinByCode,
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
  const [tableStake, setTableStake] = useState<number>(myDesiredStake || 1000);
  const [listStakeInput, setListStakeInput] = useState<string>(String(myDesiredStake || 1000));
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const surfaceClass = isAtari
    ? 'bg-[#1a1510] border border-[#4a3928] rounded-xl'
    : 'bg-slate-900/80 border border-slate-800 rounded-2xl';

  const mutedText = isAtari ? 'text-[#b5a898]' : 'text-slate-400';

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  if (!authReady) {
    return (
      <div className={`${surfaceClass} p-8 text-center text-sm ${mutedText}`}>
        Подключение к аркадному серверу...
      </div>
    );
  }

  if (!user) {
    return (
      <div className={`${surfaceClass} p-8 max-w-2xl mx-auto text-center space-y-5`}>
        <h2 className={`text-xl font-bold ${isAtari ? 'font-arcade text-amber-300 leading-relaxed' : 'text-white'}`}>
          {modeView === 'leaderboard'
            ? 'Таблица чемпионов Пинг-Понга'
            : 'Онлайн-зал Atari · Игра на кон (10 000 🪙)'}
        </h2>
        <p className={`text-sm leading-relaxed max-w-lg mx-auto ${mutedText}`}>
          Каждый игрок получает <strong className="text-amber-300">10 000 токенов</strong>. В списке игроков вы выставляете свою ставку — кто соглашается, тот играет с вами на этот банк! Докупка: <strong className="text-amber-300">$10 = 10 000 токенов</strong>.
        </p>

        <div className="inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-black/35 border border-amber-500/35 text-xs font-mono-tabular">
          <Coins className="w-4 h-4 text-amber-400" />
          <span>Ваш баланс: <strong className="text-amber-300">{myTokens.toLocaleString('ru-RU')} 🪙</strong></span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            onClick={onOpenTokenShop}
            className="text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
          >
            Докупить 10к ($10)
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => void onSignIn()}
            className={`px-6 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              isAtari
                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            Войти через Google в онлайн-зал
          </button>
          {modeView === 'online' && (
            <button
              type="button"
              onClick={() => onStartLossSim(2500)}
              className="px-5 py-3 text-sm font-semibold rounded-lg border border-rose-500/60 bg-rose-950/50 hover:bg-rose-900/60 text-rose-200 flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Skull className="w-4 h-4" />
              Симуляция онлайн-проигрыша
            </button>
          )}
        </div>
      </div>
    );
  }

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
              Рейтинг, победы в онлайне, победы над боссом И-И-горем и рекорды длинных розыгрышей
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
                      <td className="py-3 px-3 text-right font-mono-tabular">
                        {entry.wins}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-rose-300">
                        {entry.igorWins}
                      </td>
                      <td className="py-3 pl-3 text-right font-mono-tabular">
                        {entry.bestRally}
                      </td>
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

  if (activeRoom && activeRoom.status === 'waiting') {
    const roomStake = activeRoom.stake || 0;
    return (
      <div className={`${surfaceClass} p-8 max-w-xl mx-auto text-center space-y-6`}>
        <h2 className={`text-lg font-bold ${isAtari ? 'font-arcade text-amber-300' : 'text-cyan-300'}`}>
          Стол открыт — ждём соперника
        </h2>
        <p className={`text-sm ${mutedText}`}>
          Любой игрок в списке может согласиться на вашу ставку и войти по кнопке «Согласиться» или коду ниже. Как только соперник войдёт, матч сразу начнётся!
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <div
            className={`inline-flex items-center gap-3 px-6 py-4 rounded-xl border ${
              isAtari ? 'bg-[#110d0a] border-amber-500/50' : 'bg-slate-950 border-cyan-500/40'
            }`}
          >
            <span className="font-arcade text-2xl tracking-widest text-amber-300">
              {activeRoom.roomCode}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCode(activeRoom.roomCode)}
              className="p-2 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
              title="Скопировать код стола"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          <div className="px-5 py-3.5 rounded-xl border border-amber-400/50 bg-amber-500/15 font-mono-tabular">
            <div className="text-[11px] text-amber-200 uppercase">Ставка на кон</div>
            <div className="text-lg font-bold text-amber-300">
              {roomStake > 0 ? `${roomStake.toLocaleString('ru-RU')} 🪙` : 'Без ставки'}
            </div>
            {roomStake > 0 && (
              <div className="text-[11px] text-emerald-300">
                Банк: {(roomStake * 2).toLocaleString('ru-RU')} 🪙
              </div>
            )}
          </div>
        </div>

        <div className={`text-xs ${mutedText}`}>
          Игра до {activeRoom.winScore} очков · {activeRoom.crazyMode ? 'С финтами и супер-ударами' : 'Классические правила'} · В сети: {onlinePlayers.length}
        </div>

        <div>
          <button
            type="button"
            onClick={() => void onCancelWaitingRoom()}
            className="px-5 py-2.5 text-sm font-medium rounded-lg border border-rose-500/50 text-rose-200 hover:bg-rose-950/60 transition-colors cursor-pointer"
          >
            Закрыть стол
          </button>
        </div>
      </div>
    );
  }

  const waitingRooms = publicRooms.filter((r) => r.status === 'waiting');
  const activeMatches = publicRooms.filter((r) => r.status === 'playing');

  const handleSaveListStake = async (newStake: number) => {
    const clean = Math.max(0, Math.min(1000000, Math.round(newStake)));
    if (clean > myTokens) {
      onOpenTokenShop();
      return;
    }
    setBusy(true);
    try {
      setListStakeInput(String(clean));
      setTableStake(clean);
      await onUpdateMyStake(clean);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Token Wallet + Loss Simulation Banner */}
      <div
        className={`${surfaceClass} p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 border-amber-500/40`}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
            <Coins className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <div className="text-xs text-[#c4b6a4]">Ваш банк токенов (старт: 10 000 🪙)</div>
            <div className="text-xl sm:text-2xl font-extrabold font-mono-tabular text-amber-300">
              {myTokens.toLocaleString('ru-RU')} 🪙
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenTokenShop}
            className="px-4 py-2.5 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-300 hover:brightness-110 text-[#140d04] text-xs sm:text-sm font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Докупить 10 000 🪙 ($10)
          </button>
          <button
            type="button"
            onClick={() => onStartLossSim(Math.min(Math.max(1000, myDesiredStake || 2500), Math.max(500, myTokens)))}
            className="px-4 py-2.5 rounded-lg border border-rose-500/60 bg-rose-950/45 hover:bg-rose-900/60 text-rose-200 text-xs sm:text-sm font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Skull className="w-4 h-4" />
            Симуляция проигрыша
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Create / Join Pong Table with Wager Stake */}
        <div className={`${surfaceClass} p-6 lg:col-span-7 flex flex-col justify-between space-y-5`}>
          <div className="space-y-2">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Swords className={`w-5 h-5 ${isAtari ? 'text-amber-400' : 'text-cyan-400'}`} />
              Создать стол на кон (1 на 1)
            </h2>
            <p className={`text-sm ${mutedText}`}>
              Укажите ставку на кон и откройте стол. Соперник, который согласится на эту ставку, играет с вами — победитель забирает весь банк!
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={`text-xs font-medium mr-1 ${mutedText}`}>Ставка на кон:</span>
              {STAKE_PRESETS.map((val) => {
                const disabled = val > myTokens;
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTableStake(val)}
                    className={`px-2.5 py-1 text-xs font-mono-tabular font-bold rounded-md border transition-colors cursor-pointer disabled:opacity-35 ${
                      tableStake === val
                        ? 'bg-amber-500 border-amber-400 text-[#14100b]'
                        : isAtari
                          ? 'border-[#4a3928] text-[#ddd1c2] hover:border-amber-400'
                          : 'border-slate-700 text-slate-300 hover:border-cyan-400'
                    }`}
                  >
                    {val === 0 ? 'Без ставки' : `${val.toLocaleString('ru-RU')} 🪙`}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <select
                    value={winScore}
                    onChange={(e) => setWinScore(Number(e.target.value))}
                    className={`px-3 py-2.5 text-sm rounded-lg border font-mono-tabular ${
                      isAtari
                        ? 'bg-[#120e0b] border-[#4b3a29] text-[#f4efe6]'
                        : 'bg-slate-950 border-slate-700 text-slate-100'
                    }`}
                  >
                    {[5, 7, 11].map((pts) => (
                      <option key={pts} value={pts}>
                        До {pts} очков
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (tableStake > myTokens) {
                        onOpenTokenShop();
                        return;
                      }
                      setBusy(true);
                      try {
                        await onCreateRoom(winScore, crazyMode, tableStake);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className={`flex-1 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      isAtari
                        ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    <Plus className="w-4 h-4" />
                    {tableStake > 0
                      ? `Открыть (${tableStake.toLocaleString('ru-RU')} 🪙)`
                      : 'Создать стол'}
                  </button>
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#cfc5b7] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={crazyMode}
                    onChange={(e) => setCrazyMode(e.target.checked)}
                    className="accent-rose-500"
                  />
                  Включить турбо-кручёные удары в онлайне
                </label>
              </div>

              <div className="space-y-2">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const clean = sanitizeRoomCode(joinCode);
                    if (clean.length < 4 || busy) return;
                    setBusy(true);
                    try {
                      await onJoinByCode(clean);
                    } finally {
                      setBusy(false);
                    }
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(sanitizeRoomCode(e.target.value))}
                    placeholder="Код стола (PG72K9)"
                    maxLength={8}
                    className={`w-full px-3 py-2.5 text-sm rounded-lg border font-mono-tabular uppercase tracking-wider ${
                      isAtari
                        ? 'bg-[#120e0b] border-[#4b3a29] text-[#f4efe6] placeholder:text-[#6f6152]'
                        : 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-600'
                    }`}
                  />
                  <button
                    type="submit"
                    disabled={busy || joinCode.length < 4}
                    className={`px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer disabled:opacity-45 ${
                      isAtari
                        ? 'border-amber-500/60 text-amber-200 hover:bg-amber-500/15'
                        : 'border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/15'
                    }`}
                  >
                    Войти
                  </button>
                </form>
                <div className={`text-[11px] ${mutedText}`}>
                  Банк при ставке {tableStake.toLocaleString('ru-RU')} 🪙: <strong className="text-emerald-300">{(tableStake * 2).toLocaleString('ru-RU')} 🪙</strong>
                </div>
              </div>
            </div>
          </div>

          {statusMessage && (
            <div className="text-xs text-amber-300 font-medium">{statusMessage}</div>
          )}
        </div>

        {/* Arcade Callsign Card */}
        <div className={`${surfaceClass} p-6 lg:col-span-5 flex flex-col justify-between space-y-4`}>
          <div className="space-y-1.5">
            <h3 className="text-base font-bold">Ваш позывной за столом</h3>
            <p className={`text-xs ${mutedText}`}>
              Это имя видят другие игроки в списке ставок и таблице чемпионов. Почта нигде не публикуется.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={callsign}
              maxLength={24}
              onChange={(e) => onCallsignChange(e.target.value)}
              className={`flex-1 px-3 py-2.5 text-sm rounded-lg border ${
                isAtari
                  ? 'bg-[#120e0b] border-[#4b3a29] text-[#f4efe6]'
                  : 'bg-slate-950 border-slate-700 text-slate-100'
              }`}
              placeholder="Ваш ник"
            />
            <button
              type="button"
              onClick={onSaveCallsign}
              className={`px-4 py-2.5 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                isAtari
                  ? 'border-[#5c4732] hover:border-amber-400 text-[#f4efe6]'
                  : 'border-slate-700 hover:border-cyan-400 text-slate-100'
              }`}
            >
              Сохранить
            </button>
          </div>
          <div className={`text-xs ${mutedText}`}>
            В сети: <span className="font-mono-tabular font-semibold text-white">{onlinePlayers.length}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Открытых столов: <span className="font-mono-tabular font-semibold text-white">{waitingRooms.length}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Идёт игр: <span className="font-mono-tabular font-semibold text-white">{activeMatches.length}</span>
          </div>
        </div>
      </div>

      {/* Open Tables & Online Players List WITH STAKES */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${surfaceClass} p-6 lg:col-span-6 space-y-4`}>
          <h3 className="text-base font-bold flex items-center gap-2">
            <Flame className="w-4 h-4 text-amber-400" />
            Открытые столы на кон
          </h3>
          {waitingRooms.length === 0 ? (
            <div className={`py-8 text-sm ${mutedText}`}>
              Сейчас нет ожидающих столов. Нажмите «Открыть» выше или выставьте ставку в списке игроков справа!
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {waitingRooms.map((room) => {
                const isOwn = room.hostUid === user.uid;
                const rStake = room.stake || 0;
                const canAfford = myTokens >= rStake;
                return (
                  <div key={room.roomId} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm flex items-center gap-2 flex-wrap">
                        <span className="truncate">{room.hostName}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-tabular font-bold ${
                            rStake > 0
                              ? 'bg-amber-500/20 border border-amber-400/50 text-amber-300'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {rStake > 0 ? `Кон: ${rStake.toLocaleString('ru-RU')} 🪙` : 'Без ставки'}
                        </span>
                      </div>
                      <div className={`text-xs mt-0.5 font-mono-tabular ${mutedText}`}>
                        Код {room.roomCode} · До {room.winScore} очков · {room.crazyMode ? 'С финтами' : 'Классика'}
                        {rStake > 0 ? ` · Банк ${(rStake * 2).toLocaleString('ru-RU')} 🪙` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isOwn || busy}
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
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 ${
                        !isOwn && !canAfford
                          ? 'bg-rose-500/25 border border-rose-400/60 text-rose-100 hover:bg-rose-500/40'
                          : isAtari
                            ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                            : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      }`}
                    >
                      {isOwn
                        ? 'Ваш стол'
                        : !canAfford
                          ? 'Докупить 🪙'
                          : rStake > 0
                            ? `Согласиться · ${rStake.toLocaleString('ru-RU')} 🪙`
                            : 'Играть 1 на 1'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Player List where you post your stake & rivals agree to play for it! */}
        <div className={`${surfaceClass} p-6 lg:col-span-6 space-y-4`}>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Users className="w-4 h-4 opacity-80" />
              Список игроков и ставки
            </h3>
            <span className="text-[11px] font-mono-tabular text-amber-300">
              Ваша ставка: {myDesiredStake.toLocaleString('ru-RU')} 🪙
            </span>
          </div>

          {/* Inline "Post your stake in the player list" control */}
          <div className="p-3 rounded-xl bg-black/30 border border-white/10 space-y-2">
            <div className={`text-xs ${mutedText}`}>
              Выставьте свою ставку в списке — кто согласится, тот сыграет на эти токены:
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                max={Math.max(0, myTokens)}
                step={100}
                value={listStakeInput}
                onChange={(e) => setListStakeInput(e.target.value)}
                className={`w-32 px-3 py-2 text-sm rounded-lg border font-mono-tabular ${
                  isAtari
                    ? 'bg-[#120e0b] border-[#4b3a29] text-amber-200'
                    : 'bg-slate-950 border-slate-700 text-cyan-200'
                }`}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSaveListStake(Number(listStakeInput) || 0)}
                className="px-3.5 py-2 text-xs font-bold rounded-lg bg-amber-500 hover:bg-amber-400 text-[#14100b] whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                Выставить ставку
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const val = Math.max(0, Math.round(Number(listStakeInput) || 0));
                  if (val > myTokens) {
                    onOpenTokenShop();
                    return;
                  }
                  setBusy(true);
                  try {
                    await onUpdateMyStake(val);
                    await onCreateRoom(winScore, crazyMode, val);
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/15 whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                Ждать вызов
              </button>
            </div>
          </div>

          {onlinePlayers.length === 0 ? (
            <div className={`py-6 text-sm ${mutedText}`}>
              Вы первый в зале. Выставьте ставку и отправьте ссылку другу — или проверьте механику через «Симуляция проигрыша»!
            </div>
          ) : (
            <div className="divide-y divide-white/10 max-h-72 overflow-y-auto pr-1">
              {onlinePlayers.map((p) => {
                const isMe = p.uid === user.uid;
                const playerRoom = waitingRooms.find((r) => r.hostUid === p.uid);
                const offeredStake = playerRoom ? playerRoom.stake : p.desiredStake ?? 0;
                const canAfford = myTokens >= offeredStake;

                return (
                  <div key={p.uid} className="py-3 flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <div className="font-medium flex items-center gap-2 flex-wrap">
                        <span className="truncate">{p.callsign}</span>
                        {isMe && <span className={`text-xs ${mutedText}`}>· Вы</span>}
                        <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-amber-300">
                          На кон: {offeredStake.toLocaleString('ru-RU')} 🪙
                        </span>
                      </div>
                      <div className={`text-xs font-mono-tabular mt-0.5 ${mutedText}`}>
                        Банк: {(p.tokens ?? 10000).toLocaleString('ru-RU')} 🪙 · {p.status === 'in_match' ? 'За столом' : 'В зале'} · Побед: {p.wins}
                      </div>
                    </div>

                    {!isMe && (
                      <button
                        type="button"
                        disabled={busy || (p.status === 'in_match' && !playerRoom)}
                        onClick={async () => {
                          if (!canAfford) {
                            onOpenTokenShop();
                            return;
                          }
                          setBusy(true);
                          try {
                            if (playerRoom) {
                              await onJoinRoom(playerRoom);
                            } else {
                              await onCreateRoom(winScore, crazyMode, offeredStake);
                            }
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-40 ${
                          !canAfford
                            ? 'bg-rose-500/25 border border-rose-400/50 text-rose-100'
                            : playerRoom
                              ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                              : 'border border-amber-400/60 text-amber-200 hover:bg-amber-500/15'
                        }`}
                      >
                        {!canAfford
                          ? 'Докупить 🪙'
                          : playerRoom
                            ? `Согласиться · ${offeredStake.toLocaleString('ru-RU')} 🪙`
                            : `Вызвать · ${offeredStake.toLocaleString('ru-RU')} 🪙`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
