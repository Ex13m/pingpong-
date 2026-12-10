import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Copy, Plus, RefreshCw, Swords, Trophy, Users } from 'lucide-react';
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
  onlinePlayers: PlayerProfile[];
  publicRooms: MatchRoom[];
  activeRoom: MatchRoom | null;
  onCreateRoom: (winScore: number, crazyMode: boolean) => Promise<void>;
  onJoinRoom: (room: MatchRoom) => Promise<void>;
  onJoinByCode: (code: string) => Promise<void>;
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
  callsign,
  onCallsignChange,
  onSaveCallsign,
  onSignIn,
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
            : 'Онлайн-зал Atari Pong'}
        </h2>
        <p className={`text-sm leading-relaxed max-w-lg mx-auto ${mutedText}`}>
          Войдите через Google, чтобы видеть всех игроков онлайн, открывать столы для дуэли 1 на 1 и записывать свои победы в общую таблицу. Игра против ИИ, режим «И-И-горь» и игра вдвоём за одним ПК доступны сразу без входа.
        </p>
        <div className="pt-1">
          <button
            type="button"
            onClick={() => void onSignIn()}
            className={`px-6 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              isAtari
                ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
            }`}
          >
            Войти через Google
          </button>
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
    return (
      <div className={`${surfaceClass} p-8 max-w-xl mx-auto text-center space-y-6`}>
        <h2 className={`text-lg font-bold ${isAtari ? 'font-arcade text-amber-300' : 'text-cyan-300'}`}>
          Стол открыт — ждём соперника
        </h2>
        <p className={`text-sm ${mutedText}`}>
          Любой игрок в зале может нажать «Играть 1 на 1» рядом с вашим столом или ввести код ниже. Как только соперник войдёт, матч сразу начнётся!
        </p>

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

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Create / Join Pong Table */}
        <div className={`${surfaceClass} p-6 lg:col-span-7 flex flex-col justify-between space-y-5`}>
          <div className="space-y-2">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Swords className={`w-5 h-5 ${isAtari ? 'text-amber-400' : 'text-cyan-400'}`} />
              Онлайн-столы Пинг-Понга (1 на 1)
            </h2>
            <p className={`text-sm ${mutedText}`}>
              Создайте открытый стол или подключитесь к сопернику по коду. Хост играет левой ракеткой, гость — правой, синхронизация идёт в реальном времени через Firebase.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2.5">
              <label className={`block text-xs font-medium ${mutedText}`}>
                Настройки нового стола
              </label>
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
                    setBusy(true);
                    try {
                      await onCreateRoom(winScore, crazyMode);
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
                  Создать стол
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

            <div className="space-y-2.5">
              <label className={`block text-xs font-medium ${mutedText}`}>
                Войти по коду стола
              </label>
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
                  placeholder="PG72K9"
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
              Это имя видят другие игроки в зале и таблице чемпионов. Почта нигде не публикуется.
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
            Свободных столов: <span className="font-mono-tabular font-semibold text-white">{waitingRooms.length}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            Идёт игр: <span className="font-mono-tabular font-semibold text-white">{activeMatches.length}</span>
          </div>
        </div>
      </div>

      {/* Open Tables & Online Players */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className={`${surfaceClass} p-6 lg:col-span-7 space-y-4`}>
          <h3 className="text-base font-bold">Открытые столы</h3>
          {waitingRooms.length === 0 ? (
            <div className={`py-8 text-sm ${mutedText}`}>
              Сейчас нет ожидающих столов. Нажмите «Создать стол» выше — ваша игра сразу появится у всех подключённых игроков.
            </div>
          ) : (
            <div className="divide-y divide-white/10">
              {waitingRooms.map((room) => {
                const isOwn = room.hostUid === user.uid;
                return (
                  <div key={room.roomId} className="py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm truncate">{room.hostName}</div>
                      <div className={`text-xs mt-0.5 font-mono-tabular ${mutedText}`}>
                        Код {room.roomCode} · До {room.winScore} очков · {room.crazyMode ? 'С финтами' : 'Классика'}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isOwn || busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          await onJoinRoom(room);
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 ${
                        isAtari
                          ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                          : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                      }`}
                    >
                      {isOwn ? 'Ваш стол' : 'Играть 1 на 1'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className={`${surfaceClass} p-6 lg:col-span-5 space-y-4`}>
          <h3 className="text-base font-bold flex items-center gap-2">
            <Users className="w-4 h-4 opacity-80" />
            Игроки в зале
          </h3>
          {onlinePlayers.length === 0 ? (
            <div className={`py-8 text-sm ${mutedText}`}>
              Вы первый в зале. Отправьте ссылку другу — и сыграйте прямо сейчас!
            </div>
          ) : (
            <div className="divide-y divide-white/10 max-h-72 overflow-y-auto pr-1">
              {onlinePlayers.map((p) => (
                <div key={p.uid} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {p.callsign}
                      {p.uid === user.uid && <span className={`ml-1.5 text-xs ${mutedText}`}>· Вы</span>}
                    </div>
                    <div className={`text-xs font-mono-tabular ${mutedText}`}>
                      {p.status === 'in_match' ? 'За столом' : 'В зале'} · Побед: {p.wins} · Макс. серия: {p.bestRally}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
