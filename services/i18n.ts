import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CATALOG_RU_LOWER_TO_EN,
  CATALOG_RU_TO_EN,
  CATALOG_STATS,
  LANGUAGE_CATALOG,
  VOICE_CATALOG,
  VOICE_RU_TO_EN,
} from './locales/catalog';

export { CATALOG_STATS, LANGUAGE_CATALOG, VOICE_CATALOG };
export type { BilingualEntry, CatalogCategory } from './locales/catalog';

export type AppLanguage = 'en' | 'ru';

const LOCAL_LANG_KEY = 'atari_arcade_lang_v1';
const CYRILLIC_RE = /[А-Яа-яЁё]/;
const CYRILLIC_LOWER_RE = /[а-яё]/;
const CYRILLIC_UPPER_RE = /[А-ЯЁ]/;

let currentLangState: AppLanguage = 'en';

export function getSavedLanguage(): AppLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(LOCAL_LANG_KEY);
    if (saved === 'ru' || saved === 'en') return saved;
  } catch {
    // Ignore storage error
  }
  return 'en';
}

export function getCurrentLanguage(): AppLanguage {
  return currentLangState;
}

export function setCurrentLanguageGlobal(lang: AppLanguage): void {
  currentLangState = lang;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = lang;
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_LANG_KEY, lang);
    } catch {
      // Ignore storage error
    }
  }
}

// Initialize immediately on module load
currentLangState = getSavedLanguage();

function isAllCapsCyrillic(text: string): boolean {
  return CYRILLIC_UPPER_RE.test(text) && !CYRILLIC_LOWER_RE.test(text);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Translates any Russian voice callout into radio-comms English with consistent "Ee-Ee-gor" pronunciation.
 */
export function translateVoiceLine(ruText: string): string {
  const trimmed = ruText.trim();
  const normalizeBossPronunciation = (line: string) =>
    line.replace(/\bI-I-Gor\b/gi, 'Ee-Ee-gor');

  const voiceHit = VOICE_RU_TO_EN.get(trimmed);
  if (voiceHit) {
    return normalizeBossPronunciation(voiceHit);
  }

  const matchAccepted = trimmed.match(/^Вызов принят!\s*Соперник\s+(.+?)\s+в игре!\s*В бой!$/i);
  if (matchAccepted) {
    return normalizeBossPronunciation(
      `Challenge accepted! Rival ${matchAccepted[1]} is on the arena! Engage!`
    );
  }
  const incomingDuel = trimmed.match(/^Вас вызывает на дуэль\s+(.+?)!$/i);
  if (incomingDuel) {
    return normalizeBossPronunciation(
      `Incoming duel challenge from ${incomingDuel[1]}! Respond on channel one!`
    );
  }
  return normalizeBossPronunciation(translateText(trimmed, 'en'));
}

/**
 * Dynamic regex template translations (handles theme titles, scores, stakes, waves, names, etc.).
 */
const REGEX_EN: Array<[RegExp, (...args: string[]) => string]> = [
  [/^NANO BANANA 3\s*·\s*(\d+\/\d+)\s+(.+)$/i, (_, frac, name) => `NANO BANANA 3 · ${frac} ${translateText(name, 'en')}`],
  [/^СУПЕР МОДЕРН\s*·\s*(.+)$/i, (_, s) => `SUPER MODERN · ${translateText(s, 'en')}`],
  [/^(\d+)\.\s+(.+?)\s+—\s+(.+)$/i, (_, n, a, b) => `${n}. ${translateText(a, 'en')} — ${translateText(b, 'en')}`],
  [/^(\d+)\.\s+(.+)$/i, (_, n, a) => `${n}. ${translateText(a, 'en')}`],
  [/^Аватар\s+(.+)$/i, (_, n) => `${n} avatar`],
  [/^Арена:\s*(.+)$/i, (_, s) => `Arena: ${translateText(s, 'en')}`],
  [/^Версии и документация\s*\((.+)\)$/i, (_, v) => `Versions & Docs (${v})`],
  [/^История версий\s*\((\d+)\)$/i, (_, n) => `Version History (${n})`],
  [/^Антиспам\s*\((\d+)с\)\.\.\.$/i, (_, s) => `Anti-spam (${s}s)...`],
  [/^Банк:\s*(.+)$/i, (_, s) => `Bank: ${s}`],
  [/^Ваш банк:\s*(.+)$/i, (_, s) => `Your Bank: ${s}`],
  [/^·\s*Банк матча:\s*(.+)$/i, (_, s) => `· Match Pot: ${s}`],
  [/^Банк матча:\s*(.+)$/i, (_, s) => `Match Pot: ${s}`],
  [/^Ва-банк\s*\((.+)\)$/i, (_, s) => `All-in (${s})`],
  [/^Ставка:\s*(.+)$/i, (_, s) => `Stake: ${translateText(s, 'en')}`],
  [/^Ставка\s+(.+)$/i, (_, s) => `Stake ${s}`],
  [/^·\s*Ставка\s+(.+)$/i, (_, s) => `· Stake ${s}`],
  [/^Вызвать\s*·\s*(.+)$/i, (_, s) => `Challenge · ${s}`],
  [/^Место\s*#(\d+)$/i, (_, n) => `Rank #${n}`],
  [/^До\s+(\d+)\s+побед$/i, (_, n) => `First to ${n}`],
  [/^Босс-режим:\s*(.+)$/i, (_, r) => `Boss Goal: ${translateText(r, 'en')}`],
  [/^Выиграй\s+(\d+)\s+раундов\s*\(подрежь И-И-горя лазерным следом\)$/i, (_, w) => `Win ${w} rounds (cut off I-I-Gor with your laser trail)`],
  [/^Выиграй\s+(\d+)\s+раундов,\s*перехитрив змею И-И-горя$/i, (_, w) => `Win ${w} rounds by outsmarting I-I-Gor's snake`],
  [/^Выиграй\s+(\d+)\s+раундов,\s*подорвав И-И-горя$/i, (_, w) => `Win ${w} rounds by blasting I-I-Gor`],
  [/^Забей И-И-горю\s+(\d+)\s+голов раньше него$/i, (_, w) => `Score ${w} goals against I-I-Gor first`],
  [/^Попади по крейсеру И-И-горя\s+(\d+)\s+раз раньше него$/i, (_, w) => `Hit I-I-Gor's cruiser ${w} times first`],
  [/^Уничтожь танки И-И-горя\s+(\d+)\s+раз$/i, (_, w) => `Destroy I-I-Gor's tanks ${w} times`],
  [/^Цель:\s*(\d+)\s+попаданий по крейсеру$/i, (_, w) => `Goal: ${w} hits on cruiser`],
  [/^Дуэль-Пинбол до\s+(\d+)\s+голов!\s*P1 управляет нижними флипперами \(A \/ D\), P2 — верхними \(← \/ →\)\. Забей гол мимо флипперов соперника!$/i, (_, w) => `Duel Pinball to ${w} goals! P1 controls bottom flippers (A / D), P2 controls top (← / →). Score past your rival!`],
  [/^Орбитальная грави-дуэль до\s+(\d+)\s+попаданий!\s*P1 \(жёлтый\): W\/S движение, A\/D прицел, Пробел огонь · P2 \(голубой\): ↑\/↓ движение, ←\/→ прицел, Enter огонь\.$/i, (_, w) => `Orbital gravity duel to ${w} hits! P1 (gold): W/S move, A/D aim, Space fire · P2 (cyan): ↑/↓ move, ←/→ aim, Enter fire.`],
  [/^Орбитальная дуэль до\s+(\d+)\s+попаданий!\s*Планеты и чёрные дыры гнут траекторию выстрела — веди прицел мышью и кликай \/ жми Пробел, чтобы закрутить удар x2 в соперника!$/i, (_, w) => `Orbital duel to ${w} hits! Planets & black holes bend your shot — aim with mouse and click / press Space to curve a x2 hit!`],
  [/^Цель победы над И-И-горем:\s*попади по его крейсеру\s+(\d+)\s+раз раньше него!.*$/i, (_, w) => `Goal vs I-I-Gor: hit his cruiser ${w} times first! Aim with mouse (dashed guide) & click / press Space. Planet curves give x2!`],
  [/^АВТО-ЗАХВАТ СЕКТОРА!\s*ПОЛЕ:\s*(\d+)%$/i, (_, p) => `AUTO-CAPTURE SECTOR! GRID: ${p}%`],
  [/^АТАРИ-СМАЗ!\s*КРУЧЁНЫЙ\s*(\d+)%$/i, (_, p) => `ATARI SLICE! CURVE ${p}%`],
  [/^ВОЛНА\s+(\d+)\s*\/\s*(\d+)!\s*\+1 СУПЕР-ЗАППЕР!$/i, (_, a, b) => `WAVE ${a} / ${b}! +1 SUPER-ZAPPER!`],
  [/^ВОЛНА\s+(\d+)!\s*\+1 СУПЕР-ЗАППЕР!$/i, (_, a) => `WAVE ${a}! +1 SUPER-ZAPPER!`],
  [/^ВОЛНА\s+(\d+)\s*\/\s*(\d+)!\s*ВРАГИ БЫСТРЕЕ!$/i, (_, a, b) => `WAVE ${a} / ${b}! ENEMIES FASTER!`],
  [/^ВОЛНА\s+(\d+)!\s*ВРАГИ БЫСТРЕЕ!$/i, (_, a) => `WAVE ${a}! ENEMIES FASTER!`],
  [/^СЕКТОР\s+(\d+)\s*\/\s*(\d+)!\s*СКОРОСТЬ ВЫШЕ!$/i, (_, a, b) => `SECTOR ${a} / ${b}! SPEED UP!`],
  [/^СЕКТОР\s+(\d+)!\s*СКОРОСТЬ ВЫШЕ!$/i, (_, a) => `SECTOR ${a}! SPEED UP!`],
  [/^УРОВЕНЬ\s+(\d+)\s*\/\s*(\d+)!\s*ВИХРЬ УСКОРИЛСЯ!\s*\+(\d+)$/i, (_, a, b, p) => `LEVEL ${a} / ${b}! VORTEX FASTER! +${p}`],
  [/^УРОВЕНЬ\s+(\d+)!\s*ВИХРЬ УСКОРИЛСЯ!\s*\+(\d+)$/i, (_, a, p) => `LEVEL ${a}! VORTEX FASTER! +${p}`],
  [/^УРОВЕНЬ\s+(\d+)\s*\/\s*(\d+)!\s*СКОРОСТЬ ВЫШЕ!$/i, (_, a, b) => `LEVEL ${a} / ${b}! SPEED UP!`],
  [/^УРОВЕНЬ\s+(\d+)!\s*СКОРОСТЬ ВЫШЕ!$/i, (_, a) => `LEVEL ${a}! SPEED UP!`],
  [/^Голы:\s*(\d+)\s*:\s*(\d+)$/i, (_, a, b) => `Goals: ${a} : ${b}`],
  [/^Очки:\s*(.+?)\s*·\s*Макс\.\s*множитель:\s*x(\d+)$/i, (_, s, m) => `Score: ${s} · Max Multiplier: x${m}`],
  [/^ЗАХВАТ!\s*\+(\d+)$/i, (_, p) => `CAPTURED! +${p}`],
  [/^ПРОБИЛ И-И-ГОРЯ!\s*\+(\d+)$/i, (_, p) => `SMASHED I-I-GOR! +${p}`],
  [/^ГРАВИ-СЛИНГШОТ ПОПАДАНИЕ x2!\s*\+(\d+)$/i, (_, p) => `GRAVITY SLINGSHOT HIT x2! +${p}`],
  [/^И-И-Г-О-Р СОБРАН!\s*МУЛЬТИБОЛ x3\s*·\s*МНОЖИТЕЛЬ x(\d+)!$/i, (_, m) => `I-I-G-O-R SPELLED! MULTIBALL x3 · MULTIPLIER x${m}!`],
  [/^СУПЕР-ЗАППЕР!\s*УНИЧТОЖЕНО:\s*(\d+)\s*\(\+(\d+)\)$/i, (_, c, b) => `SUPER-ZAPPER! CLEARED: ${c} (+${b})`],
  [/^ОСТАЛОСЬ ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `LIVES LEFT: ${n}`],
  [/^ПОЙМАН!\s*ОСТАЛОСЬ ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `CAUGHT! LIVES LEFT: ${n}`],
  [/^ПРОБИТИЕ!\s*ОСТАЛОСЬ ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `BREACHED! LIVES LEFT: ${n}`],
  [/^ПРОБОИНА!\s*ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `HULL BREACH! LIVES: ${n}`],
  [/^ПРОПУСК!\s*ОСТАЛОСЬ ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `MISSED! LIVES LEFT: ${n}`],
  [/^ПРОРЫВ ОБОДА!\s*ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `RIM BREACHED! LIVES: ${n}`],
  [/^ПРЯМОЕ ПОПАДАНИЕ!\s*ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `DIRECT HIT! LIVES: ${n}`],
  [/^СТОЛКНОВЕНИЕ!\s*ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `COLLISION! LIVES: ${n}`],
  [/^ШАР УЛЕТЕЛ\s*·\s*ОСТАЛОСЬ:\s*(\d+)$/i, (_, n) => `BALL DRAINED · LEFT: ${n}`],
  [/^Заморозка:\s*(\d+)с$/i, (_, s) => `Frozen: ${s}s`],
  [/^Бесплатно:\s*(\d+)\/(\d+)\s*·\s*QR$/i, (_, a, b) => `Free: ${a}/${b} · QR`],
  [/^Осталось\s+(\d+)\s+из\s+(\d+)\s+бесплатных игр$/i, (_, a, b) => `${a} of ${b} free games remaining`],
  [/^ВЫИГРЫШ ПО СТАВКЕ:\s*\+(.+?)\s*\(Банк\s+(.+?)\)$/i, (_, a, b) => `WAGER WON: +${a} (Pot ${b})`],
  [/^СПИСАНО ПО СТАВКЕ:\s*(.+)$/i, (_, a) => `WAGER DEDUCTED: ${a}`],
  [/^·\s*НА КОНУ:\s*(.+?)\s*\(по\s+(.+?)\)$/i, (_, a, b) => `· POT: ${a} (${b} each)`],
  [/^Нужно\s+(.+?)\s*·\s*Докупить$/i, (_, a) => `Need ${a} · Top Up`],
  [/^Оплатить\s+\$(\d+)\s*·\s*\+(.+)$/i, (_, d, t) => `Pay $${d} · +${t}`],
  [/^Пополнение пакета\s+\$(\d+)\s*\(\+(.+?)\)$/i, (_, d, t) => `Top-up Pack $${d} (+${t})`],
  [/^Победа на кон против\s+(.+?)\s*\(стол\s+(.+?)\)$/i, (_, r, c) => `Wager Win vs ${r} (table ${c})`],
  [/^Проигрыш на кон против\s+(.+?)\s*\(стол\s+(.+?)\)$/i, (_, r, c) => `Wager Loss vs ${r} (table ${c})`],
  [/^Симуляция онлайн-проигрыша против\s+(.+)$/i, (_, o) => `Online loss simulation vs ${o}`],
  [/^Спецэффект «(.+?)» куплен и активирован для режима И-И-горь!$/i, (_, n) => `FX "${translateText(n, 'en')}" unlocked & armed for I-I-Gor mode!`],
  [/^Спецэффект И-И-горя:\s*(.+)$/i, (_, n) => `I-I-Gor FX: ${translateText(n, 'en')}`],
  [/^Позывной «(.+?)» сохранён\.$/i, (_, c) => `Callsign "${c}" saved.`],
  [/^Сервер онлайн доступен\s*\((\d+)\s*мс\)\s*—\s*войдите через Google$/i, (_, ms) => `Online server reachable (${ms} ms) — sign in with Google`],
  [/^Сервер онлайн доступен\s*\((\d+)\s*мс\)$/i, (_, ms) => `Online server reachable (${ms} ms)`],
  [/^Игроков в рейтинге:\s*(\d+)\s*·\s*Общий капитал зала:\s*(.+)$/i, (_, n, t) => `Ranked Players: ${n} · Total Hall Bank: ${t}`],
  [/^Недостаточно токенов для ставки\s+(.+?)\.\s*Докупите пакет.*$/i, (_, s) => `Not enough tokens for stake ${s}. Top up $10 = 10,000 🪙!`],
  [/^Для игры с этим соперником нужно\s+(.+?)\.\s*Докупите токены.*$/i, (_, s) => `You need ${s} to play this rival. Top up tokens ($10 = 10k)!`],
  [/^Заявка обновлена:\s*(.+?)\s*·\s*(.+)$/i, (_, g, s) => `Slot updated: ${translateText(g, 'en')} · ${translateText(s, 'en')}`],
  [/^⚔️\s*ВЫЗОВ ОТ\s+(.+?)!$/i, (_, n) => `⚔️ CHALLENGE FROM ${n}!`],
  [/^⚔️\s*Вас вызывает\s+(.+?)!$/i, (_, n) => `⚔️ ${n} challenges you!`],
  [/^🔔\s*ВЫЗОВ ПРИНЯТ!\s*В БОЙ!\s*—\s*ATARI ARCADE 72$/i, () => '🔔 CHALLENGE ACCEPTED! FIGHT! — ATARI ARCADE 72'],
  [/^🔔\s*Вызов принят!\s*Соперник в игре!$/i, () => '🔔 Challenge Accepted! Opponent Ready!'],
  [/^🔔\s*Тест сигнала\s*—\s*Вызов принят!$/i, () => '🔔 Signal Test — Challenge Accepted!'],
  [/^(\d+)\s+СТЕНЫ!\s*БЕЗУМНЫЙ СКВОШ!$/i, (_, n) => `${n} WALLS! CRAZY SQUASH!`],
  [/^(\d+)\s+СТЕНЫ ПОДРЯД!\s*РИКОШЕТ-МАСТЕР!$/i, (_, n) => `${n} WALLS IN A ROW! RICOCHET MASTER!`],
  [/^(.+?)\s+согласился на вашу ставку\s+(.+?)!$/i, (_, p, s) => `${p} accepted your ${s} wager!`],
  [/^Играть\s*·\s*(.+)$/i, (_, s) => `Play · ${s}`],
  [/^Купить за\s+(.+)$/i, (_, s) => `Buy for ${s}`],
  [/^Не хватает\s+(.+?)\s*—\s*докупите пакет.*$/i, (_, s) => `Need ${s} more — top up $10 = 10,000 tokens!`],
  [/^ЛАБИРИНТ\s+(\d+)\s*\/\s*(\d+)!\s*ПРИЗРАКИ БЫСТРЕЕ!$/i, (_, a, b) => `MAZE ${a} / ${b}! GHOSTS FASTER!`],
  [/^ЛАБИРИНТ\s+(\d+)!\s*СКОРОСТЬ ВЫШЕ!$/i, (_, a) => `MAZE ${a}! SPEED UP!`],
  [/^ЛИНИЯ ПЕРЕРЕЗАНА!\s*ЖИЗНЕЙ:\s*(\d+)$/i, (_, n) => `BEAM SEVERED! LIVES: ${n}`],
  [/^МЕГА-КРОЙ!\s*\+(\d+)\s*\((\d+)%\)$/i, (_, a, b) => `MEGA SLICE! +${a} (${b}%)`],
  [/^МИМО РАКЕТКИ ИИ!\s*\+(\d+)$/i, (_, n) => `PAST CPU PADDLE! +${n}`],
  [/^НОВА-ВЗРЫВ!\s*УНИЧТОЖЕНО:\s*(\d+)$/i, (_, n) => `NOVA BLAST! DESTROYED: ${n}`],
  [/^НУЖНО\s+(\d+)%\s+ЭНЕРГИИ$/i, (_, n) => `NEED ${n}% ENERGY`],
  [/^ПРИЗРАК СЪЕДЕН!\s*\+(\d+)$/i, (_, n) => `GHOST EATEN! +${n}`],
  [/^Скрыть игрока\s+(.+)$/i, (_, n) => `Mute player ${n}`],
  [/^Сменить аватар\s*\((.+)\)$/i, (_, n) => `Change avatar (${n})`],
  [/^Цель:\s*(\d+)\s+голов$/i, (_, n) => `Goal: ${n} goals`],
  [/^Цель:\s*(\d+)\s+побед в раундах$/i, (_, n) => `Goal: ${n} round wins`],
  [/^Цель:\s*(\d+)\s+побед$/i, (_, n) => `Goal: ${n} wins`],
  [/^Сгенерировать новый дизайн\s*\((.+)\)$/i, (_, n) => `Generate new arena (${translateText(n, 'en')})`],
];

/**
 * Unicode-boundary-safe sub-phrase replacements (longest first) for compound HUD & canvas badges.
 */
const PHRASE_REPLACEMENTS_RAW: Array<[string, string]> = [
  ['Гипер-Сквош 3D', 'Hyper-Squash 3D'],
  ['Гипер-сквош', 'Hyper-Squash'],
  ['Гипер-Сквош', 'Hyper-Squash'],
  ['Туннель-Темпест 3D', 'Tunnel Tempest 3D'],
  ['Туннель-Темпест', 'Tunnel Tempest'],
  ['Грави-Рогатка', 'Gravity Slingshot'],
  ['Глитч-Пинбол', 'Glitch Pinball'],
  ['Трон-Байки 82', 'Tron Bikes 82'],
  ['Трон-Байки', 'Tron Bikes'],
  ['Свет-Крой 81', 'Light Cut 81'],
  ['Свет-Крой', 'Light Cut'],
  ['Пинг-Понг 72', 'Pong 72'],
  ['Пинг-Понг', 'Pong'],
  ['Космические Захватчики', 'Space Invaders'],
  ['Захватчики', 'Space Invaders'],
  ['Бомбермен', 'Bomberman'],
  ['Астероиды', 'Asteroids'],
  ['Арканоид', 'Breakout'],
  ['Танчики', 'Tank Battle'],
  ['Пакман', 'Pac-Man'],
  ['Змейка', 'Snake Duel'],
  ['6 авторских хитов И-И-горя + 8 классик', '6 I-I-Gor Originals + 8 Classics'],
  ['6 хитов И-И-горя + 8 классик', '6 I-I-Gor Originals + 8 Classics'],
  ['Супер Модерн', 'Super Modern'],
  ['РЕЖИМ И-И-ГОРЬ', 'I-I-GOR MODE'],
  ['Режим И-И-горь', 'I-I-Gor Mode'],
  ['БОСС И-И-ГОРЬ', 'BOSS I-I-GOR'],
  ['Босс И-И-горь', 'Boss I-I-Gor'],
  ['И-И-ГОРЯ', 'I-I-GOR'],
  ['И-И-ГОРЬ', 'I-I-GOR'],
  ['И-И-горем', 'I-I-Gor'],
  ['И-И-горя', 'I-I-Gor'],
  ['И-И-горю', 'I-I-Gor'],
  ['И-И-горе', 'I-I-Gor'],
  ['И-И-горь', 'I-I-Gor'],
  ['И-И-Г-О-Р', 'I-I-G-O-R'],
  ['ИГРОК 1', 'PLAYER 1'],
  ['ИГРОК 2', 'PLAYER 2'],
  ['Игрок 1', 'Player 1'],
  ['Игрок 2', 'Player 2'],
  ['ИГРОКА 1', 'PLAYER 1'],
  ['ИГРОКА 2', 'PLAYER 2'],
  ['1 место · Олигарх #1', '1st Place · Tycoon #1'],
  ['2 место · Серебро', '2nd Place · Silver'],
  ['3 место · Бронза', '3rd Place · Bronze'],
  ['Вы открыты для игры', 'Your slot is live'],
  ['Вы играете', 'You are playing'],
  ['хостом (слева)', 'as Host (left)'],
  ['гостем (справа)', 'as Guest (right)'],
  ['Готовы играть:', 'Ready:'],
  ['Идёт игр:', 'Live Matches:'],
  ['В сети:', 'Online:'],
  ['Без ставки', 'No Stake'],
  ['без ставки', 'no stake'],
  ['Дружеский матч', 'Friendly Match'],
  ['Проверить связь', 'Ping Server'],
  ['Полный экран', 'Fullscreen'],
  ['Все игры', 'All Games'],
  ['зовёт в', 'invites you to'],
  ['Захват:', 'Claimed:'],
  ['Ставка:', 'Stake:'],
  ['Полёт:', 'Flight:'],
  ['Банк матча:', 'Match Pot:'],
  ['Общий банк', 'Total Pot'],
  ['ПОБЕДА', 'VICTORY'],
  ['ПОРАЖЕНИЕ', 'DEFEAT'],
  ['РАУНД', 'ROUND'],
  ['ВОЛНА', 'WAVE'],
  ['УРОВЕНЬ', 'LEVEL'],
  ['СЕКТОР', 'SECTOR'],
  ['ЖИЗНЕЙ', 'LIVES'],
  ['ЖИЗНИ', 'LIVES'],
  ['ОЧКИ', 'SCORE'],
  ['ОЧКОВ', 'PTS'],
  ['СЧЁТ', 'SCORE'],
  ['ГОЛОВ', 'GOALS'],
  ['ГОЛ', 'GOAL'],
  ['ШАР', 'BALL'],
  ['МЯЧ', 'BALL'],
  ['ЩИТ', 'SHIELD'],
  ['БРОНЯ', 'ARMOR'],
  ['БОНУС', 'BONUS'],
  ['ТУРБО', 'TURBO'],
  ['ЛАЗЕР', 'LASER'],
  ['ФИНТЫ', 'TRICKS'],
  ['ФИНТ', 'TRICK'],
  ['ЧИТ', 'CHEAT'],
  ['ПАУЗА', 'PAUSED'],
  ['СТАРТ', 'START'],
  ['Сброс', 'Reset'],
  ['Стрелки', 'Arrows'],
  ['Пробел', 'Space'],
  ['Мышь', 'Mouse'],
  ['слева', 'left'],
  ['справа', 'right'],
  ['хост', 'host'],
  ['гость', 'guest'],
  ['ВКЛ', 'ON'],
  ['ВЫКЛ', 'OFF'],
  ['Свернуть', 'Collapse'],
  ['Открыть', 'Open'],
  ['Выбрать', 'Select'],
  ['Купить', 'Buy'],
  ['Куплено', 'Owned'],
  ['Активен', 'Active'],
  ['Включить', 'Enable'],
  ['Выключить', 'Disable'],
  ['Удалить', 'Delete'],
  ['Подтвердить', 'Confirm'],
  ['Обновить', 'Refresh'],
  ['Создать', 'Create'],
  ['Отправить', 'Send'],
  ['Принять', 'Accept'],
  ['Сыграть', 'Play'],
  ['Назад', 'Back'],
  ['Далее', 'Next'],
  ['Ур.', 'Lvl.'],
  ['сек', 's'],
  ['мс', 'ms'],
  ['игр', 'games'],
  ['очков', 'pts'],
  ['очки', 'pts'],
  ['жизней', 'lives'],
  ['жизни', 'lives'],
  ['волны', 'waves'],
  ['волн', 'waves'],
  ['уровня', 'levels'],
  ['уровней', 'levels'],
  ['сектора', 'sectors'],
  ['врагов', 'enemies'],
  ['токенов', 'tokens'],
  ['Все', 'All'],
  ['Да', 'Yes'],
  ['Нет', 'No'],
];

const PHRASE_REPLACEMENTS: Array<[RegExp, string]> = PHRASE_REPLACEMENTS_RAW.map(([ru, en]) => [
  new RegExp(`(?<![А-Яа-яЁёA-Za-z0-9])${escapeRegExp(ru)}(?![А-Яа-яЁёA-Za-z0-9])`, 'g'),
  en,
]);

/**
 * Unicode-boundary-safe arcade glossary fallback (fixes JS \b non-support for Cyrillic).
 */
const WORD_GLOSSARY_RAW: Array<[string, string, boolean]> = [
  ['Победа', 'Victory', false],
  ['Поражение', 'Defeat', false],
  ['Побед[аыу]?', 'Wins', true],
  ['Игрок[аиов]?', 'Player', true],
  ['Соперник[аиов]?', 'Opponent', true],
  ['Босс[ау]?', 'Boss', true],
  ['Рейтинг[ае]?', 'Rating', true],
  ['Токен[аыов]?', 'Tokens', true],
  ['Бабл[ао]', 'Tokens', true],
  ['Ставк[аиуе]', 'Stake', true],
  ['Банк[ае]?', 'Bank', true],
  ['Аватарк?[аиуе]?', 'Avatar', true],
  ['Арен[аыуе]', 'Arena', true],
  ['Матч[аие]?', 'Match', true],
  ['Вызов[ае]?', 'Challenge', true],
  ['Дуэл[ьи]', 'Duel', true],
  ['Раунд[аыов]?', 'Round', true],
  ['Волн[аыу]', 'Wave', true],
  ['Уровн[яейи]+', 'Level', true],
  ['Сектор[аыов]?', 'Sector', true],
  ['Лабиринт[аыов]?', 'Maze', true],
  ['Кирпич[ией]+', 'Bricks', true],
  ['Призрак[иов]?', 'Ghosts', true],
  ['Бомб[аыу]?', 'Bomb', true],
  ['Танк[аиов]?', 'Tank', true],
  ['Корабл[ьяи]', 'Ship', true],
  ['Ракетк[аиуе]', 'Paddle', true],
  ['Мяч[аи]?', 'Ball', true],
  ['Шар[аыов]?', 'Ball', true],
  ['Стен[аыу]', 'Wall', true],
  ['Луч[аи]?', 'Beam', true],
  ['Щит[аы]?', 'Shield', true],
  ['Брон[яию]', 'Armor', true],
  ['Магнит[ае]?', 'Magnet', true],
  ['Телепорт[аы]?', 'Teleport', true],
  ['Заморозк[аиу]', 'Freeze', true],
  ['Скорост[ьи]', 'Speed', true],
  ['Ускорени[ея]', 'Boost', true],
  ['Очк[иов]+', 'Points', true],
  ['Жизн[ией]+', 'Lives', true],
  ['Сери[яию]', 'Streak', true],
  ['Множител[ья]', 'Multiplier', true],
  ['Рекорд[аыов]?', 'Record', true],
  ['Верси[яию]', 'Version', true],
  ['Документаци[яию]', 'Docs', true],
  ['Настройк[иа]', 'Settings', true],
  ['Управлени[ея]', 'Controls', true],
  ['Клавиш[аи]', 'Keys', true],
  ['Кнопк[аиу]', 'Button', true],
  ['Режим[ае]?', 'Mode', true],
  ['Сложност[ьи]', 'Difficulty', true],
  ['Онлайн[ае]?', 'Online', true],
  ['Офлайн', 'Offline', true],
  ['Профил[ья]', 'Profile', true],
  ['Ник[ае]?', 'Callsign', true],
  ['Позывной', 'Callsign', true],
  ['Заявк[аиу]', 'Slot', true],
  ['Спис[окке]+', 'List', true],
  ['Таблица', 'Table', true],
  ['Магазин', 'Shop', true],
  ['Спецэффект[аыов]?', 'FX', true],
  ['Бесплатн[оаыей]+', 'Free', true],
  ['Звук[аи]?', 'Sound', true],
  ['Музык[аиу]', 'Music', true],
  ['Голос[ае]?', 'Voice', true],
  ['Сигнал[ае]?', 'Signal', true],
  ['Экран[ае]?', 'Screen', true],
  ['Уведомлени[яей]+', 'Notifications', true],
  ['Цель', 'Goal', true],
  ['Флот[ае]?', 'Fleet', true],
  ['Вирус[аыов]?', 'Virus', true],
  ['Обод[ае]?', 'Rim', true],
  ['Колодец', 'Well', true],
  ['Туннел[ьяе]', 'Tunnel', true],
  ['Гравитаци[яию]', 'Gravity', true],
  ['Планет[аыу]', 'Planet', true],
  ['Торпед[аыу]', 'Torpedo', true],
  ['Яблок[аои]', 'Apple', true],
  ['Хвост[ае]?', 'Tail', true],
  ['Вихр[ья]', 'Vortex', true],
  ['Поле', 'Grid', true],
  ['Захват[ае]?', 'Capture', true],
  ['Флиппер[аыов]?', 'Flipper', true],
  ['Бампер[аыов]?', 'Bumper', true],
  ['Супер-пилюл[яи]', 'Power Pellet', true],
  ['Супер-Заппер[аом]?', 'Super-Zapper', true],
  ['Гиперпрыжок', 'Hyperjump', true],
  ['Огненный', 'Fire', true],
  ['Золотой', 'Golden', true],
  ['Неоновый', 'Neon', true],
  ['Аркадный', 'Arcade', true],
  ['Игра', 'Game', true],
  ['Игры', 'Games', true],
  ['Огонь', 'Fire', true],
  ['Прыжок', 'Jump', true],
  ['Враг[аиов]?', 'Enemy', true],
  ['Счёт', 'Score', true],
  ['Время', 'Time', true],
  ['Готов[аы]?', 'Ready', true],
  ['Ошибка', 'Error', true],
];

const WORD_GLOSSARY: Array<[RegExp, string]> = WORD_GLOSSARY_RAW.map(([pattern, rep, ci]) => [
  new RegExp(`(?<![А-Яа-яЁёA-Za-z0-9])(?:${pattern})(?![А-Яа-яЁёA-Za-z0-9])`, ci ? 'gi' : 'g'),
  rep,
]);

function applyGlossaryFallback(text: string): string {
  let out = text;
  for (const [re, rep] of WORD_GLOSSARY) {
    out = out.replace(re, (match) => (isAllCapsCyrillic(match) ? rep.toUpperCase() : rep));
  }
  return out;
}

function lookupCatalog(core: string): string | undefined {
  const exact = CATALOG_RU_TO_EN.get(core);
  if (exact) return exact;

  const normalized = core.replace(/\s+/g, ' ');
  if (normalized !== core) {
    const normExact = CATALOG_RU_TO_EN.get(normalized);
    if (normExact) return normExact;
  }

  const lowerHit = CATALOG_RU_LOWER_TO_EN.get(normalized.toLowerCase());
  if (lowerHit) {
    return isAllCapsCyrillic(normalized) ? lowerHit.toUpperCase() : lowerHit;
  }
  return undefined;
}

/**
 * Translates any Russian string to English when lang === 'en'.
 * Powered by the unified deduplicated catalog + case-insensitive matching +
 * dynamic templates + composite separator decomposition + Unicode-safe fallbacks.
 */
export function translateText(
  input: string,
  lang: AppLanguage = currentLangState,
  depth = 0
): string {
  if (lang !== 'en' || !input || !CYRILLIC_RE.test(input)) return input;

  const leadingSpace = input.match(/^\s*/)?.[0] ?? '';
  const trailingSpace = input.match(/\s*$/)?.[0] ?? '';
  const core = input.trim();
  if (!core) return input;

  // 1. Exact & case-insensitive catalog lookup (preserves ALL-CAPS automatically)
  const catalogHit = lookupCatalog(core);
  if (catalogHit) return `${leadingSpace}${catalogHit}${trailingSpace}`;

  // 2. Regex dynamic templates
  for (const [pattern, replacer] of REGEX_EN) {
    const match = core.match(pattern);
    if (match) {
      return `${leadingSpace}${replacer(...match)}${trailingSpace}`;
    }
  }

  // 3. Composite separator decomposition (handles "Стадион · Плазма", "Кибер-Золото — ...", etc.)
  if (depth < 2) {
    const separators = [' · ', ' — ', ' | '];
    for (const sep of separators) {
      if (core.includes(sep)) {
        const parts = core.split(sep).map((part) => translateText(part, 'en', depth + 1));
        const joined = parts.join(sep);
        if (!CYRILLIC_RE.test(joined)) {
          return `${leadingSpace}${joined}${trailingSpace}`;
        }
      }
    }
  }

  // 4. Unicode-boundary-safe phrase substitution
  let result = core;
  for (const [re, en] of PHRASE_REPLACEMENTS) {
    result = result.replace(re, en);
  }

  // 5. Unicode-boundary-safe arcade glossary fallback
  if (CYRILLIC_RE.test(result)) {
    result = applyGlossaryFallback(result);
  }

  return `${leadingSpace}${result}${trailingSpace}`;
}

/**
 * Patches CanvasRenderingContext2D.prototype.fillText / strokeText / measureText once
 * so all 14 HTML5 canvas games seamlessly render English text when language === 'en'.
 */
let canvasPatched = false;
export function installCanvasI18nPatch(): void {
  if (canvasPatched || typeof window === 'undefined' || typeof CanvasRenderingContext2D === 'undefined') {
    return;
  }
  canvasPatched = true;
  const proto = CanvasRenderingContext2D.prototype;

  const origFillText = proto.fillText;
  proto.fillText = function patchedFillText(
    text: string,
    x: number,
    y: number,
    maxWidth?: number
  ) {
    const out = currentLangState === 'en' ? translateText(String(text), 'en') : text;
    if (maxWidth !== undefined) {
      return origFillText.call(this, out, x, y, maxWidth);
    }
    return origFillText.call(this, out, x, y);
  };

  const origStrokeText = proto.strokeText;
  proto.strokeText = function patchedStrokeText(
    text: string,
    x: number,
    y: number,
    maxWidth?: number
  ) {
    const out = currentLangState === 'en' ? translateText(String(text), 'en') : text;
    if (maxWidth !== undefined) {
      return origStrokeText.call(this, out, x, y, maxWidth);
    }
    return origStrokeText.call(this, out, x, y);
  };

  const origMeasureText = proto.measureText;
  proto.measureText = function patchedMeasureText(text: string) {
    const out = currentLangState === 'en' ? translateText(String(text), 'en') : text;
    return origMeasureText.call(this, out);
  };
}

interface LanguageContextValue {
  lang: AppLanguage;
  isEn: boolean;
  setLang: (next: AppLanguage) => void;
  toggleLang: () => void;
  t: (ru: string, en?: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  isEn: true,
  setLang: () => {},
  toggleLang: () => {},
  t: (ru, en) => (en !== undefined ? en : translateText(ru, 'en')),
});

const TRANSLATABLE_ATTRS = ['title', 'placeholder', 'aria-label'] as const;

function isInsideNoI18n(node: Node): boolean {
  const el = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
  return Boolean(el?.closest?.('[data-no-i18n="1"]'));
}

function translateDomSubtree(root: Node): void {
  if (currentLangState !== 'en' || isInsideNoI18n(root)) return;

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
  );

  const processNode = (node: Node) => {
    if (isInsideNoI18n(node)) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const parentTag = node.parentElement?.tagName;
      if (parentTag === 'SCRIPT' || parentTag === 'STYLE' || parentTag === 'CODE') return;
      const val = node.nodeValue;
      if (val && CYRILLIC_RE.test(val)) {
        const next = translateText(val, 'en');
        if (next !== val) {
          node.nodeValue = next;
        }
      }
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as Element;
      for (const attr of TRANSLATABLE_ATTRS) {
        const raw = el.getAttribute(attr);
        if (raw && CYRILLIC_RE.test(raw)) {
          const next = translateText(raw, 'en');
          if (next !== raw) {
            el.setAttribute(attr, next);
          }
        }
      }
    }
  };

  processNode(root);
  let cur = walker.nextNode();
  while (cur) {
    processNode(cur);
    cur = walker.nextNode();
  }
}

export const LanguageProvider: React.FC<{
  onLanguageChange?: (lang: AppLanguage) => void;
  children: React.ReactNode;
}> = ({ onLanguageChange, children }) => {
  const [lang, setLangState] = useState<AppLanguage>(() => getSavedLanguage());
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    installCanvasI18nPatch();
  }, []);

  const setLang = useCallback(
    (next: AppLanguage) => {
      setCurrentLanguageGlobal(next);
      setLangState(next);
      onLanguageChange?.(next);
    },
    [onLanguageChange]
  );

  const toggleLang = useCallback(() => {
    setLang(currentLangState === 'en' ? 'ru' : 'en');
  }, [setLang]);

  useEffect(() => {
    setCurrentLanguageGlobal(lang);
    onLanguageChange?.(lang);
    if (typeof document !== 'undefined') {
      document.title =
        lang === 'en'
          ? 'Atari Arcade 72 — 14 Classic & Boss I-I-Gor Games'
          : 'Atari Arcade 72 — 14 легендарных игр и режим И-И-горь';
    }
  }, [lang, onLanguageChange]);

  // Fast DOM text/attribute bridge for all 14 games & modals when lang === 'en'
  useEffect(() => {
    if (lang !== 'en') return;
    const root = containerRef.current;
    if (!root) return;

    translateDomSubtree(root);

    const observer = new MutationObserver((mutations) => {
      if (currentLangState !== 'en') return;
      for (const m of mutations) {
        if (m.type === 'characterData' && m.target && !isInsideNoI18n(m.target)) {
          const val = m.target.nodeValue;
          if (val && CYRILLIC_RE.test(val)) {
            const next = translateText(val, 'en');
            if (next !== val) m.target.nodeValue = next;
          }
        } else if (
          m.type === 'attributes' &&
          m.target instanceof Element &&
          m.attributeName &&
          !isInsideNoI18n(m.target)
        ) {
          const raw = m.target.getAttribute(m.attributeName);
          if (raw && CYRILLIC_RE.test(raw)) {
            const next = translateText(raw, 'en');
            if (next !== raw) m.target.setAttribute(m.attributeName, next);
          }
        } else if (m.type === 'childList') {
          m.addedNodes.forEach((n) => translateDomSubtree(n));
        }
      }
    });

    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['title', 'placeholder', 'aria-label'],
    });

    return () => observer.disconnect();
  }, [lang]);

  const t = useCallback(
    (ru: string, en?: string) => {
      if (lang === 'ru') return ru;
      return en !== undefined ? en : translateText(ru, 'en');
    },
    [lang]
  );

  const value = useMemo(
    () => ({
      lang,
      isEn: lang === 'en',
      setLang,
      toggleLang,
      t,
    }),
    [lang, setLang, toggleLang, t]
  );

  return React.createElement(
    LanguageContext.Provider,
    { value },
    React.createElement('div', { ref: containerRef, key: lang }, children)
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
