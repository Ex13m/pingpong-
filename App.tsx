import React, { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { LogOut, Rocket } from 'lucide-react';
import { AudioDeck } from './components/AudioDeck';
import { BombermanArena } from './components/BombermanArena';
import { BreakoutArena } from './components/BreakoutArena';
import { DeployGuideModal } from './components/DeployGuideModal';
import { GameSelector } from './components/GameSelector';
import { InvadersArena } from './components/InvadersArena';
import { OnlineLobby } from './components/OnlineLobby';
import { PongArena } from './components/PongArena';
import { TanksArena } from './components/TanksArena';
import { generateModernDesign } from './game/modernThemes';
import { soundEngine } from './game/soundEngine';
import marqueeImageUrl from './src/assets/images/atari_pong_marquee_1796858787721.jpg';
import {
  auth,
  cancelWaitingRoom,
  createPongRoom,
  fetchLeaderboard,
  findWaitingRoomByCode,
  forfeitGuestPongRoom,
  joinPongRoom,
  pushGuestPaddleY,
  pushHostPongState,
  sanitizeCallsign,
  signInWithGoogle,
  signOutUser,
  submitPongScore,
  subscribeOnlinePlayers,
  subscribePublicRooms,
  subscribeRoom,
  upsertPlayerPresence,
} from './services/firebase';
import {
  ArcadeGameId,
  BallEffect,
  CpuDifficulty,
  GameMode,
  MatchRoom,
  ModernDesignConfig,
  MusicTrack,
  PlayerProfile,
  ScoreRecord,
  VisualTheme,
} from './types';

type NavTab = 'cpu' | 'iigor' | 'local2p' | 'online' | 'leaderboard';

const LOCAL_BEST_RALLY_KEY = 'atari_pong_72_best_rally';
const MARQUEE_IMAGE_PATH = marqueeImageUrl;

const App: React.FC = () => {
  // Visual & Audio Preferences
  const [theme, setTheme] = useState<VisualTheme>('atari');
  const [modernDesign, setModernDesign] = useState<ModernDesignConfig>(() => generateModernDesign());
  const [track, setTrack] = useState<MusicTrack>('arcade72');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [crtScanlines, setCrtScanlines] = useState(true);

  const regenerateModernDesign = useCallback(() => {
    setModernDesign((prev) => generateModernDesign(prev.signature));
  }, []);

  const handleThemeChange = useCallback((nextTheme: VisualTheme) => {
    setTheme(nextTheme);
    setCrtScanlines(nextTheme === 'atari');
    if (nextTheme === 'modern') {
      setModernDesign((prev) => generateModernDesign(prev.signature));
    }
  }, []);

  // Navigation & Match Setup
  const [selectedGame, setSelectedGame] = useState<ArcadeGameId>('tanks');
  const [activeTab, setActiveTab] = useState<NavTab>('cpu');
  const [winScore, setWinScore] = useState(5);
  const [cpuDifficulty, setCpuDifficulty] = useState<CpuDifficulty>('pro');
  const [deployModalOpen, setDeployModalOpen] = useState(false);
  const [marqueeFailed, setMarqueeFailed] = useState(false);

  // Local best rally
  const [localBestRally, setLocalBestRally] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_BEST_RALLY_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });

  // Firebase Auth & Multiplayer State
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [callsign, setCallsign] = useState('PONG72');
  const [onlinePlayers, setOnlinePlayers] = useState<PlayerProfile[]>([]);
  const [publicRooms, setPublicRooms] = useState<MatchRoom[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [activeRoom, setActiveRoom] = useState<MatchRoom | null>(null);
  const [leaderboard, setLeaderboard] = useState<ScoreRecord[]>([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [lobbyMessage, setLobbyMessage] = useState<string | null>(null);

  // Sync SoundEngine
  useEffect(() => {
    soundEngine.setTheme(theme);
  }, [theme]);

  useEffect(() => {
    soundEngine.setTrack(track);
  }, [track]);

  useEffect(() => {
    soundEngine.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    soundEngine.setMusicEnabled(musicEnabled);
  }, [musicEnabled]);

  useEffect(() => {
    soundEngine.setSfxEnabled(sfxEnabled);
  }, [sfxEnabled]);

  // Global Mute Hotkey (M)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'KeyM') {
        setMuted((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        const defaultName = sanitizeCallsign(firebaseUser.displayName, 'PLAYER72');
        setCallsign((prev) => (prev === 'PONG72' ? defaultName : prev));
      } else {
        setOnlinePlayers([]);
        setPublicRooms([]);
        setActiveRoomId(null);
        setActiveRoom(null);
      }
    });
    return unsub;
  }, []);

  // Live online presence & rooms listeners
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !user || !uid) return;

    const initialName = sanitizeCallsign(user.displayName, 'PLAYER72');
    void upsertPlayerPresence(user, initialName, activeRoomId ? 'in_match' : 'lobby', activeRoomId || '');

    const heartbeatId = window.setInterval(() => {
      void upsertPlayerPresence(
        user,
        sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
        activeRoomId ? 'in_match' : 'lobby',
        activeRoomId || ''
      );
    }, 45000);

    const unsubPlayers = subscribeOnlinePlayers(setOnlinePlayers);
    const unsubRooms = subscribePublicRooms(setPublicRooms);

    return () => {
      window.clearInterval(heartbeatId);
      unsubPlayers();
      unsubRooms();
    };
  }, [authReady, user, uid, activeRoomId]);

  // Active room listener
  useEffect(() => {
    if (!authReady || !uid || !activeRoomId) {
      setActiveRoom(null);
      return;
    }
    const unsub = subscribeRoom(activeRoomId, (room) => {
      setActiveRoom(room);
      if (!room) setActiveRoomId(null);
    });
    return unsub;
  }, [authReady, uid, activeRoomId]);

  // Leaderboard loader
  const loadLeaderboard = useCallback(async () => {
    if (!authReady || !uid) return;
    setLoadingLeaderboard(true);
    try {
      const entries = await fetchLeaderboard();
      setLeaderboard(entries);
    } catch {
      // Logged in firebase service
    } finally {
      setLoadingLeaderboard(false);
    }
  }, [authReady, uid]);

  useEffect(() => {
    if (activeTab === 'leaderboard' && authReady && uid) {
      void loadLeaderboard();
    }
  }, [activeTab, authReady, uid, loadLeaderboard]);

  const handleSignIn = async () => {
    setLobbyMessage(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('unauthorized-domain')) {
        setLobbyMessage('Добавьте этот домен в Firebase Authorized Domains (см. инструкцию GitHub/Netlify).');
      } else {
        setLobbyMessage('Не удалось войти через Google. Попробуйте ещё раз.');
      }
    }
  };

  const handleSignOut = async () => {
    if (activeRoomId && activeRoom?.status === 'waiting') {
      try {
        await cancelWaitingRoom(activeRoomId);
      } catch {
        // Ignore cleanup error
      }
    }
    setActiveRoomId(null);
    setActiveRoom(null);
    await signOutUser();
  };

  const handleSaveCallsign = async () => {
    if (!user) return;
    const clean = sanitizeCallsign(callsign, 'PLAYER72');
    setCallsign(clean);
    await upsertPlayerPresence(user, clean, activeRoomId ? 'in_match' : 'lobby', activeRoomId || '');
    setLobbyMessage(`Позывной «${clean}» сохранён.`);
  };

  const handleCreateRoom = async (targetScore: number, crazy: boolean) => {
    if (!user) return;
    setLobbyMessage(null);
    const created = await createPongRoom(user, callsign, targetScore, crazy);
    setActiveRoomId(created.roomId);
    setActiveRoom(created);
    await upsertPlayerPresence(user, callsign, 'in_match', created.roomId);
  };

  const handleJoinRoom = async (room: MatchRoom) => {
    if (!user || room.hostUid === user.uid) return;
    setLobbyMessage(null);
    await joinPongRoom(room.roomId, user, callsign);
    setActiveRoomId(room.roomId);
    await upsertPlayerPresence(user, callsign, 'in_match', room.roomId);
  };

  const handleJoinByCode = async (code: string) => {
    if (!user) return;
    setLobbyMessage(null);
    const found = await findWaitingRoomByCode(code);
    if (!found) {
      setLobbyMessage(`Стол с кодом ${code} не найден или игра уже идёт.`);
      return;
    }
    if (found.hostUid === user.uid) {
      setLobbyMessage('Нельзя подключиться к собственному столу.');
      return;
    }
    await handleJoinRoom(found);
  };

  const handleCancelWaitingRoom = async () => {
    if (!activeRoomId || !user) return;
    await cancelWaitingRoom(activeRoomId);
    setActiveRoomId(null);
    setActiveRoom(null);
    await upsertPlayerPresence(user, callsign, 'lobby', '');
  };

  const handleSyncHostState = useCallback(
    (state: {
      hostY: number;
      ballX: number;
      ballY: number;
      ballVx: number;
      ballVy: number;
      hostScore: number;
      guestScore: number;
      rally: number;
      ballEffect: BallEffect;
      winnerUid?: string;
    }) => {
      if (!activeRoom) return;
      void pushHostPongState(activeRoom.roomId, state);
    },
    [activeRoom]
  );

  const handleSyncGuestPaddle = useCallback(
    (guestY: number) => {
      if (!activeRoom) return;
      void pushGuestPaddleY(activeRoom.roomId, guestY);
    },
    [activeRoom]
  );

  const handleForfeitOnline = useCallback(
    (guestY: number) => {
      if (!activeRoom) return;
      void forfeitGuestPongRoom(activeRoom.roomId, activeRoom.hostUid, guestY);
    },
    [activeRoom]
  );

  const handleRecordResult = useCallback(
    (result: {
      mode: GameMode;
      cpuDifficulty: CpuDifficulty;
      won: boolean;
      maxRally: number;
      playerScore: number;
      opponentScore: number;
    }) => {
      if (result.maxRally > localBestRally) {
        setLocalBestRally(result.maxRally);
        try {
          localStorage.setItem(LOCAL_BEST_RALLY_KEY, String(result.maxRally));
        } catch {
          // Ignore storage error
        }
      }
      if (user) {
        const beatIgor = result.mode === 'cpu' && result.cpuDifficulty === 'iigor' && result.won;
        const ratingDelta = result.won
          ? beatIgor
            ? 250
            : result.mode === 'online'
              ? 180
              : 100
          : 20 + result.maxRally * 2;

        void submitPongScore(user, callsign, {
          ratingDelta,
          won: result.won,
          beatIgor,
          rally: result.maxRally,
        });
        void upsertPlayerPresence(
          user,
          callsign,
          activeRoomId ? 'in_match' : 'lobby',
          activeRoomId || '',
          {
            win: result.mode === 'online' && result.won,
            loss: result.mode === 'online' && !result.won,
            rally: result.maxRally,
          }
        );
      }
    },
    [localBestRally, user, callsign, activeRoomId]
  );

  const handleExitOnlineMatch = async () => {
    setActiveRoomId(null);
    setActiveRoom(null);
    if (user) {
      await upsertPlayerPresence(user, callsign, 'lobby', '');
    }
  };

  const isAtari = theme === 'atari';
  const isIgorTab = activeTab === 'iigor' || (activeTab === 'cpu' && cpuDifficulty === 'iigor');
  const isOnlineMatchActive = Boolean(
    activeTab === 'online' &&
      activeRoom &&
      (activeRoom.status === 'playing' || activeRoom.status === 'finished')
  );

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isAtari ? 'bg-[#120f0c] text-[#f4efe6]' : 'text-slate-100'
      }`}
      style={!isAtari ? { background: modernDesign.pageBgGradient } : undefined}
    >
      {/* Top Bar Contract: 3 zones — Wordmark | 5 Single-line Nav Links | 1 Primary Action */}
      <header
        className={`w-full border-b px-4 md:px-8 py-3.5 transition-colors ${
          isAtari
            ? 'bg-[#17120e] border-[#3d2e20]'
            : 'bg-black/55 backdrop-blur-md'
        }`}
        style={!isAtari ? { borderColor: modernDesign.cabinetBorder } : undefined}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveTab('cpu');
              if (cpuDifficulty === 'iigor') setCpuDifficulty('pro');
            }}
            className={`text-sm md:text-base font-bold tracking-tight whitespace-nowrap shrink-0 cursor-pointer ${
              isAtari ? 'font-arcade text-amber-400' : ''
            }`}
            style={!isAtari ? { color: modernDesign.accentHex } : undefined}
          >
            ATARI ARCADE 72
          </button>

          <nav className="flex items-center gap-4 md:gap-7 overflow-x-auto">
            {(
              [
                { id: 'cpu', label: 'Против ИИ' },
                { id: 'iigor', label: 'И-И-горь' },
                { id: 'local2p', label: 'На двоих' },
                { id: 'online', label: 'Онлайн 1 на 1' },
                { id: 'leaderboard', label: 'Рекорды' },
              ] as Array<{ id: NavTab; label: string }>
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (item.id === 'iigor') {
                      setCpuDifficulty('iigor');
                      soundEngine.unlock();
                      soundEngine.playIgorWarning();
                    } else if (item.id === 'cpu' && cpuDifficulty === 'iigor') {
                      setCpuDifficulty('pro');
                    }
                  }}
                  className={`text-sm font-medium pb-0.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? item.id === 'iigor'
                        ? 'border-rose-400 text-rose-300 font-bold'
                        : isAtari
                          ? 'border-amber-400 text-amber-300'
                          : 'border-cyan-400 text-cyan-300'
                      : item.id === 'iigor'
                        ? 'border-transparent text-rose-300/80 hover:text-rose-200'
                        : 'border-transparent text-[#b8ab9b] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            {user ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAtari
                    ? 'border-[#57422e] text-[#f4efe6] hover:border-amber-400'
                    : 'border-slate-700 text-slate-200 hover:border-cyan-400'
                }`}
                title="Выйти из аккаунта"
              >
                <span className="max-w-[110px] truncate">{callsign}</span>
                <LogOut className="w-3.5 h-3.5 opacity-75" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignIn()}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAtari
                    ? 'bg-amber-500 hover:bg-amber-400 text-[#14100b]'
                    : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                }`}
              >
                Войти в онлайн
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-5 space-y-5">
        <div className="space-y-4">
          {!isOnlineMatchActive && (
            <div
              className={`relative overflow-hidden border ${
                isIgorTab
                  ? 'border-rose-500/60 rounded-xl'
                  : isAtari
                    ? 'border-[#5a422b] rounded-xl'
                    : 'border-slate-800 rounded-2xl'
              }`}
            >
              <div className="relative h-28 md:h-36 w-full">
                {!marqueeFailed ? (
                  <img
                    src={MARQUEE_IMAGE_PATH}
                    alt="Аркадный автомат Atari Pong 1972"
                    referrerPolicy="no-referrer"
                    onError={() => setMarqueeFailed(true)}
                    className="w-full h-full object-cover object-center"
                  />
                ) : (
                  <div className="w-full h-full atari-woodgrain" />
                )}
                <div
                  className={`absolute inset-0 ${
                    isIgorTab
                      ? 'bg-gradient-to-r from-[#1d0a11]/94 via-[#1d0a11]/75 to-rose-950/35'
                      : isAtari
                        ? 'bg-gradient-to-r from-[#120e0b]/92 via-[#120e0b]/70 to-[#120e0b]/35'
                        : 'bg-gradient-to-r from-slate-950/92 via-slate-950/72 to-cyan-950/35'
                  }`}
                />
                <div className="absolute inset-0 px-6 flex flex-col justify-center gap-1.5">
                  <h1
                    className={`text-lg md:text-2xl font-bold max-w-2xl text-balance ${
                      isIgorTab
                        ? 'font-arcade text-rose-400 leading-snug'
                        : isAtari
                          ? 'font-arcade text-amber-300 leading-snug'
                          : 'text-white'
                    }`}
                  >
                    {isIgorTab
                      ? 'РЕЖИМ И-И-ГОРЬ: ПЕРЕХВАТЫ, ЧИТЫ И ФИНТЫ'
                      : isAtari
                        ? 'ATARI ARCADE — КОЛЛЕКЦИЯ 1972–1983'
                        : `СУПЕР МОДЕРН · ${modernDesign.name.toUpperCase()}`}
                  </h1>
                  <div className="text-xs md:text-sm text-[#ddd3c6] flex flex-wrap items-center gap-2">
                    <span>
                      {isAtari
                        ? 'Танчики, Бомбермен, Пинг-Понг, Арканоид и Захватчики'
                        : `Арена: ${modernDesign.subtitle}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Против ИИ, режим И-И-горь, На двоих и Онлайн</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-amber-300">
                      Рекорд серии: {localBestRally}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Theme + Music + SFX + CRT + Mute Deck */}
          <AudioDeck
            theme={theme}
            onThemeChange={handleThemeChange}
            modernDesign={modernDesign}
            onRegenerateModernDesign={regenerateModernDesign}
            track={track}
            onTrackChange={setTrack}
            muted={muted}
            onToggleMute={() => setMuted((v) => !v)}
            musicEnabled={musicEnabled}
            onToggleMusic={() => setMusicEnabled((v) => !v)}
            sfxEnabled={sfxEnabled}
            onToggleSfx={() => setSfxEnabled((v) => !v)}
            crtScanlines={crtScanlines}
            onToggleCrt={() => setCrtScanlines((v) => !v)}
          />
        </div>

        {/* 5-Game Atari Cartridge Selector + Match Settings */}
        {(activeTab === 'cpu' || activeTab === 'iigor' || activeTab === 'local2p') && (
          <div className="space-y-4">
            <GameSelector
              selectedGame={selectedGame}
              onSelectGame={(g) => {
                soundEngine.stopMusic();
                setSelectedGame(g);
                if (theme === 'modern') regenerateModernDesign();
              }}
              theme={theme}
              modernDesign={modernDesign}
              isIgorMode={isIgorTab}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              {(selectedGame === 'pong' || selectedGame === 'tanks' || selectedGame === 'bomberman') ? (
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs text-[#b5a898] font-medium">Игра до побед:</span>
                  <div className="inline-flex items-center gap-1">
                    {[3, 5, 7].map((pts) => (
                      <button
                        key={pts}
                        type="button"
                        onClick={() => setWinScore(pts)}
                        className={`px-3 py-1 text-xs font-mono-tabular font-semibold rounded-md border transition-colors cursor-pointer ${
                          winScore === pts
                            ? isAtari
                              ? 'bg-amber-500 border-amber-400 text-[#14100b]'
                              : 'bg-cyan-500 border-cyan-400 text-slate-950'
                            : isAtari
                              ? 'border-[#4a3928] text-[#cfc5b7] hover:border-amber-400'
                              : 'border-slate-700 text-slate-300 hover:border-cyan-400'
                        }`}
                      >
                        {pts}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#b5a898]">
                  Уровни и скорость ускоряются автоматически по ходу игры
                </div>
              )}

              {(activeTab === 'cpu' || activeTab === 'iigor') && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-[#b5a898] font-medium">Сложность:</span>
                  <div
                    className={`inline-flex items-center p-1 rounded-lg ${
                      isAtari
                        ? 'bg-[#17120e] border border-[#3e3022]'
                        : 'bg-slate-900 border border-slate-800'
                    }`}
                  >
                    {(
                      [
                        { id: 'easy', label: 'Новичок' },
                        { id: 'pro', label: 'Аркадный' },
                        { id: 'master', label: 'Мастер' },
                        { id: 'iigor', label: 'И-И-горь' },
                      ] as Array<{ id: CpuDifficulty; label: string }>
                    ).map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          setCpuDifficulty(d.id);
                          setActiveTab(d.id === 'iigor' ? 'iigor' : 'cpu');
                          if (d.id === 'iigor') {
                            soundEngine.unlock();
                            soundEngine.playIgorWarning();
                          }
                        }}
                        className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                          cpuDifficulty === d.id
                            ? d.id === 'iigor'
                              ? 'bg-rose-500 text-white'
                              : isAtari
                                ? 'bg-amber-500 text-[#14100b]'
                                : 'bg-cyan-500 text-slate-950'
                            : d.id === 'iigor'
                              ? 'text-rose-300 hover:text-rose-200'
                              : 'text-[#b5a898] hover:text-white'
                        }`}
                      >
                        {d.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Active Arcade Arena for Selected Game (VS CPU / II-Gor / Local 2P) */}
        {(activeTab === 'cpu' || activeTab === 'iigor' || activeTab === 'local2p') && (
          <>
            {selectedGame === 'pong' && (
              <PongArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={modernDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'tanks' && (
              <TanksArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={modernDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'bomberman' && (
              <BombermanArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={modernDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'breakout' && (
              <BreakoutArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={modernDesign}
                crtScanlines={crtScanlines}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'invaders' && (
              <InvadersArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={modernDesign}
                crtScanlines={crtScanlines}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
          </>
        )}

        {/* Active Online 1v1 Pong Match */}
        {activeTab === 'online' && isOnlineMatchActive && activeRoom && (
          <PongArena
            mode="online"
            theme={theme}
            modernDesign={modernDesign}
            crtScanlines={crtScanlines}
            winScore={activeRoom.winScore}
            cpuDifficulty="pro"
            playerName={callsign}
            onlineRoom={activeRoom}
            myUid={user?.uid}
            onRegenerateModernDesign={regenerateModernDesign}
            onSyncHostState={handleSyncHostState}
            onSyncGuestPaddle={handleSyncGuestPaddle}
            onForfeitOnline={handleForfeitOnline}
            onRecordResult={handleRecordResult}
            onExitOnlineMatch={() => void handleExitOnlineMatch()}
          />
        )}

        {/* Online Lobby & Leaderboard */}
        {(activeTab === 'leaderboard' || (activeTab === 'online' && !isOnlineMatchActive)) && (
          <OnlineLobby
            theme={theme}
            user={user}
            authReady={authReady}
            callsign={callsign}
            onCallsignChange={setCallsign}
            onSaveCallsign={() => void handleSaveCallsign()}
            onSignIn={handleSignIn}
            onlinePlayers={onlinePlayers}
            publicRooms={publicRooms}
            activeRoom={activeRoom}
            onCreateRoom={handleCreateRoom}
            onJoinRoom={handleJoinRoom}
            onJoinByCode={handleJoinByCode}
            onCancelWaitingRoom={handleCancelWaitingRoom}
            leaderboard={leaderboard}
            loadingLeaderboard={loadingLeaderboard}
            onRefreshLeaderboard={() => void loadLeaderboard()}
            statusMessage={lobbyMessage}
            modeView={activeTab === 'leaderboard' ? 'leaderboard' : 'online'}
          />
        )}
      </main>

      {/* Clean Quiet Footer */}
      <footer
        className={`w-full border-t px-4 md:px-8 py-4 mt-8 ${
          isAtari ? 'border-[#33271b] text-[#9b8e7e]' : 'border-slate-800/80 text-slate-400'
        }`}
      >
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs">
          <span>Atari Arcade Collection · Танчики, Бомбермен, Пинг-Понг, Арканоид и Захватчики</span>
          <button
            type="button"
            onClick={() => setDeployModalOpen(true)}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors underline underline-offset-4 cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" />
            Как задеплоить на GitHub и Netlify
          </button>
        </div>
      </footer>

      <DeployGuideModal
        open={deployModalOpen}
        onClose={() => setDeployModalOpen(false)}
        theme={theme}
      />
    </div>
  );
};

export default App;
