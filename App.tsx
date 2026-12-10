import React, { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Coins, Crown, Flame, LogOut, Rocket, Shield, Sparkles, Zap } from 'lucide-react';
import { AsteroidsArena } from './components/AsteroidsArena';
import { AudioDeck } from './components/AudioDeck';
import { BombermanArena } from './components/BombermanArena';
import { BreakoutArena } from './components/BreakoutArena';
import { CoinPaywallPrank } from './components/CoinPaywallPrank';
import { DeployGuideModal } from './components/DeployGuideModal';
import { GameSelector } from './components/GameSelector';
import { InvadersArena } from './components/InvadersArena';
import { OnlineLobby } from './components/OnlineLobby';
import { OnlineLossSimModal } from './components/OnlineLossSimModal';
import { PacManArena } from './components/PacManArena';
import { PongArena } from './components/PongArena';
import { SnakeArena } from './components/SnakeArena';
import { TanksArena } from './components/TanksArena';
import {
  IGOR_EFFECT_CATALOG,
  IgorEffectId,
  IgorEffectItem,
  TokenShopModal,
} from './components/TokenShopModal';
import { generateModernDesign } from './game/modernThemes';
import {
  NANO_BANANA_DESIGNS,
  NANO_BANANA_MARQUEE_URL,
  preloadNanoBananaArtworks,
} from './game/nanoBananaThemes';
import { soundEngine } from './game/soundEngine';
import marqueeImageUrl from './src/assets/images/atari_pong_marquee_1796858787721.jpg';
import {
  adjustPlayerTokens,
  auth,
  cancelWaitingRoom,
  createPongRoom,
  DEFAULT_DESIRED_STAKE,
  DEFAULT_STARTING_TOKENS,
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
  subscribeMyPlayer,
  subscribeOnlinePlayers,
  subscribePublicRooms,
  subscribeRoom,
  updatePlayerDesiredStake,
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
  TokenLedgerEntry,
  VisualTheme,
} from './types';

type NavTab = 'cpu' | 'iigor' | 'local2p' | 'online' | 'leaderboard';

const LOCAL_BEST_RALLY_KEY = 'atari_pong_72_best_rally';
const GAMES_USED_KEY = 'atari_arcade_free_games_used';
const PRANK_UNLOCKED_KEY = 'atari_arcade_prank_unlocked';
const LOCAL_TOKENS_KEY = 'atari_arcade_tokens_v1';
const LOCAL_STAKE_KEY = 'atari_arcade_desired_stake_v1';
const LOCAL_LEDGER_KEY = 'atari_arcade_token_ledger_v1';
const LOCAL_IGOR_OWNED_FX_KEY = 'atari_arcade_igor_owned_fx_v1';
const LOCAL_IGOR_ACTIVE_FX_KEY = 'atari_arcade_igor_active_fx_v1';
const FREE_GAMES_LIMIT = 20;
const MARQUEE_IMAGE_PATH = marqueeImageUrl;

const App: React.FC = () => {
  // Visual & Audio Preferences (3 Themes: Atari 1972 | Супер Модерн | Nano Banana 3)
  const [theme, setTheme] = useState<VisualTheme>('atari');
  const [modernDesign, setModernDesign] = useState<ModernDesignConfig>(() => generateModernDesign());
  const [nanoIndex, setNanoIndex] = useState<number>(0);
  const [track, setTrack] = useState<MusicTrack>('arcade72');
  const [muted, setMuted] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(true);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [crtScanlines, setCrtScanlines] = useState(true);

  useEffect(() => {
    preloadNanoBananaArtworks();
  }, []);

  const cycleNanoDesign = useCallback(() => {
    setNanoIndex((prev) => (prev + 1) % NANO_BANANA_DESIGNS.length);
  }, []);

  const regenerateModernDesign = useCallback(() => {
    if (theme === 'nano') {
      setNanoIndex((prev) => (prev + 1) % NANO_BANANA_DESIGNS.length);
    } else {
      setModernDesign((prev) => generateModernDesign(prev.signature));
    }
  }, [theme]);

  const handleThemeChange = useCallback((nextTheme: VisualTheme) => {
    setTheme(nextTheme);
    setCrtScanlines(nextTheme === 'atari');
    if (nextTheme === 'modern') {
      setModernDesign((prev) => generateModernDesign(prev.signature));
    }
  }, []);

  // Active design object passed to all 8 arenas (procedural for Modern, bespoke 3D art for Nano Banana 3)
  const activeDesign: ModernDesignConfig =
    theme === 'nano' ? NANO_BANANA_DESIGNS[nanoIndex] : modernDesign;

  // 20 Free Games Coin-Op QR Prank Paywall State
  const [gamesUsed, setGamesUsed] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(GAMES_USED_KEY);
      return saved ? Math.max(0, parseInt(saved, 10) || 0) : 0;
    } catch {
      return 0;
    }
  });
  const [prankUnlocked, setPrankUnlocked] = useState<boolean>(() => {
    try {
      return localStorage.getItem(PRANK_UNLOCKED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [prankOverlay, setPrankOverlay] = useState<'none' | 'qr' | 'reveal'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('prank') === 'iigor') return 'reveal';
    }
    return 'none';
  });

  // Trigger QR paywall automatically once 20 free games are reached
  useEffect(() => {
    if (!prankUnlocked && gamesUsed >= FREE_GAMES_LIMIT && prankOverlay === 'none') {
      setPrankOverlay('qr');
    }
  }, [gamesUsed, prankUnlocked, prankOverlay]);

  const handleUnlockUnlimited = useCallback(() => {
    setPrankUnlocked(true);
    setPrankOverlay('none');
    try {
      localStorage.setItem(PRANK_UNLOCKED_KEY, '1');
    } catch {
      // Ignore storage error
    }
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('prank')) {
        url.searchParams.delete('prank');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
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

  // Token Wager Economy (10,000 start | $10 = 10k top-up) & II-Gor Purchasable Special Effects
  const [myTokens, setMyTokens] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_TOKENS_KEY);
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_STARTING_TOKENS;
  });
  const [myDesiredStake, setMyDesiredStake] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_STAKE_KEY);
      if (raw !== null) {
        const parsed = parseInt(raw, 10);
        if (Number.isFinite(parsed) && parsed >= 0) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return DEFAULT_DESIRED_STAKE;
  });
  const [tokenLedger, setTokenLedger] = useState<TokenLedgerEntry[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_LEDGER_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed.slice(0, 25);
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [ownedIgorEffects, setOwnedIgorEffects] = useState<IgorEffectId[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_IGOR_OWNED_FX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [activeIgorEffects, setActiveIgorEffects] = useState<IgorEffectId[]>(() => {
    try {
      const raw = localStorage.getItem(LOCAL_IGOR_ACTIVE_FX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage error
    }
    return [];
  });
  const [tokenShopOpen, setTokenShopOpen] = useState(false);
  const [tokenShopTab, setTokenShopTab] = useState<'topup' | 'igor_fx'>('topup');
  const [lossSimOpen, setLossSimOpen] = useState(false);
  const [lossSimStake, setLossSimStake] = useState<number>(2500);
  const settledRoomsRef = useRef<Set<string>>(new Set());
  const myTokensRef = useRef<number>(myTokens);
  useEffect(() => {
    myTokensRef.current = myTokens;
    try {
      localStorage.setItem(LOCAL_TOKENS_KEY, String(myTokens));
    } catch {
      // Ignore storage error
    }
  }, [myTokens]);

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
    const unsubMe = subscribeMyPlayer(uid, (profile) => {
      if (profile) {
        setMyTokens(profile.tokens);
        setMyDesiredStake(profile.desiredStake);
      }
    });

    return () => {
      window.clearInterval(heartbeatId);
      unsubPlayers();
      unsubRooms();
      unsubMe();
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

  const openTokenShop = useCallback((tab: 'topup' | 'igor_fx' = 'topup') => {
    setTokenShopTab(tab);
    setTokenShopOpen(true);
  }, []);

  const applyTokenDelta = useCallback(
    async (
      delta: number,
      type: TokenLedgerEntry['type'],
      label: string
    ): Promise<number> => {
      const cleanDelta = Math.round(delta);
      let nextBalance = Math.max(0, Math.min(99999999, myTokensRef.current + cleanDelta));

      if (user) {
        try {
          nextBalance = await adjustPlayerTokens(
            user,
            sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
            cleanDelta,
            activeRoomId ? 'in_match' : 'lobby',
            activeRoomId || ''
          );
        } catch {
          // Keep optimistic local balance on transient error
        }
      }

      setMyTokens(nextBalance);
      myTokensRef.current = nextBalance;

      const entry: TokenLedgerEntry = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        type,
        delta: cleanDelta,
        balanceAfter: nextBalance,
        label,
        createdAt: Date.now(),
      };
      setTokenLedger((prev) => {
        const updated = [entry, ...prev].slice(0, 25);
        try {
          localStorage.setItem(LOCAL_LEDGER_KEY, JSON.stringify(updated));
        } catch {
          // Ignore storage error
        }
        return updated;
      });
      return nextBalance;
    },
    [user, callsign, activeRoomId]
  );

  // Settle finished online 1v1 wager match once per roomId
  useEffect(() => {
    if (!activeRoom || !user) return;
    if (activeRoom.status !== 'finished' || !activeRoom.winnerUid) return;
    const roomStake = activeRoom.stake || 0;
    if (roomStake <= 0) return;
    if (settledRoomsRef.current.has(activeRoom.roomId)) return;

    const isParticipant =
      activeRoom.hostUid === user.uid || activeRoom.guestUid === user.uid;
    if (!isParticipant) return;

    settledRoomsRef.current.add(activeRoom.roomId);
    const won = activeRoom.winnerUid === user.uid;
    const rivalName =
      activeRoom.hostUid === user.uid
        ? activeRoom.guestName || 'Соперник'
        : activeRoom.hostName || 'Соперник';

    void applyTokenDelta(
      won ? roomStake : -roomStake,
      won ? 'wager_win' : 'wager_loss',
      won
        ? `Победа на кон против ${rivalName} (стол ${activeRoom.roomCode})`
        : `Проигрыш на кон против ${rivalName} (стол ${activeRoom.roomCode})`
    );
  }, [activeRoom, user, applyTokenDelta]);

  const handleUpdateMyStake = useCallback(
    async (nextStake: number) => {
      const clean = Math.max(0, Math.min(1000000, Math.round(nextStake)));
      setMyDesiredStake(clean);
      try {
        localStorage.setItem(LOCAL_STAKE_KEY, String(clean));
      } catch {
        // Ignore storage error
      }
      if (user) {
        await updatePlayerDesiredStake(
          user,
          sanitizeCallsign(callsign || user.displayName, 'PLAYER72'),
          clean,
          activeRoomId ? 'in_match' : 'lobby',
          activeRoomId || ''
        );
      }
      setLobbyMessage(
        clean > 0
          ? `Ваша ставка ${clean.toLocaleString('ru-RU')} 🪙 выставлена в списке игроков!`
          : 'Ставка снята (игра без ставки).'
      );
    },
    [user, callsign, activeRoomId]
  );

  const handleTopUpTokens = useCallback(
    async (tokensAmount: number, usdAmount: number) => {
      await applyTokenDelta(
        tokensAmount,
        'topup',
        `Пополнение пакета $${usdAmount} (+${tokensAmount.toLocaleString('ru-RU')} 🪙)`
      );
    },
    [applyTokenDelta]
  );

  const handleBuyIgorEffect = useCallback(
    async (effect: IgorEffectItem): Promise<boolean> => {
      if (ownedIgorEffects.includes(effect.id)) return true;
      if (myTokensRef.current < effect.price) return false;
      await applyTokenDelta(
        -effect.price,
        'igor_fx',
        `Спецэффект И-И-горя: ${effect.name}`
      );
      setOwnedIgorEffects((prev) => {
        const next = prev.includes(effect.id) ? prev : [...prev, effect.id];
        try {
          localStorage.setItem(LOCAL_IGOR_OWNED_FX_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
      setActiveIgorEffects((prev) => {
        const next = prev.includes(effect.id) ? prev : [...prev, effect.id];
        try {
          localStorage.setItem(LOCAL_IGOR_ACTIVE_FX_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
      return true;
    },
    [ownedIgorEffects, applyTokenDelta]
  );

  const handleToggleIgorEffect = useCallback((effectId: IgorEffectId) => {
    setActiveIgorEffects((prev) => {
      const next = prev.includes(effectId)
        ? prev.filter((id) => id !== effectId)
        : [...prev, effectId];
      try {
        localStorage.setItem(LOCAL_IGOR_ACTIVE_FX_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    soundEngine.unlock();
    soundEngine.playPowerup();
  }, []);

  const handleCommitLossSim = useCallback(
    async (stakeLost: number, opponentName: string): Promise<number> => {
      return applyTokenDelta(
        -stakeLost,
        'sim_loss',
        `Симуляция онлайн-проигрыша против ${opponentName}`
      );
    },
    [applyTokenDelta]
  );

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

  const handleCreateRoom = async (targetScore: number, crazy: boolean, stake: number) => {
    if (!user) return;
    const cleanStake = Math.max(0, Math.min(1000000, Math.round(stake)));
    if (cleanStake > myTokensRef.current) {
      setLobbyMessage(
        `Недостаточно токенов для ставки ${cleanStake.toLocaleString('ru-RU')} 🪙. Докупите пакет $10 = 10 000 🪙!`
      );
      openTokenShop('topup');
      return;
    }
    setLobbyMessage(null);
    const created = await createPongRoom(user, callsign, targetScore, crazy, cleanStake);
    setActiveRoomId(created.roomId);
    setActiveRoom(created);
    await upsertPlayerPresence(user, callsign, 'in_match', created.roomId, {
      desiredStake: cleanStake,
    });
  };

  const handleJoinRoom = async (room: MatchRoom) => {
    if (!user || room.hostUid === user.uid) return;
    const requiredStake = room.stake || 0;
    if (requiredStake > myTokensRef.current) {
      setLobbyMessage(
        `Для входа за этот стол нужно ${requiredStake.toLocaleString('ru-RU')} 🪙. Докупите токены ($10 = 10к)!`
      );
      openTokenShop('topup');
      return;
    }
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
      // Count played games toward 20 free games limit (then trigger QR II-Gor prank!)
      setGamesUsed((prev) => {
        const next = prev + 1;
        try {
          localStorage.setItem(GAMES_USED_KEY, String(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });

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
  const isNano = theme === 'nano';
  const isIgorTab = activeTab === 'iigor' || (activeTab === 'cpu' && cpuDifficulty === 'iigor');
  const isOnlineMatchActive = Boolean(
    activeTab === 'online' &&
      activeRoom &&
      (activeRoom.status === 'playing' || activeRoom.status === 'finished')
  );
  const remainingFree = Math.max(0, FREE_GAMES_LIMIT - gamesUsed);

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-300 ${
        isAtari ? 'bg-[#120f0c] text-[#f4efe6]' : 'text-slate-100'
      }`}
      style={!isAtari ? { background: activeDesign.pageBgGradient } : undefined}
    >
      {/* Top Bar Contract: 3 zones — Wordmark | 5 Single-line Nav Links | 1 Primary Action */}
      <header
        className={`w-full border-b px-4 md:px-8 py-3.5 transition-colors ${
          isAtari
            ? 'bg-[#17120e] border-[#3d2e20]'
            : 'bg-black/55 backdrop-blur-md'
        }`}
        style={!isAtari ? { borderColor: activeDesign.cabinetBorder } : undefined}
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
            style={!isAtari ? { color: activeDesign.accentHex } : undefined}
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
                    src={isNano ? NANO_BANANA_MARQUEE_URL : MARQUEE_IMAGE_PATH}
                    alt="Аркадный зал Atari Arcade"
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
                        : 'bg-gradient-to-r from-slate-950/90 via-slate-950/65 to-black/25'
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
                        ? 'ATARI ARCADE — 8 ЛЕГЕНДАРНЫХ ИГР'
                        : isNano
                          ? `NANO BANANA 3 · ${nanoIndex + 1}/5 ${activeDesign.name.toUpperCase()}`
                          : `СУПЕР МОДЕРН · ${activeDesign.name.toUpperCase()}`}
                  </h1>
                  <div className="text-xs md:text-sm text-[#ddd3c6] flex flex-wrap items-center gap-2">
                    <span>
                      {isAtari
                        ? 'Танчики, Бомбермен, Пакман, Астероиды, Арканоид, Захватчики, Змейка, Понг'
                        : `Арена: ${activeDesign.subtitle}`}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular text-amber-300">
                      Рекорд серии: {localBestRally}
                    </span>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => openTokenShop('topup')}
                      className="inline-flex items-center gap-1 text-xs font-mono-tabular font-bold text-amber-300 hover:text-amber-200 underline underline-offset-4 cursor-pointer"
                      title="Ваш банк токенов (старт 10 000 🪙, докупка $10 = 10к)"
                    >
                      <Coins className="w-3.5 h-3.5 text-amber-400" />
                      {myTokens.toLocaleString('ru-RU')} 🪙 (+$10)
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => setPrankOverlay('qr')}
                      className="inline-flex items-center gap-1 text-xs font-mono-tabular text-amber-200 hover:text-amber-100 underline underline-offset-4 cursor-pointer"
                      title="20 игр бесплатно, затем оплата жетона по QR-коду"
                    >
                      {prankUnlocked
                        ? 'Безлимит (QR-пранк)'
                        : `Бесплатно: ${remainingFree}/${FREE_GAMES_LIMIT} · QR`}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Theme + Music + SFX + CRT + Mute Deck */}
          <AudioDeck
            theme={theme}
            onThemeChange={handleThemeChange}
            modernDesign={activeDesign}
            onRegenerateModernDesign={regenerateModernDesign}
            nanoIndex={nanoIndex}
            onSelectNanoIndex={setNanoIndex}
            onCycleNanoDesign={cycleNanoDesign}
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

        {/* 8-Game Atari Cartridge Selector + Match Settings */}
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
              modernDesign={activeDesign}
              isIgorMode={isIgorTab}
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              {(selectedGame === 'pong' ||
                selectedGame === 'tanks' ||
                selectedGame === 'bomberman' ||
                selectedGame === 'snake') ? (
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

        {/* Purchasable II-Gor Special Effects Control Strip */}
        {(activeTab === 'cpu' || activeTab === 'iigor') && isIgorTab && (
          <div className="p-3.5 rounded-xl border border-rose-500/45 bg-gradient-to-r from-rose-950/60 via-[#1a0d14]/80 to-amber-950/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-200">
                <Sparkles className="w-4 h-4 text-amber-300" />
                Спецэффекты И-И-горя:
              </span>
              {ownedIgorEffects.length === 0 ? (
                <span className="text-xs text-rose-200/80">
                  Усильте арену молниями, золотым щитом, плазмой и короной босса за токены!
                </span>
              ) : (
                IGOR_EFFECT_CATALOG.filter((fx) => ownedIgorEffects.includes(fx.id)).map((fx) => {
                  const isActive = activeIgorEffects.includes(fx.id);
                  return (
                    <button
                      key={fx.id}
                      type="button"
                      onClick={() => handleToggleIgorEffect(fx.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-emerald-500/25 border-emerald-400/70 text-emerald-200'
                          : 'bg-black/35 border-white/15 text-slate-300 hover:border-white/35'
                      }`}
                    >
                      {fx.id === 'neon_storm' && <Zap className="w-3 h-3 text-cyan-300" />}
                      {fx.id === 'golden_shield' && <Shield className="w-3 h-3 text-amber-300" />}
                      {fx.id === 'turbo_overdrive' && <Flame className="w-3 h-3 text-rose-300" />}
                      {fx.id === 'boss_crusher' && <Crown className="w-3 h-3 text-emerald-300" />}
                      {fx.badge} {isActive ? 'ВКЛ' : 'ВЫКЛ'}
                    </button>
                  );
                })
              )}
            </div>
            <button
              type="button"
              onClick={() => openTokenShop('igor_fx')}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-rose-500 to-amber-500 hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Докупить спецэффекты ({ownedIgorEffects.length}/{IGOR_EFFECT_CATALOG.length})
            </button>
          </div>
        )}

        {/* Active Arcade Arena for Selected Game (VS CPU / II-Gor / Local 2P) */}
        {(activeTab === 'cpu' || activeTab === 'iigor' || activeTab === 'local2p') && (
          <div
            className={`relative rounded-2xl transition-all duration-300 ${
              isIgorTab && activeIgorEffects.length > 0
                ? [
                    'p-1.5',
                    activeIgorEffects.includes('boss_crusher')
                      ? 'ring-2 ring-emerald-400/80 shadow-[0_0_45px_rgba(16,185,129,0.28)]'
                      : '',
                    activeIgorEffects.includes('golden_shield')
                      ? 'ring-2 ring-amber-400/80 shadow-[0_0_40px_rgba(245,158,11,0.32)]'
                      : '',
                    activeIgorEffects.includes('neon_storm')
                      ? 'shadow-[0_0_50px_rgba(34,211,238,0.32)] bg-gradient-to-br from-cyan-500/20 via-transparent to-fuchsia-500/20'
                      : '',
                    activeIgorEffects.includes('turbo_overdrive')
                      ? 'bg-gradient-to-r from-rose-600/30 via-amber-500/20 to-rose-600/30 ring-2 ring-rose-500/75 shadow-[0_0_50px_rgba(244,63,94,0.38)]'
                      : '',
                  ].join(' ')
                : ''
            }`}
          >
            {isIgorTab && activeIgorEffects.length > 0 && (
              <div className="pointer-events-none mb-2 px-3 py-1.5 rounded-lg bg-black/55 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                <span className="text-amber-300 font-bold">
                  АКТИВНЫЕ СПЕЦЭФФЕКТЫ И-И-ГОРЯ:
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {activeIgorEffects.includes('neon_storm') && (
                    <span className="text-cyan-300">⚡ НЕОН-ШТОРМ</span>
                  )}
                  {activeIgorEffects.includes('golden_shield') && (
                    <span className="text-amber-300">🛡 ЗОЛОТОЙ ЩИТ</span>
                  )}
                  {activeIgorEffects.includes('turbo_overdrive') && (
                    <span className="text-rose-300">🔥 ПЛАЗМА-ПЕРЕГРУЗКА</span>
                  )}
                  {activeIgorEffects.includes('boss_crusher') && (
                    <span className="text-emerald-300">👑 КОРОНА БОССА</span>
                  )}
                </div>
              </div>
            )}
            {selectedGame === 'pong' && (
              <PongArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
                onOpenTokenShop={() => openTokenShop('topup')}
              />
            )}
            {selectedGame === 'tanks' && (
              <TanksArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={activeDesign}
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
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'pacman' && (
              <PacManArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'asteroids' && (
              <AsteroidsArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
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
                modernDesign={activeDesign}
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
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
            {selectedGame === 'snake' && (
              <SnakeArena
                mode={activeTab === 'local2p' ? 'local2p' : 'cpu'}
                theme={theme}
                modernDesign={activeDesign}
                crtScanlines={crtScanlines}
                winScore={winScore}
                cpuDifficulty={activeTab === 'iigor' ? 'iigor' : cpuDifficulty}
                playerName={user ? callsign : 'Игрок 1'}
                onRematchStart={regenerateModernDesign}
                onRegenerateModernDesign={regenerateModernDesign}
                onRecordResult={handleRecordResult}
              />
            )}
          </div>
        )}

        {/* Active Online 1v1 Pong Match */}
        {activeTab === 'online' && isOnlineMatchActive && activeRoom && (
          <PongArena
            mode="online"
            theme={theme}
            modernDesign={activeDesign}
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
            onOpenTokenShop={() => openTokenShop('topup')}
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
            myTokens={myTokens}
            myDesiredStake={myDesiredStake}
            onUpdateMyStake={handleUpdateMyStake}
            onOpenTokenShop={() => openTokenShop('topup')}
            onStartLossSim={(stakeArg) => {
              setLossSimStake(stakeArg ?? Math.min(2500, Math.max(500, myTokens)));
              setLossSimOpen(true);
            }}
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
          <span>Atari Arcade · 8 классических игр · Atari 1972 / Супер Модерн / Nano Banana 3</span>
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

      <TokenShopModal
        open={tokenShopOpen}
        initialTab={tokenShopTab}
        theme={theme}
        tokens={myTokens}
        ownedEffects={ownedIgorEffects}
        activeEffects={activeIgorEffects}
        ledger={tokenLedger}
        onClose={() => setTokenShopOpen(false)}
        onTopUp={handleTopUpTokens}
        onBuyEffect={handleBuyIgorEffect}
        onToggleEffect={handleToggleIgorEffect}
      />

      <OnlineLossSimModal
        open={lossSimOpen}
        theme={theme}
        playerName={user ? callsign : 'Игрок 1'}
        currentTokens={myTokens}
        initialStake={lossSimStake}
        onClose={() => setLossSimOpen(false)}
        onCommitLoss={handleCommitLossSim}
        onOpenTokenShop={() => openTokenShop('topup')}
      />

      {prankOverlay !== 'none' && (
        <CoinPaywallPrank
          mode={prankOverlay}
          gamesUsed={gamesUsed}
          freeLimit={FREE_GAMES_LIMIT}
          onOpenReveal={() => setPrankOverlay('reveal')}
          onUnlockUnlimited={handleUnlockUnlimited}
          onClosePreview={() => setPrankOverlay('none')}
          canClosePreview={prankUnlocked || gamesUsed < FREE_GAMES_LIMIT}
        />
      )}
    </div>
  );
};

export default App;
