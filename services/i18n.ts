import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type AppLanguage = 'en' | 'ru';

const LOCAL_LANG_KEY = 'atari_arcade_lang_v1';
const CYRILLIC_RE = /[А-Яа-яЁё]/;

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

/**
 * Exact radio-comms English voice lines for every speakRussian() call across all 14 games & alerts.
 */
const VOICE_EXACT_EN: Record<string, string> = {
  'Внимание! Включён режим И-И-горь!': 'Attention! Boss I-I-Gor mode engaged! Watch your six!',
  'Муа-ха-ха-ха-ха! И-И-горь вас развёл! Играйте бесплатно!':
    'Muahahaha! I-I-Gor got you! Play for free, over!',
  'Вызов принят! Матч начинается!': 'Challenge accepted! Match starting now! Engage!',
  'Вас вызвали на онлайн-матч!': 'Incoming online duel challenge! Copy!',
  'Невероятно! Вы разгромили И-И-горя!': 'Unbelievable! You crushed I-I-Gor! Over!',
  'Ха-ха! И-И-горь не проигрывает!': 'Ha-ha! I-I-Gor never loses! Over and out!',
  'Перехват мяча!': 'Ball intercepted!',
  'Телепорт!': 'Teleport engaged!',
  'Ха-ха! Я поставил щит!': 'Ha-ha! Shield deployed!',
  'Лови два мяча!': 'Catch two balls!',
  'Мини-ракетка!': 'Mini paddle activated!',
  'Невероятно! Ты порвал туннель И-И-горя!': 'Incredible! You tore through I-I-Gor tunnel!',
  'Ха-ха-ха! Туннель И-И-горя слишком быстрый для тебя!':
    'Hahaha! I-I-Gor tunnel is too fast for you!',
  'Кручу туннель! Держись!': 'Spinning the tunnel! Hold tight!',
  'Лови дикий смаз!': 'Catch this curve slice!',
  'Призрачный шар!': 'Phantom ball incoming!',
  'Уменьшаю ракетку!': 'Shrinking your paddle!',
  'Не может быть! Ты перерезал мой неоновый след!':
    'No way! You cut across my neon light trail!',
  'Ха-ха! Мои лазерные стены не пробить!': 'Ha-ha! You cannot break my laser walls!',
  'Лови глюк-стену!': 'Deploying glitch wall!',
  'Оп, перепрыгнул!': 'Hah, jumped right over it!',
  'Джекпот! Ты сломал мой пинбол-автомат!': 'Jackpot! You broke my pinball machine!',
  'Шар улетел! Автомат И-И-горя победил!': 'Ball drained! I-I-Gor machine wins!',
  'Включаю магнит!': 'Engaging magnet field!',
  'Лови второй шар!': 'Catch the second ball!',
  'Ты зачистил весь мой 3D-колодец!': 'You cleared my entire 3D well!',
  'Вирусы захватили твой обод! Ха-ха!': 'Viruses took your rim! Ha-ha!',
  'Раскручиваю колодец!': 'Spinning up the well!',
  'Лови тройной десант!': 'Incoming triple drop!',
  'Невероятная баллистика! Ты обогнул все мои чёрные дыры!':
    'Insane ballistics! You curved around all my black holes!',
  'Гравитация И-И-горя сильнее тебя!': 'I-I-Gor gravity is stronger than you!',
  'Включаю белую дыру!': 'White hole engaged! Gravity inverted!',
  'Чёрная дыра на максимум!': 'Black hole to maximum power!',
  'Ты отрезал почти весь мой полигон!': 'You sliced off almost my entire grid!',
  'Квантовый вихрь перерезал твой луч!': 'Quantum vortex severed your beam!',
  'Вихрь И-И-горя ускоряется! Береги луч!': 'I-I-Gor vortex accelerating! Protect your beam!',
  'Вы разбили танковую армию И-И-горя!': 'You smashed I-I-Gor tank battalion!',
  'Ха-ха! Танк И-И-горя непобедим!': 'Ha-ha! I-I-Gor tank is invincible!',
  'Телепорт танка!': 'Tank teleporting!',
  'Лови рикошет!': 'Watch the ricochet!',
  'Броня включена!': 'Armor shields up!',
  'Вы взорвали арену И-И-горя!': 'You blew up I-I-Gor arena!',
  'Ха-ха! Мои бомбы круче!': 'Ha-ha! My bombs pack a bigger punch!',
  'Лови мега-бомбу!': 'Incoming mega bomb!',
  'Бомбы-обманки!': 'Decoy bombs deployed!',
  'Не достанешь!': 'Missed me!',
  'Вы съели весь лабиринт И-И-горя!': 'You devoured I-I-Gor entire maze!',
  'Призраки И-И-горя поймали вас!': 'I-I-Gor ghosts got you!',
  'Телепорт призрака!': 'Ghost teleport!',
  'Выключаю свет!': 'Cutting the lights!',
  'Пилюли не помогут!': 'Pellets will not save you!',
  'Ты зачистил все астероидные секторы И-И-горя!':
    'You cleared all I-I-Gor asteroid sectors!',
  'Космос И-И-горя слишком опасен!': 'I-I-Gor deep space is too dangerous!',
  'Лови метеоритный дождь!': 'Incoming meteor shower!',
  'Гравитационная воронка!': 'Gravity vortex active!',
  'Боевая тарелка в секторе!': 'Hostile saucer in sector!',
  'Крепость И-И-горя разрушена!': 'I-I-Gor fortress destroyed!',
  'Ха-ха! Стена И-И-горя устояла!': 'Ha-ha! I-I-Gor wall held strong!',
  'Восстанавливаю стену!': 'Rebuilding the wall!',
  'Магнитный перехват!': 'Magnetic intercept!',
  'Флот И-И-горя уничтожен!': 'I-I-Gor fleet annihilated!',
  'Галактика захвачена И-И-горем!': 'Galaxy conquered by I-I-Gor!',
  'Орбитальный залп!': 'Orbital barrage incoming!',
  'Гиперпрыжок флота!': 'Fleet hyperjump!',
  'Подкрепление!': 'Reinforcements inbound!',
  'Вы перехитрили змею И-И-горя!': 'You outsmarted I-I-Gor snake!',
  'И-И-горь обвил вас вокруг пальца!': 'I-I-Gor wrapped right around you!',
  'Ставлю лазерные преграды!': 'Deploying laser barriers!',
  'Включаю турбо-скорость!': 'Engaging turbo speed!',
  'Проверка связи! Рация Аркады 72 на приёме! К бою готов!':
    'Radio check! Arcade 72 comms online and loud and clear! Ready for combat, over!',
  'Мой хвост длиннее!': 'My tail is longer!',
};

export function translateVoiceLine(ruText: string): string {
  const trimmed = ruText.trim();
  const normalizeBossPronunciation = (line: string) =>
    line.replace(/\bI-I-Gor\b/gi, 'Ee-Ee-gor');

  if (VOICE_EXACT_EN[trimmed]) {
    return normalizeBossPronunciation(VOICE_EXACT_EN[trimmed]);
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
 * Exact full-string UI, Modal, Docs, Theme & Game Arena translations (RU -> EN).
 */
const EXACT_EN: Record<string, string> = {
  // Navigation & Core Chrome
  'Против ИИ': 'Vs CPU',
  'И-И-горь': 'I-I-Gor',
  '«И-И-горь»': '"I-I-Gor"',
  'На двоих': '2 Players',
  'Онлайн 1 на 1': 'Online 1v1',
  'Онлайн': 'Online',
  'Рейтинг 🪙': 'Rich List 🪙',
  'Рейтинг': 'Rankings',
  'Против компьютера': 'Vs Computer',
  'Режим И-И-горь': 'I-I-Gor Mode',
  'РЕЖИМ И-И-ГОРЬ': 'I-I-GOR MODE',
  'ИГРА НА ДВОИХ': 'LOCAL 2P',
  'ОНЛАЙН 1 НА 1': 'ONLINE 1V1',
  'ТАБЛИЦА РЕКОРДОВ': 'LEADERBOARD',
  'Игрок 1': 'Player 1',
  'Игрок 2': 'Player 2',
  'Игрок': 'Player',
  'Соперник': 'Opponent',
  'Вы': 'You',
  '· Вы': '· You',
  'Выйти': 'Sign Out',
  'Войти': 'Sign In',
  'Войти через Google': 'Sign in with Google',
  'Войти через Google и открыть рейтинг': 'Sign in with Google to view Rankings',
  'Войти и открыть общий рейтинг': 'Sign in to open Global Rankings',
  'Войти через Google и открыть онлайн-список': 'Sign in with Google to enter Online Lobby',
  'Загрузка...': 'Loading...',
  'Закрыть': 'Close',
  'Отмена': 'Cancel',
  'Сохранить': 'Save',
  'Применить': 'Apply',
  'Готово': 'Done',
  'ГОТОВ': 'READY',
  'ВКЛ': 'ON',
  'ВЫКЛ': 'OFF',
  'Пауза': 'Pause',
  'ПАУЗА': 'PAUSED',
  'Продолжить': 'Resume',
  'Заново': 'Restart',
  'Реванш': 'Rematch',
  'Старт': 'Start',
  'Играть': 'Play',
  'Играть!': 'Play!',
  'Начать игру': 'Start Game',
  'Начать матч': 'Start Match',
  'Сыграть ещё раз': 'Play Again',
  'Во весь экран': 'Fullscreen',
  'Во весь экран (F)': 'Fullscreen (F)',
  'Во весь экран (клавиша F)': 'Fullscreen (Key F)',
  'Полноэкранный режим (клавиша F)': 'Fullscreen Mode (Key F)',
  'Свернуть': 'Exit Fullscreen',
  'Свернуть (Esc / F)': 'Exit Fullscreen (Esc / F)',
  'Звук': 'Audio',
  'Музыка': 'Music',
  'Эффекты': 'SFX',
  'Включить звук': 'Unmute Audio',
  'Выключить звук': 'Mute Audio',
  'Включить музыку': 'Enable Music',
  'Выключить музыку': 'Disable Music',
  'Трек': 'Track',
  'Тема': 'Theme',
  'Вид': 'View',
  'Сложность': 'Difficulty',
  'До побед': 'Win Score',
  'Счёт': 'Score',
  'Очки': 'Score',
  'Жизни': 'Lives',
  'Жизни:': 'Lives:',
  'Волна': 'Wave',
  'Волна:': 'Wave:',
  'Уровень': 'Level',
  'Уровень:': 'Level:',
  'Раунд': 'Round',
  'Серия': 'Rally',
  'Макс. серия': 'Best Rally',
  'Победы': 'Wins',
  'Поражения': 'Losses',
  'Время': 'Time',
  'Скорость': 'Speed',
  'Победа!': 'Victory!',
  'ПОБЕДА!': 'VICTORY!',
  'ПОРАЖЕНИЕ': 'DEFEAT',
  'ИГРА ОКОНЧЕНА': 'GAME OVER',
  'НИЧЬЯ': 'DRAW',
  'Влево': 'Left',
  'Вправо': 'Right',
  'Вверх': 'Up',
  'Вниз': 'Down',
  'Огонь': 'Fire',
  'Прыжок': 'Jump',
  'Бомба': 'Bomb',
  'Ставка': 'Stake',
  'Без ставки': 'No Stake',
  '· Без ставки': '· No Stake',
  '· Дружеский матч': '· Friendly Match',
  'Аватарка': 'Avatar',
  'Сменить аватар': 'Change Avatar',
  'Бабло (Токены)': 'Tokens (Bank)',
  'По баблу 🪙': 'By Tokens 🪙',
  'По рейтингу': 'By Rating',
  'Босс И-И-горь': 'Boss I-I-Gor',
  'БОСС И-И-ГОРЬ': 'BOSS I-I-GOR',
  'Обновить': 'Refresh',
  'Принять!': 'Accept!',
  'Принять и играть!': 'Accept & Play!',
  'Докупить 🪙': 'Top Up 🪙',
  'Снять заявку': 'Cancel Slot',
  'Тест сигнала': 'Test Signal',
  'Рация (Тест)': 'Radio Check',
  'Фон-уведомления ВКЛ': 'Desktop Alerts ON',
  'Уведомления заблокированы': 'Alerts Blocked',
  'Вкл. фон-уведомления': 'Enable Desktop Alerts',
  'Купить токены ($10 = 10к)': 'Buy Tokens ($10 = 10k)',
  'Докупить бабло ($10)': 'Top Up Tokens ($10)',
  'Симуляция проигрыша': 'Loss Simulator',
  'Как задеплоить на GitHub и Netlify': 'Deploy Guide (GitHub & Netlify)',
  'Версия и документация проекта': 'Project Version & Docs',
  'Открыть историю версий и документацию проекта': 'Open version history & project docs',
  'Нажмите, чтобы загрузить или сменить аватарку': 'Click to upload or change your avatar',
  'Нажмите, чтобы загрузить или выбрать аватарку': 'Click to upload or choose an avatar',
  'Нажмите, чтобы сменить аватарку': 'Click to change avatar',
  'Закрыть оповещение': 'Dismiss alert',
  'Вас вызвали в онлайн-игру!': 'Incoming Online Duel Challenge!',
  'Вас вызвали на матч! Нажмите, чтобы сразу начать:': 'You were challenged! Click to start immediately:',
  'ВЫЗОВ ПРИНЯТ! В БОЙ!': 'CHALLENGE ACCEPTED! FIGHT!',
  'ВЫЗОВ ПРИНЯТ! МАТЧ НАЧИНАЕТСЯ!': 'CHALLENGE ACCEPTED! MATCH STARTING!',
  'ТЕСТ СИГНАЛА — ВЫЗОВ ПРИНЯТ!': 'SIGNAL TEST — CHALLENGE ACCEPTED!',
  'ТЕСТ СИГНАЛА: ВЫЗОВ ПРИНЯТ!': 'SIGNAL TEST: CHALLENGE ACCEPTED!',
  'Сигнал вызова наготове:': 'Match Signal Armed:',
  'Авто-сигнал и активация экрана:': 'Auto-Signal & Screen Wake:',
  'при принятии вызова сработает громкий звук, голос, вспышка экрана и автопереход на арену.':
    'when accepted, plays loud arcade alarm, radio voice, screen flash & switches to the arena.',
  'Рейтинг игроков скрыт': 'Leaderboard Hidden',
  'Вы вышли из аккаунта. Войдите через Google, чтобы открыть общий рейтинг игроков, балансы токенов и таблицу побед.':
    'You are signed out. Sign in with Google to view the global leaderboard, token balances, and win records.',

  // Hero & Themes
  'ATARI ARCADE — 14 ЛЕГЕНДАРНЫХ ИГР': 'ATARI ARCADE — 14 LEGENDARY GAMES',
  'РЕЖИМ И-И-ГОРЬ: ПЕРЕХВАТЫ, ЧИТЫ И 6 АВТОРСКИХ ИГР':
    'I-I-GOR BOSS MODE: CHEATS, TRICKS & 6 SIGNATURE GAMES',
  '6 хитов И-И-горя (Гипер-Сквош 3D, Трон-Байки, Глитч-Пинбол, Туннель-Темпест 3D, Грави-Рогатка, Свет-Крой 81) + 8 классик Atari':
    '6 I-I-Gor Originals (Hyper-Squash 3D, Tron Bikes, Glitch Pinball, Tunnel Tempest 3D, Gravity Slingshot, Light Cut 81) + 8 Atari Classics',
  'Atari 1972': 'Atari 1972',
  'Супер Модерн': 'Super Modern',
  'Nano Banana 3': 'Nano Banana 3',
  'Новый дизайн': 'New Arena',
  'Сгенерировать новый дизайн арены': 'Generate new procedural arena design',
  'Сгенерировать новый случайный дизайн арены': 'Generate new random arena design',
  'Случайный дизайн — меняет геометрию поля, формы объектов и палитру':
    'Random arena — changes geometry, shapes, and color palette',
  'Включить или выключить CRT-линии кинескопа': 'Toggle retro CRT scanlines',
  'Включить или выключить эффект полёта по туннелю': 'Toggle 3D tunnel flight motion',
  'Базовый зал Atari Arcade 72': 'Classic Atari Arcade 72 Hall',
  'Кибер-Золото': 'Cyber Gold',
  'Био-Океан': 'Bio Ocean',
  'Синт-Туманность': 'Synth Nebula',
  'Вулкан-Мех': 'Volcanic Mech',
  'Вейпор-Храм': 'Vapor Temple',
  'Обсидиан и расплавленное золото': 'Obsidian & Molten Gold',
  'Сапфировое стекло и неоновый риф': 'Sapphire Glass & Neon Reef',
  'Бархатный космос и звёздная пыль': 'Velvet Cosmos & Stardust',
  'Базальтовая броня и магма': 'Basalt Armor & Magma',
  'Полированный нефрит и филигрань': 'Polished Jade & Filigree',
  'Ар-деко': 'Art Deco',
  'Аркада 72': 'Arcade 72',

  // 14 Game Titles & Short Labels
  'Гипер-Сквош 3D': 'Hyper-Squash 3D',
  'Гипер-Сквош': 'Hyper-Squash',
  'Гипер-сквош И-И-горя 3D Туннель': "I-I-Gor's Hyper-Squash 3D Tunnel",
  'Трон-Байки': 'Tron Bikes',
  'Трон-Байки 82': 'Tron Bikes 82',
  'Глитч-Пинбол': 'Glitch Pinball',
  'Глитч-Пинбол И-И-горя': "I-I-Gor's Glitch Pinball",
  'Туннель-Темпест 3D': 'Tunnel Tempest 3D',
  'Туннель-Темпест': 'Tunnel Tempest',
  'Грави-Рогатка': 'Gravity Slingshot',
  'Грави-Рогатка И-И-горя': "I-I-Gor's Gravity Slingshot",
  'Свет-Крой 81': 'Light Cut 81',
  'Свет-Крой': 'Light Cut',
  'Пинг-Понг 72': 'Pong 72',
  'Пинг-Понг': 'Pong',
  'Танчики': 'Tank Battle',
  'Танчики 74': 'Tank Battle 74',
  'Бомбермен': 'Bomberman',
  'Бомбермен 83': 'Bomberman 83',
  'Пакман': 'Pac-Man',
  'Пакман 80': 'Pac-Man 80',
  'Астероиды': 'Asteroids',
  'Астероиды 79': 'Asteroids 79',
  'Астероиды Atari 1979': 'Atari Asteroids 1979',
  'Арканоид': 'Breakout',
  'Арканоид 76': 'Breakout 76',
  'Арканоид Atari Breakout': 'Atari Breakout',
  'Захватчики': 'Space Invaders',
  'Захватчики 78': 'Space Invaders 78',
  'Космические Захватчики': 'Space Invaders',
  'Space Invaders Космические Захватчики': 'Space Invaders',
  'Змейка': 'Snake Duel',
  'Змейка 76': 'Snake Duel 76',

  // Difficulties
  'Новичок': 'Rookie',
  'Аркадный': 'Arcade',
  'Про': 'Pro',
  'Аркадный Про': 'Arcade Pro',
  'Бомбер-новичок': 'Bomber Rookie',
  'Аркадные боты': 'Arcade Bots',
  'Аркадный полк': 'Arcade Regiment',
  'Аркадный соперник': 'Arcade Rival',
  'Аркадный темп': 'Arcade Pace',
  'Глубокий космос': 'Deep Space',

  // Lobby, Online, GDPR, Leaderboard
  'Подключение к онлайн-залу...': 'Connecting to online hall...',
  'Онлайн-список игроков · Без кодов': 'Live Online Player List · Zero Codes',
  'GDPR и защита от спама': 'GDPR & Anti-Spam Protection',
  'В списке публикуются только ваш игровой ник, аватарка, выбранная игра и ставка. Почта Google, реальное имя и IP-адрес скрыты. В любой момент можно удалить профиль одной кнопкой по правилам GDPR.':
    'Only your callsign, avatar, chosen game, and stake appear in the list. Your Google email, real name, and IP remain private. Delete your online profile in 1 click anytime (GDPR).',
  'Ваш баланс токенов': 'Your Token Balance',
  'Ваш банк токенов (старт 10 000 🪙, докупка $10 = 10к)':
    'Your token bank (10,000 🪙 start, top-up $10 = 10k)',
  'Ваш профиль в рейтинге бабла': 'Your Rich List Profile',
  'Таблица рейтинга · У кого сколько бабла': 'Rich List Leaderboard · Top Token Holders',
  'Ваша заявка в списке игроков': 'Your Live Match Slot',
  'Укажите игру и ставку — вы появитесь в списке ниже. Любой игрок сможет нажать на вас и сразу начать игру без кодов!':
    'Pick a game and stake — you appear in the list below. Any player can click you to start a match instantly with zero codes!',
  'Ваш ник': 'Your Callsign',
  'Ваш ник (без ссылок)': 'Your Callsign (no links)',
  'Ваша ставка:': 'Your Stake:',
  'В сети сейчас': 'Online Now',
  'Офлайн': 'Offline',
  'В зале': 'In Lobby',
  'По выбранному фильтру пока нет игроков.': 'No players found for this filter yet.',
  'GDPR и антиспам подтверждены — вы в списке игроков!':
    'GDPR & anti-spam confirmed — you are live in the lobby!',
  'Все ваши онлайн-данные (профиль, рекорды, заявки) удалены по GDPR.':
    'All your online data (profile, scores, slots) has been erased per GDPR.',
  'Аватарка обновлена — теперь она видна во всех 14 играх и рейтинге!':
    'Avatar updated — now visible across all 14 games & the leaderboard!',
  'Вы в списке готовых игроков — любой может нажать на вас и сразу начать игру!':
    'You are listed as ready — anyone can click your slot to start playing!',
  'Вызов отправлен игроку! Как только он нажмёт «Принять», матч сразу начнётся.':
    'Challenge sent! As soon as they click Accept, the match starts immediately.',
  'Заявка снята.': 'Match slot canceled.',
  'Игрок уже начал другой матч или снял заявку. Выберите другого соперника!':
    'That player already started another match or canceled. Pick another rival!',
  'Не удалось войти через Google. Попробуйте ещё раз.':
    'Could not sign in with Google. Please try again.',
  'Не удалось опубликовать заявку. Проверьте интернет и попробуйте снова.':
    'Could not publish match slot. Check your connection and try again.',
  'Не удалось сохранить позывной. Проверьте соединение с сетью.':
    'Could not save callsign. Check your network connection.',
  'Добавьте этот домен в Firebase Authorized Domains (см. инструкцию GitHub/Netlify).':
    'Add this domain to Firebase Authorized Domains (see GitHub/Netlify Deploy Guide).',
  'Фоновые уведомления включены — вы точно не пропустите принятый вызов!':
    'Desktop alerts enabled — you will never miss an accepted challenge!',
  'Уведомления браузера отключены в настройках — звуковой сигнал и вспышка экрана продолжат работать.':
    'Browser notifications are blocked — the loud alarm sound and screen flash still work.',
  'Нет связи с сервером Firebase. Проверьте интернет.':
    'Cannot reach Firebase server. Check your internet connection.',
  'Нет прав доступа или потеряно соединение с сервером игры.':
    'Access denied or lost connection to the game server.',
  'Временная ошибка при обновлении игрового состояния.':
    'Temporary error while syncing game state.',
  'Антиспам: скрыть игрока из списка': 'Anti-spam: mute player from list',
  'Баланс после пополнения': 'Balance after top-up',
  'Базовый курс: $10 = 10к токенов': 'Base rate: $10 = 10k tokens',
  'Двойной стек для крупных ставок': 'Double stack for high-stakes matches',
  'Выбор и загрузка аватара игрока': 'Choose & Upload Player Avatar',
  'Выберите изображение (JPG, PNG или WebP).': 'Choose an image file (JPG, PNG, or WebP).',
  'Файл слишком большой (максимум 15 МБ).': 'File is too large (max 15 MB).',
  'Браузер не поддерживает обработку изображений.': 'Browser does not support image processing.',

  // Tricks & Skills (Keys 1-4)
  '[1] Веер x5': '[1] Fan x5',
  '[1] Веер-залп': '[1] Spread Shot',
  '[1] Мега-бомба': '[1] Mega Bomb',
  '[1] Мульти-мяч x3': '[1] Multi-Ball x3',
  '[1] Нова-взрыв': '[1] Nova Blast',
  '[1] Призрак 4.5с': '[1] Ghost 4.5s',
  '[1] Супер-пилюля': '[1] Power Pellet',
  '[2] Варп-прыжок': '[2] Warp Jump',
  '[2] Детонатор': '[2] Detonator',
  '[2] Лазер-пробой': '[2] Laser Pierce',
  '[2] Огненный шар': '[2] Fireball',
  '[2] Орбит-удар': '[2] Orbital Strike',
  '[2] Сброс хвоста': '[2] Tail Drop',
  '[2] Тройной лазер': '[2] Triple Laser',
  '[3] Заморозка 4.5с': '[3] Freeze 4.5s',
  '[3] Заморозка 4с': '[3] Freeze 4s',
  '[3] Лёд + турбо': '[3] Ice + Turbo',
  '[3] Слоу-мо + лёд': '[3] Slow-Mo + Ice',
  '[3] Стазис 4.5с': '[3] Stasis 4.5s',
  '[4] Броня + мощь': '[4] Armor + Power',
  '[4] Залп + мега-щит': '[4] Salvo + Mega Shield',
  '[4] Золотой дождь': '[4] Golden Rain',
  '[4] Золотой щит': '[4] Golden Shield',
  '[4] Щит + бункеры': '[4] Shield + Bunkers',
  '[4] Щит + ремонт': '[4] Shield + Repair',
  '[4] Щит 6с': '[4] Shield 6s',

  // Common Arena Banners & Statuses
  'РЕЖИМ И-И-ГОРЬ АКТИВЕН — ОСТОРОЖНО, ЧИТЫ ВРАГА!':
    'I-I-GOR MODE ACTIVE — WATCH OUT FOR BOSS CHEATS!',
  'РЕЖИМ И-И-ГОРЬ АКТИВЕН': 'I-I-GOR MODE ACTIVE',
  'ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ!': 'WARNING! BOSS I-I-GOR MODE ENGAGED!',
  'Внимание: включён режим И-И-горь!': 'Warning: Boss I-I-Gor Mode Active!',
  'ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ: МЕГА-БОМБЫ И ТЕЛЕПОРТЫ!':
    'WARNING! I-I-GOR MODE: MEGA BOMBS & TELEPORTS!',
  'ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ: ЧИТ-ТАНК С ТЕЛЕПОРТОМ!':
    'WARNING! I-I-GOR MODE: TELEPORTING CHEAT TANK!',
  'ВНИМАНИЕ! РЕЖИМ И-И-ГОРЬ: ЛАЗЕРНЫЕ СТЕНЫ И ТУРБО-УСКОРЕНИЕ!':
    'WARNING! I-I-GOR MODE: LASER WALLS & TURBO SPEED!',
  'АВТО-МАГНИТ ПРИТЯГИВАЕТ МЯЧ К РАКЕТКЕ!': 'AUTO-MAGNET PULLING BALL TO PADDLE!',
  'АВТОМАТ И-И-ГОРЯ ВЗЛОМАН!': 'I-I-GOR PINBALL MACHINE HACKED!',
  'АРКАНОИД · РЕЖИМ И-И-ГОРЬ': 'BREAKOUT · I-I-GOR MODE',
  'АСТЕРОИДЫ (ATARI 1979)': 'ASTEROIDS (ATARI 1979)',
  'АСТЕРОИДЫ · РЕЖИМ И-И-ГОРЬ': 'ASTEROIDS · I-I-GOR MODE',
  'БАЙК РАЗБИТ': 'BIKE CRASHED',
  'БОМБЕРМЕН (ARCADE 83)': 'BOMBERMAN (ARCADE 83)',
  'БОМБЕРМЕН · РЕЖИМ И-И-ГОРЬ': 'BOMBERMAN · I-I-GOR MODE',
  'БОНУС ВИШНЯ +300!': 'CHERRY BONUS +300!',
  'БРОНЯ 5с + УСИЛЕНИЕ БОМБ!': 'ARMOR 5s + BOMB POWERUP!',
  'ВАРП-ПРЫЖОК В БЕЗОПАСНОСТЬ!': 'WARP JUMP TO SAFETY!',
  'ВИРУСНЫЙ ДЕСАНТ И-И-ГОРЯ ИЗ ГЛУБИНЫ!': 'I-I-GOR VIRUS SWARM FROM THE DEPTHS!',
  'ВИХРЬ И-И-ГОРЯ ЗАМОРОЖЕН НА 4.5 СЕК!': 'I-I-GOR VORTEX FROZEN FOR 4.5s!',
  'ВОЛНА ЗАЧИЩЕНА!': 'WAVE CLEARED!',
  'ВРАГИ ЗАМОРОЖЕНЫ НА 4с!': 'ENEMIES FROZEN FOR 4s!',
  'ВЫ ПОПАЛИ ПОД ВЗРЫВ!': 'CAUGHT IN THE BLAST!',
  'ГИПЕР-СКВОШ · БОСС И-И-ГОРЬ': 'HYPER-SQUASH · BOSS I-I-GOR',
  'ГИПЕР-СКВОШ И-И-ГОРЯ (3D ATARI)': "I-I-GOR'S HYPER-SQUASH (3D ATARI)",
  'ГИПЕР-СМАЗ x3 ЗАРЯЖЕН НА СЛЕДУЮЩИЙ УДАР!': 'HYPER-SLICE x3 CHARGED FOR NEXT HIT!',
  'ГИПЕР-СМАЗ x3! МЯЧ РЕЖЕТ ПРОСТРАНСТВО!': 'HYPER-SLICE x3! BALL TEARS SPACE!',
  'ГИПЕРПРЫЖОК!': 'HYPERJUMP!',
  'ГЛИТЧ-ПИНБОЛ · БОСС И-И-ГОРЬ': 'GLITCH PINBALL · BOSS I-I-GOR',
  'ГЛИТЧ-ПИНБОЛ И-И-ГОРЯ (1977)': "I-I-GOR'S GLITCH PINBALL (1977)",
  'ГОЛ ИГРОКА 1!': 'PLAYER 1 GOAL!',
  'ГОЛ ИГРОКА 2!': 'PLAYER 2 GOAL!',
  'ГРАВИ-РОГАТКА · БОСС И-И-ГОРЬ': 'GRAVITY SLINGSHOT · BOSS I-I-GOR',
  'ГРАВИ-РОГАТКА И-И-ГОРЯ (1977)': "I-I-GOR'S GRAVITY SLINGSHOT (1977)",
  'ГРАВИ-РОГАТКА И-И-ГОРЯ: ЗАКРУЧИВАЙ ПЛАЗМУ ВОКРУГ ЧЁРНЫХ ДЫР!':
    "I-I-GOR'S GRAVITY SLINGSHOT: CURVE PLASMA AROUND BLACK HOLES!",
  'ГРАВИ-ЩИТ ОТРАЖАЕТ ТОРПЕДЫ 6 СЕК!': 'GRAVITY SHIELD DEFLECTS TORPEDOES FOR 6s!',
  'ДИКИЙ МУЛЬТИБОЛ x3!': 'WILD MULTIBALL x3!',
  'ДИСТАНЦИОННЫЙ ПОДРЫВ!': 'REMOTE DETONATION!',
  'ДУЭЛЬ-ГОЛЫ': 'DUEL GOALS',
  'ЗАРЯД ПРЫЖКА ВОССТАНОВЛЕН! +120': 'JUMP CHARGE RESTORED! +120',
  'ЗАТМЕНИЕ И-И-ГОРЯ: СВЕТ В ЛАБИРИНТЕ ПОГАС НА 2.5с!':
    'I-I-GOR BLACKOUT: MAZE LIGHTS OUT FOR 2.5s!',
  'ЗАХВАТЧИКИ · РЕЖИМ И-И-ГОРЬ': 'SPACE INVADERS · I-I-GOR MODE',
  'ЗЕМЛЯ ЗАХВАЧЕНА': 'EARTH INVADED',
  'ЗМЕЙКА · РЕЖИМ И-И-ГОРЬ': 'SNAKE DUEL · I-I-GOR MODE',
  'ЗМЕЙКА ДУЭЛЬ (ATARI 1976)': 'SNAKE DUEL (ATARI 1976)',
  'ЗМЕЯ И-И-ГОРЯ ЗАМОРОЖЕНА НА 4с!': 'I-I-GOR SNAKE FROZEN FOR 4s!',
  'ЗОЛОТОЕ ЯБЛОКО! ТУРБО-УСКОРЕНИЕ!': 'GOLDEN APPLE! TURBO BOOST!',
  'ЗОЛОТОЙ ЩИТ НА 6с!': 'GOLDEN SHIELD FOR 6s!',
  'ЗОЛОТЫЕ ЯБЛОКИ + КОНТРОЛЬ СКОРОСТИ!': 'GOLDEN APPLES + SPEED CONTROL!',
  'И-И-ГОРЬ ВКЛЮЧИЛ ГРАВИТАЦИОННУЮ ВОРОНКУ В ЦЕНТРЕ!':
    'I-I-GOR ACTIVATED CENTRAL GRAVITY VORTEX!',
  'И-И-ГОРЬ ВКЛЮЧИЛ ОГНЕУПОРНЫЙ ЩИТ!': 'I-I-GOR ACTIVATED FIREPROOF SHIELD!',
  'И-И-ГОРЬ ВКЛЮЧИЛ ЧИТ-БРОНЮ НА 3 СЕК!': 'I-I-GOR ACTIVATED CHEAT ARMOR FOR 3s!',
  'И-И-ГОРЬ ВЫЗВАЛ МЕТЕОРИТНЫЙ ШТОРМ!': 'I-I-GOR SUMMONED A METEOR STORM!',
  'И-И-ГОРЬ ВЫПУСТИЛ БОЕВОЕ НЛО!': 'I-I-GOR DEPLOYED A BATTLE UFO!',
  'И-И-ГОРЬ ЗАГНАЛ ТЕБЯ В ЛОВУШКУ!': 'I-I-GOR TRAPPED YOU!',
  'И-И-ГОРЬ ЗАКРУТИЛ МЯЧ ПО ДУГЕ В СТИЛЕ АТАРИ!': 'I-I-GOR CURVED THE BALL ATARI-STYLE!',
  'И-И-ГОРЬ ЗАМОРОЖЕН + СЛОУ-МО!': 'I-I-GOR FROZEN + SLOW-MO!',
  'И-И-ГОРЬ ИНВЕРТИРОВАЛ ГРАВИТАЦИЮ В БЕЛУЮ ДЫРУ (ОТТАЛКИВАНИЕ)!':
    'I-I-GOR INVERTED GRAVITY INTO A WHITE HOLE (REPULSION)!',
  'И-И-ГОРЬ УСИЛИЛ ЧЁРНУЮ ДЫРУ!': 'I-I-GOR SUPERCHARGED A BLACK HOLE!',
  'ОГНЕННЫЙ ШАР СКВОЗЬ КИРПИЧИ!': 'FIREBALL SMASHING THROUGH BRICKS!',
  'ОГНЕННЫЙ ШАР! БАМПЕРЫ ДАЮТ x3 ОЧКОВ!': 'FIREBALL! BUMPERS AWARD x3 POINTS!',
  'ПРИЗРАК СКВОЗЬ СТЕНЫ НА 4.5с!': 'GHOST PHASE THROUGH WALLS FOR 4.5s!',
  'ПРИЗРАКИ ЗАМОРОЖЕНЫ НА 4.5с!': 'GHOSTS FROZEN FOR 4.5s!',
  'ПРОКЛЯТИЕ И-И-ГОРЯ: ВАША РАКЕТКА УМЕНЬШЕНА!': 'I-I-GOR CURSE: YOUR PADDLE SHRUNK!',
  'ПРОКЛЯТИЕ И-И-ГОРЯ: СТЕКЛЯННАЯ РАКЕТКА СЖАЛАСЬ!': 'I-I-GOR CURSE: GLASS PADDLE SHRUNK!',
  'СЛОУ-МО + ЗАМОРОЗКА И-И-ГОРЯ!': 'SLOW-MO + I-I-GOR FROZEN!',
  'СЛОУ-МО КОЛОДЕЦ + ЗАМОРОЗКА И-И-ГОРЯ!': 'SLOW-MO WELL + I-I-GOR FROZEN!',
  'СОПЕРНИК ЗАКРУТИЛ ТОРПЕДУ В ТЕБЯ!': 'RIVAL CURVED A TORPEDO INTO YOU!',
  'СУПЕР-ПИЛЮЛЯ 7с! ЕШЬТЕ ПРИЗРАКОВ!': 'POWER PELLET 7s! EAT THE GHOSTS!',
  'СУПЕР-ПИЛЮЛЯ! ОХОТА НА ПРИЗРАКОВ!': 'POWER PELLET! GHOST HUNT!',
  'СЮРПРИЗ И-И-ГОРЯ: ВБРОШЕН ДОПОЛНИТЕЛЬНЫЙ ШАР!': 'I-I-GOR SURPRISE: EXTRA BALL DROPPED!',
  'ТЕРРИТОРИЯ И-И-ГОРЯ ЗАХВАЧЕНА!': 'I-I-GOR TERRITORY CAPTURED!',
  'ТРОН-БАЙКИ И-И-ГОРЯ: ПРЫГАЙ ЧЕРЕЗ ЛАЗЕРЫ (ПРОБЕЛ) И ЗАГОНЯЙ БОССА В УГОЛ!':
    "I-I-GOR'S TRON BIKES: JUMP LASERS (SPACE) & CORNER THE BOSS!",
  'ТУРБО-РАУНД! УСКОРЕНИЕ И БЫСТРЫЙ ФИТИЛЬ!': 'TURBO ROUND! SPEED UP & FAST FUSE!',
  'ТУРБО-РЫВОК И-И-ГОРЯ: СКОРОСТЬ РЕЗКО ВЫРОСЛА!': 'I-I-GOR TURBO SURGE: SPEED SPIKED!',
  'ФИНТ И-И-ГОРЯ: ЗАПУЩЕН ФАНТОМ-ОБМАНКА!': 'I-I-GOR TRICK: PHANTOM DECOY LAUNCHED!',
  'ФИНТ И-И-ГОРЯ: ПОЯВИЛИСЬ ФАНТОМНЫЕ БОМБЫ-ОБМАНКИ!':
    'I-I-GOR TRICK: PHANTOM DECOY BOMBS SPAWNED!',
  'ФИНТ И-И-ГОРЯ: ТЕЛЕПОРТ МЯЧА ЧЕРЕЗ ПОРТАЛ!': 'I-I-GOR TRICK: PORTAL BALL TELEPORT!',
  'ФЛОТ ЗАМОРОЖЕН + ТУРБО-ОГОНЬ!': 'FLEET FROZEN + TURBO FIRE!',
  'ХВОСТ УКОРОЧЕН И СТЕНЫ ОЧИЩЕНЫ!': 'TAIL SHORTENED & WALLS CLEARED!',
  'ЧИТ И-И-ГОРЯ: ВЕЕР РИКОШЕТНЫХ СНАРЯДОВ!': 'I-I-GOR CHEAT: RICOCHET SPREAD SHOT!',
  'ЧИТ И-И-ГОРЯ: МАССИРОВАННЫЙ ПЛАЗМА-ЗАЛП!': 'I-I-GOR CHEAT: MASSIVE PLASMA SALVO!',
  'ЧИТ И-И-ГОРЯ: МЯЧ МЕРЦАЕТ КАК СТАРЫЙ КИНЕСКОП!': 'I-I-GOR CHEAT: CRT FLICKER BALL!',
  'ЩИТ + БУНКЕРЫ ВОССТАНОВЛЕНЫ!': 'SHIELD + BUNKERS RESTORED!',
  'ЩИТ МЕЖДУ ФЛИППЕРАМИ НА 7.5 СЕК!': 'CENTER FLIPPER SHIELD FOR 7.5s!',
  'ЩИТ-ТАРАН! ПРОБИВАЙ ЛЮБЫЕ СТЕНЫ!': 'RAMMING SHIELD! SMASH ANY WALL!',
  'ЭНЕРГО-ЩИТ ОБОДА НА 6.5 СЕК!': 'RIM ENERGY SHIELD FOR 6.5s!',
  'Онлайн-дуэль началась! Идёт синхронизация ракеток...':
    'Online duel started! Syncing paddles...',

  // Win Conditions & Game Guides
  'Уровни и скорость ускоряются автоматически по ходу игры':
    'Levels and speed accelerate automatically as you play',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ЗАХВАТИ 75% ПОЛЯ НА 2 УРОВНЯХ (УР. 1/2 И 2/2)!':
    'GOAL VS I-I-GOR: CAPTURE 75% AREA ON 2 LEVELS (LVL 1/2 & 2/2)!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ЗАЧИСТИ 3 СЕКТОРА АСТЕРОИДОВ (1/3, 2/3, 3/3)!':
    'GOAL VS I-I-GOR: CLEAR 3 ASTEROID SECTORS (1/3, 2/3, 3/3)!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: НАБЕРИ 12 000 ОЧКОВ (СОБИРАЙ «И-И-Г-О-Р» ДЛЯ x3)!':
    'GOAL VS I-I-GOR: SCORE 12,000 PTS (SPELL "I-I-G-O-R" FOR x3)!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: НАБЕРИ 3 500 ОЧКОВ В 3D-ТУННЕЛЕ (4 ЖИЗНИ)!':
    'GOAL VS I-I-GOR: SCORE 3,500 PTS IN THE 3D TUNNEL (4 LIVES)!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ПРОЙДИ 4 ВОЛНЫ (56 ВИРУСОВ) ЗА 4 ЖИЗНИ!':
    'GOAL VS I-I-GOR: SURVIVE 4 WAVES (56 VIRUSES) WITH 4 LIVES!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: РАЗБЕЙ 2 УРОВНЯ КИРПИЧЕЙ (УР. 1/2 И 2/2) ЗА 4 ЖИЗНИ!':
    'GOAL VS I-I-GOR: CLEAR 2 BRICK LEVELS (LVL 1/2 & 2/2) WITH 4 LIVES!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: СЪЕШЬ ВСЕ ТОЧКИ В 2 ЛАБИРИНТАХ (УР. 1/2 И 2/2)!':
    'GOAL VS I-I-GOR: EAT ALL DOTS IN 2 MAZES (LVL 1/2 & 2/2)!',
  'ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: УНИЧТОЖЬ 2 ВОЛНЫ ФЛОТА (ВОЛНА 1/2 И 2/2) ЗА 4 ЖИЗНИ!':
    'GOAL VS I-I-GOR: DESTROY 2 FLEET WAVES (WAVE 1/2 & 2/2) WITH 4 LIVES!',
  'Цель: 4 волны / 56 врагов (4 жизни)': 'Goal: 4 waves / 56 viruses (4 lives)',
  'Цель: 75% на 2 уровнях (4 жизни)': 'Goal: 75% across 2 levels (4 lives)',
  'Цель: зачистить 3 сектора (3 жизни)': 'Goal: clear 3 sectors (3 lives)',
  'Цель: отразить 2 волны (4 жизни)': 'Goal: clear 2 fleet waves (4 lives)',
  'Цель: пройти 2 лабиринта (3 жизни)': 'Goal: clear 2 mazes (3 lives)',
  'Цель: пройти 2 уровня (4 жизни)': 'Goal: clear 2 levels (4 lives)',
  'Отрази 4 волны вирусов (уничтожь 56 врагов) за 4 жизни':
    'Repel 4 virus waves (destroy 56 enemies) with 4 lives',
  'Захвати 75% территории на 2 уровнях подряд (Ур. 1/2 и 2/2)':
    'Capture 75% territory on 2 consecutive levels (Lvl 1/2 & 2/2)',
  'Зачисти 3 астероидных сектора (1/3, 2/3, 3/3) за 3 жизни':
    'Clear 3 asteroid sectors (1/3, 2/3, 3/3) with 3 lives',
  'Разрушь все кирпичи на 2 уровнях (Ур. 1/2 и 2/2) за 4 жизни':
    'Smash all bricks across 2 levels (Lvl 1/2 & 2/2) with 4 lives',
  'Съешь все точки и пройди 2 лабиринта (Ур. 1/2 и 2/2)':
    'Eat all dots and clear 2 mazes (Lvl 1/2 & 2/2)',
  'Уничтожь 2 волны флота (1/2 и 2/2) и не дай им спуститься':
    'Destroy 2 fleet waves (1/2 & 2/2) before they land',

  // Controls & Hints
  'Управление: A / D или ← / → + Пробел / E · Полный экран: F · Пауза: P · Мьют: M':
    'Controls: A / D or ← / → + Space / E · Fullscreen: F · Pause: P · Mute: M',
  'Управление: A/D поворот · W тяга · Пробел/E лазер · Shift/H гиперпрыжок · Полный экран: F · Пауза: P':
    'Controls: A/D turn · W thrust · Space/E laser · Shift/H hyperjump · Fullscreen: F · Pause: P',
  'Управление: WASD / Стрелки · Бомба: Пробел / E · Полный экран: F · Пауза: P · Мьют: M':
    'Controls: WASD / Arrows · Bomb: Space / E · Fullscreen: F · Pause: P · Mute: M',
  'Управление: WASD / Стрелки · Огонь: Пробел / E · Полный экран: F · Пауза: P · Мьют: M':
    'Controls: WASD / Arrows · Fire: Space / E · Fullscreen: F · Pause: P · Mute: M',
  'P1: W/S + A/D + Пробел · P2: ↑/↓ + ←/→ + Enter':
    'P1: W/S + A/D + Space · P2: ↑/↓ + ←/→ + Enter',
  'P1: WASD + Пробел (прыжок) · P2: Стрелки + Enter (прыжок)':
    'P1: WASD + Space (jump) · P2: Arrows + Enter (jump)',
  'P1: WASD · P2: Стрелки — вырезайте куски поля быстрее соперника!':
    'P1: WASD · P2: Arrows — slice territory faster than your rival!',
  'W / S — сдвиг по орбите · Мышь / тап — прицел с грави-дугой и выстрел!':
    'W / S — shift orbit · Mouse / tap — aim gravity arc & fire!',
  'W/S — орбита · Мышь / A-D — прицел · Клик / Пробел — торпеда · Финты 1–4':
    'W/S — orbit · Mouse / A-D — aim · Click / Space — torpedo · Tricks 1–4',
  'WASD / Стрелки · Пробел — прыжок через след · Финты 1–4':
    'WASD / Arrows · Space — jump laser trail · Tricks 1–4',
  'WASD / Стрелки · Супер-пилюли для охоты на призраков · Финты 1–4':
    'WASD / Arrows · Power pellets to hunt ghosts · Tricks 1–4',
  'WASD / Стрелки · Финты 1–4': 'WASD / Arrows · Tricks 1–4',
  'WASD / Стрелки или свайп — выходи с рамки и замыкай контур, чтобы отрезать территорию!':
    'WASD / Arrows or swipe — leave the border and close a loop to claim territory!',
  'WASD / Стрелки или свайп — поворот · Пробел / тап — прыжок через лазерные стены!':
    'WASD / Arrows or swipe — turn · Space / tap — jump over laser walls!',
  'WASD / Стрелки или свайп — раскрой поля · Финты 1–4':
    'WASD / Arrows or swipe — slice grid · Tricks 1–4',
  'WASD — движение · Пробел — бомба · Финты 1–4': 'WASD — move · Space — bomb · Tricks 1–4',
  'WASD — движение · Пробел — выстрел · Финты 1–4': 'WASD — move · Space — fire · Tricks 1–4',
  'Двигайте ракетку мышкой прямо по полю, касанием пальца или клавишами W / S и Стрелками.':
    'Move your paddle with mouse, touch, W / S, or Arrow keys.',
  'Двигайте ракетку мышью, пальцем или A/D и Стрелками. Верхние ряды разгоняют мяч, из кирпичей выпадают бонусы x3, Огненный шар, Широкая ракетка и Слоу-мо!':
    'Move paddle with mouse, touch, A/D or Arrows. Top rows speed up the ball; bricks drop x3, Fireball, Wide Paddle & Slow-Mo!',
  'Двигайтесь WASD или Стрелками, стреляйте Пробелом. Разрушайте кирпичные укрытия и уничтожьте вражеские танки!':
    'Move with WASD or Arrows, shoot with Space. Destroy brick cover and eliminate enemy tanks!',
  'Ставьте бомбы Пробелом, собирайте бонусы из ящиков (+Бомба, +Пламя, +Скорость) и взорвите соперников!':
    'Drop bombs with Space, grab crate powerups (+Bomb, +Flame, +Speed), and blast rivals!',
  'Собирайте все точки и вишни, глотайте угловые супер-пилюли, чтобы съедать призраков за x2–x8 комбо. Скорость растёт с каждым уровнем!':
    'Eat all dots & cherries, grab corner power pellets to chomp ghosts for x2–x8 combos. Speed rises each level!',
  'Поворот A/D (или ←/→), тяга W (↑), лазер — Пробел, гиперпрыжок — Shift/H. Крупные камни раскалываются на быстрые осколки!':
    'Turn A/D (or ←/→), thrust W (↑), laser Space, hyperjump Shift/H. Large rocks split into fast shards!',
  'Собирайте зелёные и золотые яблоки, подрезайте змею-соперника! Голубая сфера замедляет темп, а каждое яблоко ускоряет игру.':
    'Eat green & golden apples, cut off the rival snake! Blue orb slows pace while each apple speeds up play.',
  'Дуэль на двоих: Игрок 1 (WASD) против Игрока 2 (Стрелки). Подрезайте соперника! С каждым яблоком скорость растёт!':
    '2P Duel: Player 1 (WASD) vs Player 2 (Arrows). Cut off your rival! Speed climbs with every apple!',
  'Танк 1: W A S D + Пробел (выстрел) · Танк 2: Стрелки + Enter. Разрушайте кирпичные стены и победите соперника!':
    'Tank 1: WASD + Space (fire) · Tank 2: Arrows + Enter. Smash brick walls and defeat your rival!',
  'Псевдо-3D сквош в длинном туннеле обо все 5 стен! Ведите ракетку мышью, пальцем или WASD. Резко махните при ударе (или зажмите ЛКМ / Пробел), чтобы смазать удар по дуге в стиле Атари!':
    'Pseudo-3D tunnel squash off all 5 walls! Steer with mouse, touch, or WASD. Flick on impact (or hold Click / Space) for an Atari curve slice!',
  'Неоновая гонка на выживание от И-И-горя! Оставляй лазерный след, загоняй соперника в ловушку и жми Пробел, чтобы перепрыгивать через стены!':
    "I-I-Gor's neon survival race! Leave a laser trail, box in your rival, and press Space to jump over walls!",
  'Безумный видео-пинбол от И-И-горя! Бей флипперами (A/D или ←/→ или тап по половинам экрана), выбивай все 5 букв «И-И-Г-О-Р» и запускай МУЛЬТИБОЛ x3!':
    "I-I-Gor's wild video pinball! Flip with A/D, ←/→, or tap screen halves, light all 5 I-I-G-O-R letters for MULTIBALL x3!",
  'Вращающийся 3D вектор-колодец на 16 дорожек! Ведите корабль по кругу мышью, пальцем или A/D — авто-лазер бьёт вниз, W прыгает на 180° через край, Пробел жжёт всех Супер-Заппером!':
    'Rotating 16-lane 3D vector well! Rim-steer with mouse, touch, or A/D — auto-laser fires down, W jumps 180°, Space triggers Super-Zapper!',
  'Битва за территорию! P1 (WASD) и P2 (Стрелки) вырезают лазерные куски поля — набери больше очков к моменту захвата 75% поля!':
    'Territory battle! P1 (WASD) and P2 (Arrows) carve laser sectors — score more points by 75% grid capture!',
  'Босс И-И-горь телепортируется, пускает веера рикошетных снарядов и включает чит-броню! Используйте свои финты на клавишах 1–4.':
    'Boss I-I-Gor teleports, fires ricochet fans, and activates cheat armor! Counter with your 1–4 tricks.',
  'Внимание: босс И-И-горь перехватывает мяч магнитом, телепортирует его, ставит щиты и уменьшает ракетку! Отвечайте своими финтами на клавишах 1–4 или кнопках ниже.':
    'Warning: Boss I-I-Gor magnet-grabs the ball, teleports it, raises shields, and shrinks your paddle! Counter with keys 1–4 below.',
  'Цель победы над И-И-горем: захвати 75% поля на 2 уровнях подряд (Ур. 1/2 и Ур. 2/2) за 4 жизни! Выходи с рамки (WASD / Стрелки), замыкай петлю и жми финты 1–4!':
    'Goal vs I-I-Gor: capture 75% on 2 consecutive levels (Lvl 1/2 & 2/2) with 4 lives! Leave the border (WASD / Arrows), close loops & use 1–4 tricks!',
  'Цель победы над И-И-горем: набери 12 000 очков за 4 шара! Бей флипперами (A/D, ←/→ или клик по половинам поля), собирай буквы «И-И-Г-О-Р» ради Мультибола x3 и жми финты 1–4!':
    'Goal vs I-I-Gor: score 12,000 pts across 4 balls! Use flippers (A/D, ←/→ or tap sides), spell "I-I-G-O-R" for Multiball x3 & use 1–4 tricks!',
  'Цель победы над И-И-горем: набери 3 500 очков, пока не кончились 4 жизни! Веди ракетку мышью / WASD, зажимай ЛКМ или Пробел для смаза и жми финты 1–4!':
    'Goal vs I-I-Gor: reach 3,500 pts within 4 lives! Steer with mouse / WASD, hold Click or Space to curve-slice, and trigger 1–4 tricks!',
  'Цель победы над И-И-горем: отрази 4 волны вирусов (уничтожь 56 врагов) за 4 жизни! Веди корабль по ободу мышью / A-D, W — прыжок 180°, Пробел — Супер-Заппер, 1–4 — финты!':
    'Goal vs I-I-Gor: survive 4 virus waves (56 enemies) with 4 lives! Rim-steer with mouse / A-D, W to jump 180°, Space for Super-Zapper, 1–4 tricks!',
  'Цель победы над И-И-горем: полностью зачисти 3 астероидных сектора (1/3, 2/3 и 3/3) за 3 жизни! Поворот A/D, тяга W, огонь Пробел, гиперпрыжок Shift/H, финты 1–4!':
    'Goal vs I-I-Gor: clear 3 asteroid sectors (1/3, 2/3, 3/3) with 3 lives! Turn A/D, thrust W, fire Space, hyperjump Shift/H, 1–4 tricks!',
  'Цель победы над И-И-горем: полностью уничтожь 2 волны флота (Волна 1/2 и 2/2) и не дай пришельцам опуститься к бункерам! Используй финты 1–4!':
    'Goal vs I-I-Gor: wipe out 2 fleet waves (Wave 1/2 & 2/2) before aliens reach your bunkers! Use 1–4 tricks!',
  'Цель победы над И-И-горем: разрушь все кирпичи на 2 уровнях подряд (Ур. 1/2 и Ур. 2/2) за 4 жизни! Лови капсулы бонусов и жми финты 1–4!':
    'Goal vs I-I-Gor: clear all bricks across 2 consecutive levels (Lvl 1/2 & 2/2) with 4 lives! Catch powerups & use 1–4 tricks!',
  'Цель победы над И-И-горем: съешь все точки и пройди 2 лабиринта (Ур. 1/2 и Ур. 2/2) за 3 жизни! Глотай угловые супер-пилюли и жми финты 1–4!':
    'Goal vs I-I-Gor: eat all dots across 2 mazes (Lvl 1/2 & 2/2) with 3 lives! Grab corner power pellets & use 1–4 tricks!',

  // Token Shop & Loss Sim & Prank
  'Анти-чит корона босса': 'Boss Anti-Cheat Crown',
  'Голографическая корона охотника на И-И-горя, радужный контур арены и элитный статус в бою.':
    'Holographic I-I-Gor hunter crown, rainbow arena border, and elite combat status.',
  'Золотое свечение кабинета, VIP-окантовка арены и фонтан золотых искр при активации финтов.':
    'Golden cabinet glow, VIP arena trim, and golden spark bursts on trick activation.',
  'Электрическая неоновая аура, вспышки молний по краям поля и усиленный визуальный удар в режиме И-И-горь.':
    'Electric neon aura, lightning flashes on the arena edges, and amplified visual punch in I-I-Gor mode.',
  'Активен в И-И-горе (Выкл)': 'Active in I-I-Gor (Turn Off)',
  'QR код оплаты аркады': 'Arcade payment QR code',
  'Соперник открыл счёт мощным ударом в угол!': 'Opponent opens the score with a corner blast!',
  'Отличный ответ — счёт равный 1 : 1!': 'Great comeback — tied 1 : 1!',
  'Вы сравниваете счёт 2 : 2! Напряжение растёт!': 'You equalize 2 : 2! Tension rises!',
  'Соперник перехватывает инициативу — 2 : 3!': 'Opponent takes the lead — 2 : 3!',
  'ОГНЕННЫЙ УДАР! 2 : 5 — ПОРАЖЕНИЕ В ОНЛАЙНЕ!': 'FIRE SHOT! 2 : 5 — ONLINE DEFEAT!',
  'В 1 касание': '1-Tap Ready',
  'Безлимит': 'Unlimited',
  'Было': 'Before',

  // Version History / Changelog
  'Честные условия побед И-И-горя, цвета лучей Грави-Рогатки и Документация':
    'Clear I-I-Gor Win Rules, Gravity Slingshot Beam Colors & Project Docs',
  'Рейтинг богачей 🪙 и система аватарок во всех 14 играх':
    'Rich List Leaderboard 🪙 & Custom Avatars Across All 14 Games',
  'Три новых авторских хита И-И-горя (всего 14 игр)':
    'Three New I-I-Gor Originals (14 Games Total)',
  'Гипер-Сквош 3D, Трон-Байки и Глитч-Пинбол':
    'Hyper-Squash 3D, Tron Bikes & Glitch Pinball',
  'Онлайн 1 на 1, жетоны 🪙, спецэффекты И-И-горя и 3 визуальные темы':
    'Online 1v1, Tokens 🪙, I-I-Gor FX Shop & 3 Visual Themes',
  'Прозрачные условия победы над И-И-горем во всех 14 играх: единая подсказка в меню, стартовом экране и живой прогресс прямо в верхнем HUD (например, 3 500 очков, 12 000 очков, 4 волны / 56 врагов, 2 уровня, 3 сектора).':
    'Clear I-I-Gor victory conditions across all 14 games: unified hints in the menu, start overlay, and live HUD progress (e.g., 3,500 pts, 12,000 pts, 4 waves / 56 enemies, 2 levels, 3 sectors).',
  'В «Грави-Рогатке» исправлена смена цвета луча при облёте планеты: каждый игрок всегда сохраняет свой цвет луча (усиленный выстрел x2 выделяется белым ядром и ореолом, а не перекрашивается в жёлтый).':
    'Fixed Gravity Slingshot beam color switching when curving around planets: each player keeps their own beam color (x2 slingshot shot highlights with a bright white core & aura).',
  'В «Гипер-Сквош 3D» добавлен плавный разгон как в Пинг-Понге, видимая виртуальная ракетка соперника в глубине туннеля и тумблер «Полёт: ВКЛ / ВЫКЛ».':
    'Added smooth Pong-like acceleration to Hyper-Squash 3D, a visible rival paddle deep in the tunnel, and a "Tunnel Flight: ON / OFF" toggle.',
  'Добавлены версионирование проекта (v2.6.0), файл CHANGELOG.md, docs/PROJECT_DOCS.md и встроенное окно «Версия и документация» в шапке и футере.':
    'Added semantic versioning, CHANGELOG.md, docs/PROJECT_DOCS.md, and an in-app "Version & Docs" modal in the header and footer.',
  'Добавлена вкладка «Рейтинг 🪙» с подиумом Топ-3, сортировкой по баблу (токенам), рейтингу и победам над И-И-горем, а также живым пересчётом ранга.':
    'Added Rich List 🪙 tab with Top-3 podium, sorting by tokens, rating, and I-I-Gor wins, plus live rank recalculation.',
  'Внедрена система аватарок: загрузка своего фото (авто-кроп и сжатие), 12 векторных аркадных пресетов, фото Google и синхронизация с Firestore.':
    'Added custom avatar system: photo upload (auto-crop & compress), 12 vector arcade presets, Google photo support, and Firestore sync.',
  'Добавлены «Туннель-Темпест 3D» (360°-колодец), «Грави-Рогатка» (баллистика вокруг чёрных и белых дыр) и «Свет-Крой 81» (лазерный захват территории).':
    'Added Tunnel Tempest 3D (360° well), Gravity Slingshot (black/white hole ballistics), and Light Cut 81 (laser territory capture).',
  'Все 14 игр объединены в каталог (6 хитов И-И-горя + 8 классик Atari) с поддержкой всех 3 тем, Fullscreen (F) и финтов 1–4.':
    'Unified all 14 games (6 I-I-Gor originals + 8 Atari classics) with all 3 visual themes, Fullscreen (F), and 1–4 trick keys.',
  'Добавлены первые 3 авторские игры И-И-горя: псевдо-3D «Гипер-Сквош», «Трон-Байки 82» и «Глитч-Пинбол».':
    'Added the first 3 I-I-Gor originals: pseudo-3D Hyper-Squash, Tron Bikes 82, and Glitch Pinball.',
  'Запущен онлайн-мультиплеер на Firebase Firestore с приглашениями, ставками в токенах и анти-спам защитой.':
    'Launched Firebase Firestore online multiplayer with instant challenges, token wagers, and anti-spam protection.',
  'Добавлены темы «Atari 1972», «Супер Модерн» и «Nano Banana 3», плюс магазин спецэффектов для режима Босса И-И-горя.':
    'Added Atari 1972, Super Modern, and Nano Banana 3 visual themes plus the Boss I-I-Gor FX Shop.',
  'Запуск аркадного зала с 8 классическими играми Atari (Пинг-Понг, Танки, Бомбермен, Пакман, Астероиды, Арканоид, Захватчики, Змейка), процедурным WebAudio-звуком и локальным режимом на двоих.':
    'Launched the arcade hall with 8 Atari classics (Pong, Tanks, Bomberman, Pac-Man, Asteroids, Breakout, Space Invaders, Snake), procedural WebAudio sound, and local 2P mode.',
};

/**
 * Dynamic regex template translations (handles scores, stakes, waves, names, etc.).
 */
const REGEX_EN: Array<[RegExp, (...args: string[]) => string]> = [
  [/^Аватар\s+(.+)$/i, (_, n) => `${n} avatar`],
  [/^Арена:\s*(.+)$/i, (_, s) => `Arena: ${translateText(s, 'en')}`],
  [/^СУПЕР МОДЕРН\s*·\s*(.+)$/i, (_, s) => `SUPER MODERN · ${translateText(s, 'en')}`],
  [/^Версии и документация\s*\((.+)\)$/i, (_, v) => `Versions & Docs (${v})`],
  [/^Антиспам\s*\((\d+)с\)\.\.\.$/i, (_, s) => `Anti-spam (${s}s)...`],
  [/^Банк:\s*(.+)$/i, (_, s) => `Bank: ${s}`],
  [/^Ваш банк:\s*(.+)$/i, (_, s) => `Your Bank: ${s}`],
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
 * Ordered sub-phrase replacements (longest first) for compound labels, badges, HUD fragments & canvas text.
 */
const PHRASE_REPLACEMENTS: Array<[string, string]> = [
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
  ['Полёт:', 'Flight:'],
  ['Стрелки', 'Arrows'],
  ['Пробел', 'Space'],
  ['Мышь', 'Mouse'],
  ['В сети:', 'Online:'],
  ['Готовы играть:', 'Ready:'],
  ['Идёт игр:', 'Live Matches:'],
  ['Вы открыты для игры', 'Your slot is live'],
  ['зовёт в', 'invites you to'],
  ['Ставка:', 'Stake:'],
  ['Без ставки', 'No Stake'],
  ['1 место · Олигарх #1', '1st Place · Tycoon #1'],
  ['2 место · Серебро', '2nd Place · Silver'],
  ['3 место · Бронза', '3rd Place · Bronze'],
  ['Захват:', 'Claimed:'],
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
  ['Вы играете', 'You are playing'],
  ['хостом (слева)', 'as Host (left)'],
  ['гостем (справа)', 'as Guest (right)'],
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
  ['Проверить связь', 'Ping Server'],
  ['Подтвердить', 'Confirm'],
  ['Обновить', 'Refresh'],
  ['Создать', 'Create'],
  ['Отправить', 'Send'],
  ['Принять', 'Accept'],
  ['Сыграть', 'Play'],
  ['Назад', 'Back'],
  ['Далее', 'Next'],
  ['Все игры', 'All Games'],
  ['Все', 'All'],
  ['Да', 'Yes'],
  ['Нет', 'No'],
];

/**
 * Extra UI sentences & labels from modals (TokenShop, OnlineLossSim, AvatarPicker,
 * CoinPaywallPrank, DeployGuide, VersionDocs, OnlineLobby, GameSelector, AudioDeck, ErrorBoundary).
 */
const MODAL_AND_EXTRA_EN: Record<string, string> = {
  // GameSelector
  '6 авторских хитов И-И-горя': '6 I-I-Gor Originals',
  '8 классических хитов Atari': '8 Atari Classics',
  'АВТОРСКИЕ ХИТЫ И-И-ГОРЯ': 'I-I-GOR ORIGINALS',
  'КЛАССИКА ATARI': 'ATARI CLASSICS',
  'Выбор игры · 14 аркад': 'Game Catalog · 14 Arcades',
  '3D туннель и кручёный смаз': '3D tunnel & curve slice',
  'Неоновые следы + прыжок': 'Neon trails + jump',
  '5 букв И-И-Г-О-Р и x3': '5 I-I-G-O-R letters & x3',
  '360° 3D колодец и Заппер': '360° 3D well & Zapper',
  'Гравитация чёрных дыр': 'Black hole ballistics',
  'Захвати 75% поля': 'Claim 75% of the grid',
  'Легенда 1972 + Онлайн': '1972 Legend + Online',
  'Дуэль брони и рикошет': 'Armor duel & ricochet',
  'Лабиринт и мега-бомбы': 'Maze & mega-bombs',
  'Лабиринт и супер-пилюли': 'Maze & power pellets',
  'Векторный космос 1979': '1979 vector space',
  'Кирпичи и бонусы x3': 'Bricks & x3 powerups',
  'Оборона от флота': 'Defend against the fleet',
  'Яблоки и дуэль хвостов': 'Apples & tail duel',

  // AudioDeck
  'Аудио-пульт': 'Audio Deck',
  'Синт-музыка': 'Synth Music',
  'Звуки FX': 'Sound FX',
  'Рация И-И-горя': 'Radio Voice',
  'Проверка рации': 'Radio Check',
  'Рация': 'Radio',
  'Стиль:': 'Style:',
  'Стиль арены и звук': 'Arena Style & Audio',
  'Настройки звука и стиля': 'Audio & style settings',
  'Закрыть настройки': 'Close settings',
  'Модерн': 'Modern',
  'Новый вид': 'New Look',
  'Коробейники': 'Korobeiniki',
  'Калинка': 'Kalinka',
  'Музыкальный трек:': 'Music Track:',
  '5 стилей Nano Banana 3:': '5 Nano Banana 3 Styles:',
  'Nano Banana 3 — нажмите, чтобы переключать 5 уникальных 3D-арт дизайнов':
    'Nano Banana 3 — click to cycle 5 unique 3D art designs',
  'Полный мьют (клавиша M)': 'Full Mute (Key M)',
  'Мьют вкл': 'Muted',
  'Неон-Драйв': 'Neon Drive',
  'Атари-Чип': 'Atari Chip',
  'Босс-Синт': 'Boss Synth',
  'Кибер-Бейз': 'Cyber Bass',
  'Молчать (M)': 'Mute (M)',

  // ErrorBoundary
  'Что-то пошло не так в аркадном движке': 'Something went wrong in the arcade engine',
  'Произошла непредвиденная ошибка интерфейса. Ваши настройки и локальный прогресс сохранены.':
    'An unexpected UI error occurred. Your settings and local progress are safe.',
  'Перезагрузить аркаду': 'Reload Arcade',

  // TokenShopModal
  'Магазин токенов и спецэффектов': 'Token Bank & Boss FX Shop',
  'Пополнение токенов': 'Top Up Tokens',
  'Спецэффекты И-И-горя': 'I-I-Gor Visual FX',
  'История операций': 'Ledger History',
  'Демо-пополнение баланса для ставок 1 на 1 и покупки спецэффектов.':
    'Demo token top-up for 1v1 wagers and Boss I-I-Gor visual FX.',
  'Стартовый пакет': 'Starter Pack',
  'Хайроллер': 'High Roller',
  'Олигарх зала': 'Hall Tycoon',
  'Операций пока нет — сыграйте на ставку или пополните баланс.':
    'No transactions yet — play a wager match or top up your balance.',
  'Неоновая буря': 'Neon Storm',
  'Золотой VIP-кабинет': 'Golden VIP Cabinet',
  'Корона Охотника': 'Hunter Crown',
  'Эффект активирован!': 'FX Activated!',
  'Эффект отключён': 'FX Disabled',

  // AvatarPickerModal
  'Аватарка игрока': 'Player Avatar',
  'Загрузить своё фото': 'Upload Your Photo',
  'Фото из Google': 'Use Google Photo',
  'Аркадные пресеты (12)': 'Arcade Presets (12)',
  'Ваша аватарка видна в шапке, в рейтинге бабла и прямо на арене во всех 14 играх!':
    'Your avatar appears in the header, Rich List, and live inside all 14 games!',
  'Сохранить аватарку': 'Save Avatar',
  'Обработка фото...': 'Processing photo...',

  // OnlineLossSimModal
  'Симуляция проигрыша на ставку': 'Online Wager Loss Simulator',
  'Посмотрите, как списывается ставка при проигрыше в онлайн-дуэли 1 на 1.':
    'Preview how a token stake is deducted when losing an online 1v1 duel.',
  'Запустить симуляцию': 'Run Simulation',
  'Ставка на кон': 'Wager Stake',
  'Списать проигрыш': 'Commit Simulated Loss',
  'Симуляция завершена': 'Simulation Complete',
  'Ваш новый баланс:': 'Your new balance:',
  'Попробовать снова': 'Try Again',

  // CoinPaywallPrank
  'БЕСПЛАТНЫЕ ЖЕТОНЫ ЗАКОНЧИЛИСЬ!': 'FREE ARCADE CREDITS EXHAUSTED!',
  'ВСТАВЬТЕ МОНЕТУ ИЛИ ОТСКАНИРУЙТЕ QR': 'INSERT COIN OR SCAN QR',
  'Пополнить на $10': 'Pay $10 Now',
  'Я оплатил!': 'I Paid!',
  'ХА-ХА! ЭТО БЫЛ РОЗЫГРЫШ И-И-ГОРЯ!': 'HA-HA! I-I-GOR PRANKED YOU!',
  'Никаких реальных оплат нет — все 14 игр абсолютно бесплатны и открыты безлимитно!':
    'Zero real payments — all 14 arcade games are 100% free with unlimited play!',
  'Открыть безлимит бесплатно!': 'Unlock Unlimited Free Play!',

  // DeployGuideModal
  'Деплой на GitHub и Netlify': 'Deploy to GitHub & Netlify',
  'Пошаговая инструкция публикации аркады в открытый интернет.':
    'Step-by-step guide to publish your arcade live on the web.',
  'Скопировать': 'Copy',
  'Скопировано!': 'Copied!',

  // VersionDocsModal
  'История версий': 'Changelog',
  'Условия побед И-И-горя': 'I-I-Gor Win Rules',
  'Документация': 'Documentation',
  'Текущая версия': 'Current Version',
  'Все 14 игр · Прозрачные условия победы над Боссом И-И-горем':
    'All 14 Games · Exact Victory Conditions vs Boss I-I-Gor',
  'Условие победы': 'Victory Condition',
  'Цель / Счётчик': 'Target / Counter',
  'Архитектура и управление': 'Architecture & Controls',

  // OnlineLobby additional lines
  'Подтвердите GDPR и антиспам, чтобы войти в живой список игроков':
    'Confirm GDPR & anti-spam to join the live player lobby',
  'Я согласен на публикацию только моего ника, аватарки, выбранной игры и ставки (без почты и IP).':
    'I agree to publish only my callsign, avatar, game choice, and stake (no email or IP).',
  'Антиспам-проверка: сколько будет 3 + 4?': 'Anti-spam check: what is 3 + 4?',
  'Подтвердить и войти в список': 'Confirm & Enter Lobby',
  'Удалить все мои данные (GDPR)': 'Erase All My Data (GDPR)',
  'Вы уверены? Профиль, рекорды и заявки будут удалены навсегда.':
    'Are you sure? Your profile, stats, and slots will be permanently deleted.',
  'Да, удалить навсегда': 'Yes, Erase Permanently',
  'Опубликовать заявку в списке': 'Publish My Match Slot',
  'Обновить заявку': 'Update Slot',
  'Кто готов играть прямо сейчас': 'Players Ready Right Now',
  'Игроки в сети': 'Online Players',
  'Вызвать на дуэль': 'Challenge to Duel',
  'Фильтр по игре:': 'Filter by game:',
  'Своя ставка': 'Custom Stake',
  'Очки до победы': 'Win Score',
  'Безумный мяч': 'Crazy Ball',
  'Сохранить ник': 'Save Callsign',
  'Тест связи': 'Test Connection',
  'Проверка...': 'Pinging...',
  'Идёт матч': 'In Match',
  'Ждёт соперника': 'Waiting for Rival',
  'Свободен': 'Available',
  'Скрытые игроки': 'Muted Players',
  'Показать всех': 'Unmute All',

  // Remaining Arena, HUD, Theme, Avatar Preset & Modal strings (100% coverage)
  '+1 БОМБА!': '+1 BOMB!',
  '+РАДИУС ВЗРЫВА!': '+BLAST RADIUS!',
  '+СКОРОСТЬ!': '+SPEED!',
  '180° КВАНТ-ПРЫЖОК!': '180° QUANTUM JUMP!',
  '20 бесплатных игр закончились!': '20 free games finished!',
  '20 игр бесплатно, затем оплата жетона по QR-коду': '20 free games, then QR token paywall prank',
  '2P Битва за поле': '2P Territory Battle',
  '2P Дуэль-Пинбол': '2P Duel Pinball',
  '2P Обод-Темпест': '2P Rim Tempest',
  '2P Сквош-туннель': '2P Squash Tunnel',
  '360° колодец 3D': '360° 3D Well',
  '3D-туннель и смаз': '3D Tunnel & Slice',
  'A / D или ← / → или клик по половинам поля · Пробел — толчок · Финты 1–4':
    'A / D or ← / → or click screen halves · Space — nudge · Tricks 1–4',
  'A / ← : ЛЕВЫЙ': 'A / ← : LEFT',
  'D / → : ПРАВЫЙ': 'D / → : RIGHT',
  'A / ← и D / → (или тап по левой/правой половине стола) — флипперы · Пробел — толчок':
    'A / ← & D / → (or tap left/right half) — flippers · Space — table nudge',
  'A/D или ←/→ · Пробел — лазер · Финты 1–4': 'A/D or ←/→ · Space — laser · Tricks 1–4',
  'A/D — поворот · W — тяга · Пробел — лазер · Shift/H — гиперпрыжок · Финты 1–4':
    'A/D — turn · W — thrust · Space — laser · Shift/H — hyperjump · Tricks 1–4',
  'ATARI BREAKOUT (АРКАНОИД 76)': 'ATARI BREAKOUT (1976)',
  'ATARI ТАНЧИКИ (COMBAT 77)': 'ATARI TANKS (COMBAT 77)',
  'SPACE INVADERS (ЗАХВАТЧИКИ 78)': 'SPACE INVADERS (1978)',
  'FX · VIP-КОРОНА': 'FX · VIP CROWN',
  'FX · ЗОЛОТО': 'FX · GOLD',
  'FX · МОЛНИИ': 'FX · LIGHTNING',
  'FX · ПЛАЗМА': 'FX · PLASMA',
  'GDPR-защита активна (email скрыт) · Антиспам-фильтр включён':
    'GDPR active (email hidden) · Anti-spam filter enabled',
  'P1 (низ): A / D · P2 (верх): ← / → · Пробел — толчок стола':
    'P1 (bottom): A / D · P2 (top): ← / → · Space — nudge table',
  'P1: W A S D + Пробел (прыжок) · P2: Стрелки + Enter (прыжок). Подрежь соперника своим лазерным следом и перепрыгивай чужие стены!':
    'P1: WASD + Space (jump) · P2: Arrows + Enter (jump). Cut off your rival with your laser trail and jump walls!',
  'P1: W A S D · P2: ↑ ↓ ← → · Зажмите Пробел/Shift для усиленного смаза (кручёного удара)!':
    'P1: WASD · P2: ↑ ↓ ← → · Hold Space/Shift for a powered curve slice!',
  'АРКАНОИД': 'BREAKOUT',
  'АСТЕРОИДЫ': 'ASTEROIDS',
  'БОМБЕРМЕН': 'BOMBERMAN',
  'ЗАХВАТЧИКИ': 'SPACE INVADERS',
  'ЗМЕЙКА': 'SNAKE DUEL',
  'ПАКМАН': 'PAC-MAN',
  'ГИПЕР-СКВОШ 3D': 'HYPER-SQUASH 3D',
  'ГЛИТЧ-ПИНБОЛ И-И-ГОРЯ': "I-I-GOR'S GLITCH PINBALL",
  'ГРАВИ-РОГАТКА И-И-ГОРЯ': "I-I-GOR'S GRAVITY SLINGSHOT",
  'СВЕТ-КРОЙ 81': 'LIGHT CUT 81',
  'СВЕТ-КРОЙ 81 И-И-ГОРЯ (QIX)': "I-I-GOR'S LIGHT CUT 81 (QIX)",
  'СВЕТ-КРОЙ · БОСС И-И-ГОРЬ': 'LIGHT CUT · BOSS I-I-GOR',
  'ТУННЕЛЬ-ТЕМПЕСТ 3D': 'TUNNEL TEMPEST 3D',
  'ТУННЕЛЬ-ТЕМПЕСТ 3D И-И-ГОРЯ': "I-I-GOR'S TUNNEL TEMPEST 3D",
  'ТЕМПЕСТ 3D · БОСС И-И-ГОРЬ': 'TEMPEST 3D · BOSS I-I-GOR',
  'ТРОН-БАЙКИ · БОСС И-И-ГОРЬ': 'TRON BIKES · BOSS I-I-GOR',
  'ТРОН-БАЙКИ И-И-ГОРЯ': "I-I-GOR'S TRON BIKES",
  'ТРОН-БАЙКИ И-И-ГОРЯ (1982)': "I-I-GOR'S TRON BIKES (1982)",
  'ТАНЧИКИ 1977': 'TANK BATTLE 1977',
  'ТАНЧИКИ · РЕЖИМ И-И-ГОРЬ': 'TANK BATTLE · I-I-GOR MODE',
  'ПАКМАН (ARCADE 1980)': 'PAC-MAN (ARCADE 1980)',
  'ПАКМАН · РЕЖИМ И-И-ГОРЬ': 'PAC-MAN · I-I-GOR MODE',
  'ПИНГ-ПОНГ 72': 'PONG 72',
  'ПИНГ-ПОНГ НА ДВОИХ': '2P PONG DUEL',
  'Аркадный зал Atari Arcade': 'Atari Arcade Hall',
  'Бомбы и турбо': 'Bombs & Turbo',
  'Во что хотите играть': 'Choose Game',
  'Встать в список (Готов!)': 'Join Ready List (Go!)',
  'Вулканическая Кузня': 'Volcanic Forge',
  'Выбор игры Atari': 'Atari Game Selector',
  'Вызвать на игру': 'Challenge to Match',
  'Выйти из аккаунта': 'Sign Out',
  'Г': 'G',
  'И': 'I',
  'О': 'O',
  'Р': 'R',
  'Гекса-сетка': 'Hex Grid',
  'Глитч-Череп': 'Glitch Skull',
  'Глубокая Орбита': 'Deep Orbit',
  'Горизонт 3D': 'Horizon 3D',
  'Готов к игре': 'Ready to Play',
  'Графитовый Монолит': 'Graphite Monolith',
  'Дракон Арены': 'Arena Dragon',
  'Закрыть магазин': 'Close Shop',
  'Закрыть окно': 'Close Window',
  'Закрыть окно выбора аватара': 'Close Avatar Picker',
  'Закрыть симуляцию': 'Close Simulation',
  'Запустить режим И-И-горь': 'Launch I-I-Gor Mode',
  'Захват поля 75%': '75% Grid Capture',
  'Захватчик 78': 'Invader 78',
  'Звёздное поле': 'Starfield',
  'Змейка Atari Дуэль': 'Atari Snake Duel',
  'Змейка-Дуэль': 'Snake Duel',
  'Змейка-новичок': 'Snake Rookie',
  'Золотой щит и искры': 'Golden Shield & Sparks',
  'И-И': 'I-I',
  'И-И-ГОРЬ (ЛЁД)': 'I-I-GOR (FROZEN)',
  'И-И-ГОРЬ ЗАМОРОЖЕН · ОЧКИ x2!': 'I-I-GOR FROZEN · x2 POINTS!',
  'И-И-ГОРЬ ЗАМОРОЖЕН НА 3 СЕКУНДЫ!': 'I-I-GOR FROZEN FOR 3 SECONDS!',
  'И-И-ГОРЬ ЗАМОРОЖЕН НА 4с!': 'I-I-GOR FROZEN FOR 4s!',
  'И-И-ГОРЬ ИСПОЛЬЗОВАЛ КВАНТОВЫЙ ПРЫЖОК!': 'I-I-GOR USED QUANTUM JUMP!',
  'И-И-ГОРЬ КРУТИТ ТУННЕЛЬ! ГРАВИТАЦИЯ СМЕСТИЛАСЬ!':
    'I-I-GOR IS SPINNING THE TUNNEL! GRAVITY SHIFTED!',
  'И-И-ГОРЬ ОТБИЛ С ЗАКРУТКОЙ!': 'I-I-GOR RETURNED WITH CURVE SPIN!',
  'И-И-ГОРЬ ПЕРЕХВАТИЛ И УСКОРИЛ МЯЧ МАГНИТОМ!':
    'I-I-GOR MAGNET-GRABBED & BOOSTED THE BALL!',
  'И-И-ГОРЬ ПЕРЕХВАТИЛ МЯЧ МАГНИТОМ И ГОТОВИТ СУПЕР-УДАР!':
    'I-I-GOR MAGNET-GRABBED THE BALL FOR A SUPER SMASH!',
  'И-И-ГОРЬ ПОСТАВИЛ МЕГА-БОМБУ ЧЕРЕЗ ВСЮ КАРТУ!':
    'I-I-GOR DROPPED A FULL-MAP MEGA BOMB!',
  'И-И-ГОРЬ ПОСТАВИЛ НЕОНОВЫЕ СТЕНЫ НА ПОЛЕ!':
    'I-I-GOR ERECTED NEON WALLS ON THE ARENA!',
  'И-И-ГОРЬ ПРИЗВАЛ ПОДКРЕПЛЕНИЕ ИЗ ПОРТАЛА!':
    'I-I-GOR SUMMONED PORTAL REINFORCEMENTS!',
  'И-И-ГОРЬ РАЗГОНЯЕТ ВИХРЬ НА 3.4 СЕК — ЗАМЫКАЙ ЛИНИЮ ИЛИ ЖМИ [3] ЛЁД!':
    'I-I-GOR OVERCLOCKED THE VORTEX FOR 3.4s — CLOSE YOUR LOOP OR HIT [3] ICE!',
  'И-И-ГОРЬ РАСКРУТИЛ 3D-ТРУБУ! ДЕРЖИ ПРИЦЕЛ!':
    'I-I-GOR SPUN THE 3D WELL! HOLD YOUR AIM!',
  'И-И-ГОРЬ СБРОСИЛ ГЛЮК-СТЕНУ! ПРЫГАЙ ЧЕРЕЗ НЕЁ ПРОБЕЛОМ!':
    'I-I-GOR DROPPED A GLITCH WALL! PRESS SPACE TO JUMP OVER!',
  'И-И-ГОРЬ СНЯЛ СТРАХ С ПРИЗРАКОВ!': 'I-I-GOR REMOVED GHOST FEAR!',
  'И-И-ГОРЬ СОВЕРШИЛ ГИПЕРПРЫЖОК ФЛОТА ВНИЗ!':
    'I-I-GOR HYPERJUMPED THE FLEET DOWNWARD!',
  'И-И-ГОРЬ СЧИТЕРИЛ: АКТИВИРОВАЛ ЩИТ-СТЕНУ НА 3 СЕК!':
    'I-I-GOR CHEATED: SHIELD WALL ACTIVE FOR 3s!',
  'И-И-ГОРЬ СЧИТЕРИЛ: ДОСТРОИЛ БРОНЕ-КИРПИЧИ!':
    'I-I-GOR CHEATED: REBUILT ARMORED BRICKS!',
  'И-И-ГОРЬ ТЕЛЕПОРТИРОВАЛ КРАСНОГО ПРИЗРАКА!':
    'I-I-GOR TELEPORTED THE RED GHOST!',
  'И-И-ГОРЬ ТЕЛЕПОРТИРОВАЛ ТАНК В ЗАСАДУ!':
    'I-I-GOR TELEPORTED HIS TANK INTO AN AMBUSH!',
  'И-И-ГОРЬ УДЛИНИЛ СВОЙ ХВОСТ!': 'I-I-GOR EXTENDED HIS TAIL!',
  'И-И-горь Originals · Рейтинг, Аватарки и Документация':
    'I-I-Gor Originals · Rich List, Avatars & Docs',
  'И-И-горь смеётся и разбрасывает аркадные жетоны':
    'I-I-Gor laughing and tossing arcade tokens',
  'И1': 'P1',
  'И2': 'P2',
  'ИИ': 'CPU',
  'ИГРОК 1 ПОДРЕЗАЛ СОПЕРНИКА!': 'PLAYER 1 CUT OFF RIVAL!',
  'ИГРОК 2 ПОДРЕЗАЛ СОПЕРНИКА!': 'PLAYER 2 CUT OFF RIVAL!',
  'ИГРОК 2 ПРОБИЛ ОРБИТУ!': 'PLAYER 2 PIERCED ORBIT!',
  'ИИ ВЗЯЛ РАУНД!': 'CPU TAKES THE ROUND!',
  'ИСПРАВЛЕНИЕ': 'FIX',
  'ОБНОВЛЕНИЕ': 'UPDATE',
  'КРУПНЫЙ РЕЛИЗ': 'MAJOR RELEASE',
  'Игра до побед:': 'Play to:',
  'Играть сейчас': 'Play Now',
  'Игровое поле Atari Ping Pong': 'Atari Ping Pong Arena',
  'Игрок 1: A / D + Пробел / E / Левый Shift · Игрок 2: ← / → + Enter / Правый Shift / Numpad 0 · Пауза: P':
    'P1: A / D + Space / E / L-Shift · P2: ← / → + Enter / R-Shift / Numpad 0 · Pause: P',
  'Игрок 1: A / D + Пробел · Игрок 2: ← / → + Enter. Отразите вторжение вместе! Чем меньше пришельцев, тем быстрее они ускоряются!':
    'P1: A / D + Space · P2: ← / → + Enter. Repel the invasion together! Fewer aliens = faster march!',
  'Игрок 1: A / D · Игрок 2: ← / →. Разбейте стену вместе и ловите капсулы бонусов (x3, W, F, S)!':
    'P1: A / D · P2: ← / →. Smash the wall together and catch powerups (x3, W, F, S)!',
  'Игрок 1: A / D поворот, W тяга, Пробел / E лазер · Игрок 2: ← / → поворот, ↑ тяга, Enter / Правый Shift / Numpad 0 лазер':
    'P1: A / D turn, W thrust, Space / E laser · P2: ← / → turn, ↑ thrust, Enter / R-Shift / Numpad 0 laser',
  'Игрок 1: W A S D + Пробел (бомба) · Игрок 2: Стрелки + Enter. Взрывайте ящики, собирайте бонусы +B / +F / +S!':
    'P1: WASD + Space (bomb) · P2: Arrows + Enter. Blast crates and grab +B / +F / +S!',
  'Игрок 1: W A S D + Пробел / E / Левый Shift · Игрок 2: ↑ ↓ ← → + Enter / Правый Shift / Numpad 0 · Пауза: P':
    'P1: WASD + Space / E / L-Shift · P2: Arrows + Enter / R-Shift / Numpad 0 · Pause: P',
  'Игрок 1: W A S D · Игрок 2: Стрелки. Играйте вдвоём в длинном 3D-туннеле обо все 5 стен — резко дёрните ракеткой при ударе, чтобы смазать и закрутить мяч!':
    'P1: WASD · P2: Arrows. Play co-op in the 5-wall 3D tunnel — flick on impact to curve-slice the ball!',
  'Игрок 1: клавиши W / S · Игрок 2: Стрелки Вверх / Вниз.':
    'Player 1: W / S keys · Player 2: Up / Down Arrows.',
  'Игры': 'Games',
  'Изумруд Деко': 'Emerald Deco',
  'Изумрудный Корт': 'Emerald Court',
  'Инженерный Чертёж': 'Blueprint Grid',
  'Исправлены критические баги победы: в «Пакман 80» и «Астероиды 79» теперь реально победить И-И-горя (2 лабиринта и 3 сектора); в «Захватчиках 78» высадка врагов больше не засчитывается как победа; в «Туннель-Темпест 3D» Супер-Заппер корректно засчитывает волны; в «Глитч-Пинбол» победа срабатывает от любых 12 000 очков.':
    'Fixed critical victory bugs: Pac-Man 80 & Asteroids 79 now have clear I-I-Gor victory milestones (2 mazes & 3 sectors); Space Invaders 78 alien landings no longer count as wins; Tunnel Tempest 3D Super-Zapper tracks waves accurately; Glitch Pinball awards victory at 12,000 points.',
  'КОЛОДЕЦ И-И-ГОРЯ ЗАЧИЩЕН!': 'I-I-GOR WELL CLEARED!',
  'КОМБО УДАРОВ': 'HIT COMBO',
  'КОНТРОЛЬ СКОРОСТИ!': 'SPEED CONTROL!',
  'КОРАБЛЬ УНИЧТОЖЕН': 'SHIP DESTROYED',
  'КРЕЙСЕР И-И-ГОРЯ ЗАМОРОЖЕН НА 4.5 СЕК!': 'I-I-GOR CRUISER FROZEN FOR 4.5s!',
  'КРЕЙСЕР УНИЧТОЖЕН': 'CRUISER DESTROYED',
  'КРЕПОСТЬ И-И-ГОРЯ РАЗРУШЕНА!': 'I-I-GOR FORTRESS DESTROYED!',
  'Карта Visa / MC': 'Visa / MC Card',
  'Кирпичи и x3 шар': 'Bricks & x3 Ball',
  'Классик 1980': 'Classic 1980',
  'Классика': 'Classic',
  'Классика + Онлайн': 'Classic + Online',
  'Классика 1978 года: чем меньше пришельцев остаётся, тем быстрее их марш и музыка! Сбивайте красное НЛО сверху ради турбо-огня!':
    '1978 classic: fewer aliens = faster march & music! Shoot the red UFO up top for turbo fire!',
  'Комбо:': 'Combo:',
  'Комета': 'Comet',
  'Кооп 2 звездолёта': '2-Ship Co-op',
  'Кооп 2 игрока': '2P Co-op',
  'Кооп 2P': '2P Co-op',
  'Кооп 2P: Игрок 1 (A/D поворот, W газ, Пробел выстрел) · Игрок 2 (←/→ поворот, ↑ газ, Enter выстрел). Раскалывайте астероиды и сбивайте НЛО!':
    '2P Co-op: P1 (A/D turn, W thrust, Space fire) · P2 (←/→ turn, ↑ thrust, Enter fire). Split asteroids & shoot UFOs!',
  'Кооп на двоих: Игрок 1 (WASD) + Игрок 2 (Стрелки). Собирайте точки, ешьте супер-пилюли и охотьтесь на призраков!':
    '2P Co-op: P1 (WASD) + P2 (Arrows). Collect dots, grab power pellets & hunt ghosts!',
  'Кооп-оборона на 360°! P1: A/D · P2: ←/→. Авто-лазер бьёт в глубину 3D-колодца — жмите Пробел для Супер-Заппера!':
    '360° Co-op Defense! P1: A/D · P2: ←/→. Auto-laser fires into the 3D well — hit Space for Super-Zapper!',
  'Король Бабла': 'Token King',
  'Космо-Небула': 'Cosmic Nebula',
  'Космо-Пилот': 'Space Pilot',
  'Космос и гиперпрыжок': 'Space & Hyperjump',
  'Красная плазменная пульсация, турбо-сигнал при запуске боя и спецэффект перегрузки энергии.':
    'Red plasma pulse, turbo battle alert, and energy overload visual effect.',
  'Кручёная подача от соперника — 1 : 2!': 'Curved serve from rival — 1 : 2!',
  'ЛЁД': 'ICE',
  'ЛЁД-СФЕРА: ЗАМЕДЛЕНИЕ СКОРОСТИ!': 'ICE ORB: SPEED SLOWED!',
  'ЛАБИРИНТ И-И-ГОРЯ ПРОЙДЕН!': 'I-I-GOR MAZE CLEARED!',
  'ЛАЗЕР ПЕРЕРЕЗАН': 'BEAM SEVERED',
  'ЛАЗЕР СКВОЗЬ СТЕНЫ!': 'WALL-PIERCING LASER!',
  'ЛАЗЕРНЫЙ ЛАСТИК СТЁР СТЕНЫ И-И-ГОРЯ!': 'LASER ERASER WIPED I-I-GOR WALLS!',
  'ЛАСТИК СТЁР ПОЛОВИНУ СТЕН СОПЕРНИКА! +150': 'ERASER WIPED HALF OF RIVAL WALLS! +150',
  'ЛОБОВОЙ ТАРАН — НИЧЬЯ!': 'HEAD-ON COLLISION — DRAW!',
  'Лабиринт и броня': 'Maze & Armor',
  'Лава-Меха': 'Lava Mecha',
  'Лазерный раскрой территории! Выходи с рамки в пустоту (WASD / Стрелки), замыкай петлю — и отрезанный кусок сразу твой! Захвати 75% поля, не дав живому вихрю коснуться твоей линии!':
    'Laser territory slicing! Leave the border (WASD / Arrows) and close a loop to claim space! Reach 75% without letting the vortex touch your beam!',
  'Лазеры и прыжок': 'Lasers & Jump',
  'Ледяная Арена': 'Ice Arena',
  'МАГНИТ И-И-ГОРЯ': 'I-I-GOR MAGNET',
  'МАГНИТ-ВИХРЬ И-И-ГОРЯ ЗАКРУЧИВАЕТ ШАР В СТОРОНУ!':
    'I-I-GOR MAGNET VORTEX PULLS THE BALL SIDEWAYS!',
  'МАТЧ-ПОИНТ соперника — 2 : 4!': 'Opponent MATCH POINT — 2 : 4!',
  'МЕГА-БОМБА НА ВСЮ ЛИНИЮ!': 'FULL-LINE MEGA BOMB!',
  'МЕГА-ПРЫЖОК НАД ВСЕМИ ЛАЗЕРАМИ!': 'MEGA JUMP OVER ALL LASERS!',
  'МЕГА-РАКЕТКА + ЗАЛП ПО РЯДУ!': 'MEGA PADDLE + ROW SALVO!',
  'МЕГА-РАКЕТКА + ЩИТ ИГОРЯ РАЗБИТ!': 'MEGA PADDLE + I-I-GOR SHIELD SMASHED!',
  'МЕГА-РАКЕТКА НА ПОЛТУННЕЛЯ!': 'HALF-TUNNEL MEGA PADDLE!',
  'МЕГА-ТОРПЕДА С ОГРОМНЫМ РАДИУСОМ ЗАРЯЖЕНА!': 'WIDE-BLAST MEGA TORPEDO CHARGED!',
  'МНОЖИТЕЛЬ': 'MULTIPLIER',
  'МУЛЬТИ-МЯЧ x3!': 'MULTI-BALL x3!',
  'МУЛЬТИБОЛ': 'MULTIBALL',
  'Максимум для хайроллеров и всех FX': 'Max stack for high rollers & all FX',
  'Мастер': 'Master',
  'Мастер-перехватчик': 'Master Interceptor',
  'Мгновенно · 0% комиссия': 'Instant · 0% fee',
  'Метеорный шторм': 'Meteor Storm',
  'Миниатюры аватарок видны в HUD всех 14 игр (включая Fullscreen), в онлайн-лобби, таблице рейтинга и шапке.':
    'Avatar thumbnails appear in the HUD of all 14 games (including Fullscreen), Online Lobby, Rich List, and header.',
  'Мобильная навигация': 'Mobile Navigation',
  'Монолит': 'Monolith',
  'Мультибол и дуэль': 'Multiball & Duel',
  'Мышь / A-D / ←-→ · Лови капсулы бонусов · Финты 1–4':
    'Mouse / A-D / ←-→ · Catch powerups · Tricks 1–4',
  'Мышь / A-D — скольжение 360° · W — прыжок 180° · Пробел — Заппер · Финты 1–4':
    'Mouse / A-D — 360° rim · W — 180° jump · Space — Zapper · Tricks 1–4',
  'Мышь / W-S / ↑-↓ · Финты 1–4': 'Mouse / W-S / ↑-↓ · Tricks 1–4',
  'Мышь / WASD · ЛКМ или Пробел — смаз · Кнопка «Полёт» в HUD · Финты 1–4':
    'Mouse / WASD · Click or Space — slice · Flight toggle in HUD · Tricks 1–4',
  'Мышь / палец или WASD — движение · Махните при ударе или зажмите ЛКМ / Пробел для смазанного кручёного удара в стиле Атари!':
    'Mouse / touch or WASD to move · Flick on hit or hold Click / Space for an Atari curve slice!',
  'НЕПРОБИВАЕМАЯ ЛАЗЕРНАЯ ЛИНИЯ НА 5.5 СЕК!': 'INVINCIBLE LASER BEAM FOR 5.5s!',
  'НЕУЯЗВИМЫЙ ЩИТ НА 6с!': 'INVINCIBLE SHIELD FOR 6s!',
  'НИЧЬЯ! НОВЫЙ РАУНД!': 'DRAW! NEW ROUND!',
  'НЛО СБИТО! +250 + ТУРБО-ОГОНЬ!': 'UFO DESTROYED! +250 + TURBO FIRE!',
  'НЛО СБИТО! +250 И БОНУС 3X!': 'UFO DESTROYED! +250 & 3X BONUS!',
  'На 2-х': '2P',
  'Набери 12 000 очков за 4 шара (собирай «И-И-Г-О-Р» для x3)':
    'Score 12,000 pts across 4 balls (spell "I-I-G-O-R" for x3)',
  'Набери 3 500 очков в 3D-туннеле за 4 жизни':
    'Score 3,500 pts in the 3D tunnel with 4 lives',
  'Нано-Банан 3': 'Nano Banana 3',
  'Не удалось загрузить картинку.': 'Failed to load image.',
  'Не удалось прочитать изображение.': 'Failed to read image.',
  'Не удалось сжать картинку до размера миниатюры. Попробуйте другое фото.':
    'Could not compress image to thumbnail size. Try another photo.',
  'Не удалось сохранить аватар на сервере. Попробуйте ещё раз.':
    'Failed to save avatar to server. Please try again.',
  'Неверный ответ — попробуйте ещё раз!': 'Wrong answer — try again!',
  'Неон-Кот': 'Neon Cat',
  'Неон-шторм и молнии': 'Neon Storm & Lightning',
  'ОБОД ПРОРВАН': 'RIM BREACHED',
  'ОГНЕННЫЙ ШАР!': 'FIREBALL!',
  'ОГОНЬ': 'FIRE',
  'ОРБИТА ПОКОРЕНА!': 'ORBIT CONQUERED!',
  'ОРБИТАЛЬНЫЙ УДАР ПО РЯДУ!': 'ORBITAL STRIKE ON ROW!',
  'ОТТАЛК.': 'REPEL',
  'ПРИТЯГ.': 'PULL',
  'Обновить мою заявку': 'Update My Slot',
  'Обработка платежа...': 'Processing payment...',
  'Обсидиан и Золото': 'Obsidian & Gold',
  'Общий банк:': 'Total Pot:',
  'Осталось': 'Remaining',
  'Остановить игру': 'Pause Game',
  'Остаток после проигрыша:': 'Balance after loss:',
  'Очки:': 'Score:',
  'ПЛАЗМА-ВЕЕР x5!': 'PLASMA FAN x5!',
  'ПОБЕДИЛ ИГРОК 1!': 'PLAYER 1 WINS!',
  'ПОБЕДИЛ ИГРОК 2!': 'PLAYER 2 WINS!',
  'ПОБЕДИЛ ТАНК 1!': 'TANK 1 WINS!',
  'ПОБЕДИЛ ТАНК 2!': 'TANK 2 WINS!',
  'ПОЛИГОН ЗАЧИЩЕН!': 'GRID CLEARED!',
  'ПРОБЕЛ: ТОЛЧОК': 'SPACE: NUDGE',
  'ПРЯМОЕ ПОПАДАНИЕ ПО ОРБИТЕ!': 'DIRECT ORBITAL HIT!',
  'Плазма': 'Plasma',
  'Подача!': 'Serve!',
  'Подрывники': 'Demolition Squad',
  'Пояс астероидов': 'Asteroid Belt',
  'Призма': 'Prism',
  'Призраки и пилюли': 'Ghosts & Pellets',
  'Проверить сервер': 'Ping Server',
  'Проигрыш': 'Defeat',
  'Пустое изображение.': 'Empty image.',
  'РАУНД ВЫИГРАН!': 'ROUND WON!',
  'РАУНД ЗА ИГРОКОМ 1!': 'PLAYER 1 TAKES ROUND!',
  'РАУНД ЗА ИГРОКОМ 2!': 'PLAYER 2 TAKES ROUND!',
  'РАУНД ЗА ТОБОЙ! +300': 'YOU WON THE ROUND! +300',
  'РАУНД ОКОНЧЕН': 'ROUND OVER',
  'РЕЗАНЫЙ КРАЕМ РАКЕТКИ!': 'EDGE-SLICE CURVE!',
  'Радар-сетка': 'Radar Grid',
  'Размер ставки на кон:': 'Wager Stake:',
  'Робо-Пёс 72': 'Robo-Dog 72',
  'СЕКТОРЫ И-И-ГОРЯ ЗАЧИЩЕНЫ!': 'I-I-GOR SECTORS CLEARED!',
  'СКОРОСТРЕЛЬНОСТЬ x2!': 'FIRE RATE x2!',
  'СОБЕРИ ВСЕ 5 БУКВ': 'COLLECT ALL 5 LETTERS',
  'СОПЕРНИК ПЕРЕХВАТИЛ ВАС!': 'RIVAL INTERCEPTED YOU!',
  'СОПЕРНИК-72': 'RIVAL-72',
  'СТАЗИС ПОЛЯ НА 4.5с!': 'FIELD STASIS FOR 4.5s!',
  'СУПЕР МОДЕРН': 'SUPER MODERN',
  'СУПЕР-СМЭШ! ОГНЕННЫЙ МЯЧ!': 'SUPER SMASH! FIREBALL!',
  'Сейчас в матче': 'In Match Now',
  'Сжимаем фото...': 'Compressing photo...',
  'Синт-Сова': 'Synth Owl',
  'Скорость:': 'Speed:',
  'Сложность:': 'Difficulty:',
  'Согласие GDPR:': 'GDPR Consent:',
  'Солнечный Горизонт': 'Solar Horizon',
  'Сохранить аватар': 'Save Avatar',
  'Сохраняем...': 'Saving...',
  'Ставка на кон (🪙)': 'Match Stake (🪙)',
  'Стадион': 'Stadium',
  'ТАНК ПОДБИТ! НОВЫЙ РАУНД': 'TANK HIT! NEW ROUND',
  'ТАНК УНИЧТОЖЕН': 'TANK DESTROYED',
  'ТОЛЧОК СТОЛА!': 'TABLE NUDGE!',
  'ТРОЙНОЙ ЗАЛП ПО 3 ДОРОЖКАМ!': 'TRIPLE LANE SALVO!',
  'ТРОЙНОЙ ЛАЗЕР!': 'TRIPLE LASER!',
  'ТРОЙНОЙ МЕГА-ЗАЛП!': 'TRIPLE MEGA SALVO!',
  'ТРОЙНОЙ МУЛЬТИ-МЯЧ!': 'TRIPLE MULTI-BALL!',
  'ТРОЙНОЙ ОРБИТАЛЬНЫЙ ВЕЕР!': 'TRIPLE ORBITAL FAN!',
  'ТРОЙНОЙ ТУРБО-ЛАЗЕР НА 8с!': 'TRIPLE TURBO LASER FOR 8s!',
  'ТУННЕЛЬ И-И-ГОРЯ ПОКОРЁН!': 'I-I-GOR TUNNEL CONQUERED!',
  'ТУРБО-РЕЗ x2 СКОРОСТЬ!': 'TURBO SLICE x2 SPEED!',
  'ТУРБО-СКОРОСТРЕЛЬНОСТЬ!': 'TURBO FIRE RATE!',
  'ТУРБО-СКОРОСТЬ ТАНКА!': 'TANK TURBO SPEED!',
  'ТЫ': 'YOU',
  'Танк 1 (WASD+Пробел)': 'Tank 1 (WASD+Space)',
  'Танк 2 (↑↓←→+Enter)': 'Tank 2 (Arrows+Enter)',
  'Танк-мастер': 'Tank Master',
  'Танк-новичок': 'Tank Rookie',
  'Танки 77': 'Tanks 77',
  'Темп флота:': 'Fleet Pace:',
  'Топ': 'Top',
  'Трон-Гонщик': 'Tron Rider',
  'Турбо-Лис': 'Turbo Fox',
  'Турбо-перегрузка плазмы': 'Plasma Turbo Overload',
  'Турбо-призраки': 'Turbo Ghosts',
  'Турбо-шевроны': 'Turbo Chevrons',
  'УПРАВЛЕНИЕ': 'CONTROLS',
  'Ускорение и дуэль': 'Turbo & Duel',
  'ФИНТ! КРУЧЁНАЯ ДУГА!': 'TRICK! CURVE ARC!',
  'ФЛОТ И-И-ГОРЯ УНИЧТОЖЕН!': 'I-I-GOR FLEET ANNIHILATED!',
  'Флот и красное НЛО': 'Fleet & Red UFO',
  'ХИТ': 'HIT',
  'Хит И-И-горя': 'I-I-Gor Original',
  'ЦЕЛЬ БОССА: 12 000': 'BOSS GOAL: 12,000',
  'Цель: 12 000 очков (4 шара)': 'Goal: 12,000 pts (4 balls)',
  'Цель: 3 500 очков (4 жизни)': 'Goal: 3,500 pts (4 lives)',
  'Чёрные дыры 1 на 1': '1v1 Black Holes',
  'ШАРЫ В ИГРЕ': 'BALLS IN PLAY',
  'ШИРОКАЯ РАКЕТКА!': 'WIDE PADDLE!',
  'ЩИТ ИГОРЯ ОТБИЛ МЯЧ!': 'I-I-GOR SHIELD DEFLECTED THE BALL!',
  'ЭНЕРГО-БРОНЯ 6с!': 'ENERGY ARMOR 6s!',
  'ЭНЕРГО-ЩИТ + РЕМОНТ!': 'ENERGY SHIELD + REPAIR!',
  'ЭНЕРГОЩИТ!': 'ENERGY SHIELD!',
  'Энерго-кольцо': 'Energy Ring',
  'без ставки': 'no stake',
  'ваш-сайт.netlify.app': 'your-site.netlify.app',
  'во что хочет играть': 'which game they want',
  'правой': 'right',
  'левой': 'left',
  '⚡ МАГНИТ АКТИВЕН!': '⚡ MAGNET ACTIVE!',
  '⚡ НЕОН-ШТОРМ': '⚡ NEON STORM',
  '👑 КОРОНА БОССА': '👑 BOSS CROWN',
  '🔥 ПЛАЗМА-ПЕРЕГРУЗКА': '🔥 PLASMA OVERLOAD',
  '🛡 ЗОЛОТОЙ ЩИТ': '🛡 GOLDEN SHIELD',
  'кто онлайн': 'who is online',
  'сколько поставил токенов': 'their token stake',
  '1. Загрузите проект в GitHub.': '1. Push the project to GitHub.',
  '2. Подключите репозиторий в Netlify.': '2. Connect the repository in Netlify.',
  '3. Разрешите домен Netlify для Google-входа.': '3. Authorize your Netlify domain for Google Sign-In.',
  '— полный экран ·': '— fullscreen ·',
  '— пауза ·': '— pause ·',
  'забрал банк': 'claimed the pot',

  // Multi-line JSX text nodes (all 14 games' trick buttons, HUD labels, modals & docs)
  '(Вы)': '(You)',
  '(макс.': '(max',
  '(стол': '(table',
  '). Онлайн-лобби, дуэли 1 на 1 и таблица рекордов работают напрямую через Firebase Firestore без отдельного Node-сервера.':
    '). Online lobby, 1v1 duels, and leaderboard run directly via Firebase Firestore with no separate Node server.',
  '. Выбрали любого и сразу играете!': '. Pick anyone and jump straight in!',
  '. После этого все игроки на вашем домене смогут входить и играть между собой в одном общем зале!':
    '. After that, all players on your domain can sign in and play together in one shared hall!',
  '1. Выберите пакет токенов': '1. Choose a Token Pack',
  '14 игр в зале': '14 Games in Hall',
  '180° Прыжок': '180° Jump',
  '2. Способ оплаты': '2. Payment Method',
  '6 авторских хитов И-И-горя + 8 классических хитов Atari с поддержкой 1P, И-И-горь, 2P и Онлайн 1 на 1.':
    '6 I-I-Gor Originals + 8 Atari Classics supporting 1P, Boss I-I-Gor, Local 2P, and Online 1v1.',
  ': зачислено +': ': credited +',
  'Netlify автоматически возьмёт команду сборки': 'Netlify will automatically run build command',
  '[1] Грави-щит': '[1] Grav-Shield',
  '[1] Ластик стен': '[1] Wall Eraser',
  '[1] Мега-ракетка': '[1] Mega Paddle',
  '[1] Супер-смэш': '[1] Super Smash',
  '[1] Щит линии': '[1] Beam Shield',
  '[1] Щит обода': '[1] Rim Shield',
  '[1] Щит-барьер': '[1] Shield Wall',
  '[2] Авто-магнит': '[2] Auto-Magnet',
  '[2] Кручёная дуга': '[2] Curve Arc',
  '[2] Мега-прыжок': '[2] Mega Jump',
  '[2] Мультибол x3': '[2] Multiball x3',
  '[2] Тройной веер': '[2] Triple Fan',
  '[2] Тройной залп': '[2] Triple Salvo',
  '[2] Турбо-рез': '[2] Turbo Cut',
  '[3] Заморозка': '[3] Freeze',
  '[3] Лёд + x2': '[3] Ice + x2',
  '[3] Лёд боссу': '[3] Freeze Boss',
  '[3] Лёд вихрю': '[3] Freeze Vortex',
  '[3] Слоу-мо': '[3] Slow-Mo',
  '[4] Авто-захват': '[4] Auto-Claim',
  '[4] Гипер-смаз x3': '[4] Hyper-Slice x3',
  '[4] Мега-торпеда': '[4] Mega Torpedo',
  '[4] Мега-щит': '[4] Mega Shield',
  '[4] Огненный шар': '[4] Fireball',
  '[4] Супер-Заппер': '[4] Super-Zapper',
  '[4] Щит-таран': '[4] Ram Shield',
  '· Волна:': '· Wave:',
  '· Макс. множитель: x': '· Max Multiplier: x',
  '· Макс. серия ударов:': '· Best Rally:',
  '· Макс. скор.: x': '· Max Speed: x',
  '· Общий капитал зала:': '· Total Hall Bank:',
  '· Очки:': '· Score:',
  '· Сборка от': '· Build Date',
  '· Сектор:': '· Sector:',
  '· Серия:': '· Streak:',
  '· Уровень:': '· Level:',
  'АКТИВНЫЕ СПЕЦЭФФЕКТЫ И-И-ГОРЯ:': 'ACTIVE I-I-GOR FX:',
  'Антиспам-проверка (вы не бот): сколько будет': 'Anti-spam check (human verify): what is',
  'Аркадный демо-чекаут: виртуальные токены зачисляются сразу без реального списания с карты.':
    'Arcade demo checkout: virtual tokens are credited instantly with zero real card charge.',
  'БОМБА': 'BOMB',
  'Баланс:': 'Balance:',
  'Банк матча:': 'Match Pot:',
  'Банк:': 'Bank:',
  'Без кодов и паролей: выберите любого соперника, посмотрите его игру и ставку — и нажмите «Играть»!':
    'Zero room codes or passwords: pick any rival, check their game & stake, and click Play!',
  'Блокирует прорыв на 6.5с': 'Blocks rim breach for 6.5s',
  'Быстрое подтверждение 1 раз, чтобы в списке были только реальные игроки без ботов и спама.':
    'Quick one-time check so only real players appear in the lobby — no bots or spam.',
  'В Firebase Console откройте': 'In Firebase Console, open',
  'В бой!': 'Fight!',
  'В космос!': 'Launch!',
  'В лобби': 'In Lobby',
  'Ваш баланс:': 'Your Balance:',
  'Ваш банк:': 'Your Bank:',
  'Ваша миниатюра автоматически отображается в рейтинге бабла, в онлайне и во всех 14 играх!':
    'Your thumbnail automatically appears in the Rich List, Online Lobby, and all 14 games!',
  'Ваши взрывные финты (клавиши 1–4)': 'Your Bomb Tricks (Keys 1–4)',
  'Ваши танковые финты (клавиши 1–4)': 'Your Tank Tricks (Keys 1–4)',
  'Ваши финты против И-И-горя (клавиши 1–4 или клик)': 'Your Counter-Tricks vs I-I-Gor (Keys 1–4 or Click)',
  'Ваши финты против И-И-горя (клавиши 1–4)': 'Your Counter-Tricks vs I-I-Gor (Keys 1–4)',
  'Ваши финты против призраков (клавиши 1–4)': 'Your Ghost Tricks (Keys 1–4)',
  'Ведётся в': 'Maintained in',
  'Вернуться в онлайн-зал': 'Back to Online Lobby',
  'Версии и документация (v': 'Versions & Docs (v',
  'Вихрь не режет твой луч (5.5с)': 'Vortex cannot sever your beam (5.5s)',
  'Влететь в туннель': 'Enter Tunnel',
  'Войдите через Google, чтобы увидеть богачей со всего сервера':
    'Sign in with Google to view top token holders across the server',
  'Войти в онлайн': 'Enter Online',
  'Войти в список игроков (Google)': 'Sign in to Player List (Google)',
  'Все 14 правил и финты': 'All 14 Rules & Tricks',
  'Все игры (': 'All Games (',
  'Все токены проиграны (0 🪙)! Чтобы снова ставить на кон, докупите пакет $10 = 10 000 токенов.':
    'Out of tokens (0 🪙)! Top up a $10 = 10,000 token pack to wager again.',
  'Вход в список игроков: GDPR и Антиспам': 'Lobby Entry: GDPR & Anti-Spam',
  'Вы попались на аркадный пранк босса И-И-горя! Никакой оплаты по QR-коду нет — все 8 игр Atari и все 5 дизайнов Nano Banana 3 полностью бесплатны!':
    'You fell for Boss I-I-Gor arcade prank! There is zero QR payment — all 14 Atari games and all 5 Nano Banana 3 themes are 100% free!',
  'Выберите сумму ставки — мы проведём живую симуляцию онлайн-дуэли 1 на 1 против соперника, покажем списание токенов при проигрыше и проверим механику пополнения':
    'Pick a stake — we will run a live 1v1 online duel loss simulation, show token deduction, and preview top-up flow',
  'Выстрел 3 лучами веером (6.5с)': 'Fire a 3-beam spread (6.5s)',
  'Горячие клавиши:': 'Hotkeys:',
  'Двойная ракетка + ломает щит Игоря': 'Double paddle + breaks I-I-Gor shield',
  'Документация и история версий': 'Documentation & Changelog',
  'Докупить 10 000 токенов ($10)': 'Top Up 10,000 Tokens ($10)',
  'Докупить 10 000 🪙 ($10)': 'Top Up 10,000 🪙 ($10)',
  'Докупить спецэффекты (': 'Unlock Boss FX (',
  'Забрать безлимит бесплатно и играть дальше': 'Claim Unlimited Free Play & Continue',
  'Замораживает И-И-горя на 4.5с': 'Freezes I-I-Gor for 4.5s',
  'Заппер:': 'Zapper:',
  'Запустить байки': 'Launch Bikes',
  'Запустить онлайн-симуляцию проигрыша (−': 'Start Online Loss Simulation (−',
  'Запустить шар': 'Launch Ball',
  'Заходите в общий список игроков в сети — сразу видно,': 'Join the live online player list — see instantly',
  'Змеиные финты (клавиши 1–4)': 'Snake Tricks (Keys 1–4)',
  'И-И-ГОРЬ ВАС РАЗВЁЛ!': 'I-I-GOR PRANKED YOU!',
  'Игроки в сети сейчас (': 'Players Online Now (',
  'Игроков в рейтинге:': 'Ranked Players:',
  'Или выберите готовый аркадный аватар:': 'Or pick an arcade avatar preset:',
  'История версий (': 'Version History (',
  'История операций по кошельку': 'Wallet Ledger History',
  'Итого:': 'Total:',
  'Итоговый счёт:': 'Final Score:',
  'К оплате (': 'Due (',
  'Космические финты (клавиши 1–4)': 'Space Tricks (Keys 1–4)',
  'МУА-ХА-ХА-ХА-ХА-ХА!': 'MUAHAHAHAHA!',
  'МУАХАХА!': 'MUAHAHA!',
  'Мгновенно сжигает всех врагов': 'Instantly zaps all enemies',
  'Место #': 'Rank #',
  'Множ.:': 'Mult.:',
  'Морозит И-И-горя и читы на 4 сек': 'Freezes I-I-Gor & cheats for 4s',
  'Мышь / палец или A / D — вращение по кругу · W — прыжок 180° · Пробел — Супер-Заппер!':
    'Mouse / touch or A / D — rotate rim · W — 180° jump · Space — Super-Zapper!',
  'НА КОНУ:': 'POT:',
  'На балансе 0 🪙 — нечего поставить на кон!': 'Balance is 0 🪙 — nothing left to wager!',
  'На орбиту': 'Enter Orbit',
  'Наведите камеру смартфона или нажмите кнопку выше': 'Scan with your phone camera or click the button above',
  'Нажмите «Встать в список (Готов!)» выше или сбросьте фильтр — как только кто-то зайдёт, он сразу увидит вас!':
    'Click "Join Ready List (Go!)" above or reset filter — anyone joining will see you right away!',
  'Нажмите экспорт или запушьте репозиторий в ваш GitHub вместе с файлами':
    'Export or push this repository to your GitHub along with files',
  'Начать зачистку 3D': 'Start 3D Sweep',
  'Начать раскрой': 'Start Slicing',
  'ОПЛАТА НЕ ПРОШЛА :)': 'PAYMENT DECLINED :)',
  'Огненный пушечный удар в угол': 'Blazing cannon shot into the corner',
  'Огонь сразу по 3 дорожкам': 'Fire down 3 lanes at once',
  'Ок': 'OK',
  'Онлайн-симуляция проигрыша на ставку': 'Online Wager Loss Simulation',
  'Орбитальные финты И-И-горя (1–4)': 'Orbital Tricks vs I-I-Gor (1–4)',
  'Остаток:': 'Remaining:',
  'Отражает вражеские лучи (6с)': 'Reflects enemy beams (6s)',
  'ПОРАЖЕНИЕ В ОНЛАЙНЕ (2 : 5)': 'ONLINE DEFEAT (2 : 5)',
  'ПРАВЫЙ ▶': 'RIGHT ▶',
  '◀ ЛЕВЫЙ': '◀ LEFT',
  'Перезагрузить игру': 'Reload Game',
  'Перейти по QR-коду (Оплатить)': 'Pay via QR Code',
  'Перехватывает и закручивает мяч': 'Intercepts & curves the ball',
  'Побед:': 'Wins:',
  'Победа:': 'Win:',
  'Повторить симуляцию': 'Run Again',
  'Подтвердить и открыть список игроков': 'Confirm & Open Player List',
  'Подтвердить удаление': 'Confirm Deletion',
  'Показать скрытых (': 'Show Muted (',
  'Покупайте спецэффекты за свои игровые токены — они украшают и усиливают ваши бои в режиме':
    'Unlock visual FX with your tokens — customize & supercharge your battles in',
  'Покупка токенов ($10 = 10к)': 'Buy Tokens ($10 = 10k)',
  'Покупка токенов и спецэффекты И-И-горя': 'Token Shop & I-I-Gor Visual FX',
  'Понятно': 'Got It',
  'Послушать смех ещё раз': 'Replay Evil Laugh',
  'Правила побед И-И-горя и Документация': 'I-I-Gor Win Rules & Docs',
  'Проект уже полностью настроен для статического деплоя через GitHub + Netlify (добавлен файл':
    'This project is preconfigured for static deployment via GitHub + Netlify (includes',
  'Произошла ошибка при подключении или обновлении игрового состояния. Попробуйте перезапустить сессию.':
    'An error occurred while connecting or syncing game state. Please reload the session.',
  'Прыжок:': 'Jump:',
  'Публикация на GitHub и Netlify': 'Deploy to GitHub & Netlify',
  'Ралли:': 'Rally:',
  'СБП / ЖЕТОН ATARI · 199 ₽': 'ATARI ARCADE COIN · $1.99',
  'Сбой игрового автомата': 'Arcade Cabinet Error',
  'Сбросить': 'Reset',
  'Сгенерированный вид:': 'Generated Style:',
  'Сгенерировать новый дизайн (': 'Generate New Design (',
  'Сдаться': 'Forfeit',
  'Сейчас показан ваш локальный банк (': 'Currently showing your local bank (',
  'Сектор': 'Sector',
  'Серия:': 'Streak:',
  'Скор.:': 'Spd.:',
  'Скорость резки x2 на 5.5с': '2x cutting speed for 5.5s',
  'Следующий луч с огромным взрывом': 'Next shot has a huge blast radius',
  'Смаз:': 'Slice:',
  'Соперник принял вашу ставку!': 'Opponent accepted your wager!',
  'Спецэффекты И-И-горя (': 'I-I-Gor FX (',
  'Спецэффекты И-И-горя:': 'I-I-Gor FX:',
  'Сразу отрезает безопасный край': 'Instantly claims a safe edge',
  'Стартовый бонус: 10 000 🪙. Пополните пакет, сыграйте на ставку или купите спецэффект И-И-горя!':
    'Starting bonus: 10,000 🪙. Top up, play a wager match, or unlock Boss I-I-Gor FX!',
  'Статус:': 'Status:',
  'Стены:': 'Walls:',
  'Стол': 'Table',
  'Стоп': 'Stop',
  'Стопорит И-И-горя на 4.5с': 'Freezes I-I-Gor for 4.5s',
  'Счёт раундов:': 'Round Score:',
  'Счёт:': 'Score:',
  'Сыграть ещё': 'Play Again',
  'Сыграть реванш': 'Play Rematch',
  'ТЕКУЩАЯ': 'CURRENT',
  'Так миниатюра выглядит внутри любой игры:': 'How your thumbnail looks inside every game:',
  'Текущий лимит дуэлей: до': 'Current duel target: first to',
  'Тормоз + лёд боссу (5.5с)': 'Slow-mo + boss freeze (5.5s)',
  'Точные условия победы над боссом «И-И-горь» (все 14 игр)':
    'Exact Victory Conditions vs Boss I-I-Gor (All 14 Games)',
  'Турбо-финты': 'Turbo Tricks',
  'Удалить мои данные (GDPR)': 'Erase My Data (GDPR)',
  'Управление: WASD / Стрелки (2P: WASD и Стрелки) · Полный экран: F · Пауза: P · Мьют: M':
    'Controls: WASD / Arrows (2P: WASD & Arrows) · Fullscreen: F · Pause: P · Mute: M',
  'Управление: мышь / палец или A / D (Игрок 2: ← / →) · Полный экран: F · Пауза: P · Мьют: M':
    'Controls: Mouse / touch or A / D (P2: ← / →) · Fullscreen: F · Pause: P · Mute: M',
  'Управление: мышь по полю, касание пальцем или клавиши W / S / ↑ / ↓ · Полный экран: F · Пауза: P · Мьют: M':
    'Controls: Mouse, touch, or W / S / ↑ / ↓ · Fullscreen: F · Pause: P · Mute: M',
  'Усильте арену молниями, золотым щитом, плазмой и короной босса за токены!':
    'Upgrade your arena with lightning, golden shield, plasma, and boss crown using tokens!',
  'Условие победы над И-И-горем:': 'Victory Condition vs I-I-Gor:',
  'Файлы документации': 'Documentation Files',
  'Финты 3D-колодца И-И-горя (1–4)': '3D Well Tricks vs I-I-Gor (1–4)',
  'Финты И-И-горя (1–4)': 'Tricks vs I-I-Gor (1–4)',
  'Финты Свет-Кроя И-И-горя (1–4)': 'Light Cut Tricks vs I-I-Gor (1–4)',
  'Финты Трон-полигона И-И-горя (1–4)': 'Tron Grid Tricks vs I-I-Gor (1–4)',
  'Финты в туннеле И-И-горя (клавиши 1–4)': '3D Tunnel Tricks vs I-I-Gor (Keys 1–4)',
  'Финты пинбола И-И-горя (1–4)': 'Pinball Tricks vs I-I-Gor (1–4)',
  'Хочет:': 'Wants:',
  'Чек': 'Receipt',
  'Чтобы продолжить играть в аркаду Atari без ограничений, отсканируйте QR-код камерой телефона для «оплаты жетона».':
    'To continue playing Atari Arcade with no limits, scan the QR code with your phone to insert a coin.',
  'Шары:': 'Balls:',
  'Энергия копится автоматически и за удачные действия. Клавиши 1–4 активируют щит, усиление, заморозку и супер-удар.':
    'Energy charges automatically and from skilled hits. Keys 1–4 trigger Shield, Boost, Freeze, and Super-Attack.',
  'Энергия:': 'Energy:',
  'Яблоки:': 'Apples:',
  'во всех 9 играх Atari!': 'across all 14 arcade games!',
  'и добавьте ваш адрес': 'and add your domain',
  'и папку': 'and publish folder',
  'разрешаю показывать в списке игроков только мой позывной, выбранную игру, размер ставки и статистику побед. Мой email не виден другим игрокам; я могу удалить все данные в 1 клик.':
    'I allow showing only my callsign, chosen game, stake, and win stats in the lobby. My email stays private; I can erase all data in 1 click.',
  'ракеткой': 'paddle',
  '— финты И-И-горя': '— I-I-Gor counter-tricks',
  '⚡ Заппер (': '⚡ Zapper (',
  '⚡ Огонь': '⚡ Fire',
  '⚡ Прыжок': '⚡ Jump',
  '⚡ Смаз-турбо (удерживай при ударе)': '⚡ Curve Turbo (hold on hit)',
  '⚡ ТОЛЧОК': '⚡ NUDGE',
  '🪙 · Курс: $10 = 10 000 🪙': '🪙 · Rate: $10 = 10,000 🪙',
  '🪙 · Общий банк': '🪙 · Total Pot',
  '🪙). После входа ваш аватар и бабло попадут в общую таблицу всех игроков!':
    '🪙). Sign in to place your avatar and bank on the global leaderboard!',
  'До': 'To',
  'до': 'to',
  'и': 'and',
  'с': 'with',
  'из': 'of',
  'поставил': 'wagered',
  'побед': 'wins',
};

const ALL_EXACT_EN: Record<string, string> = {
  ...VOICE_EXACT_EN,
  ...EXACT_EN,
  ...MODAL_AND_EXTRA_EN,
};

/**
 * Translates any Russian string to English when lang === 'en'.
 * Fast no-op if lang === 'ru' or string has no Cyrillic characters.
 */
export function translateText(input: string, lang: AppLanguage = currentLangState): string {
  if (lang !== 'en' || !input || !CYRILLIC_RE.test(input)) return input;

  const leadingSpace = input.match(/^\s*/)?.[0] ?? '';
  const trailingSpace = input.match(/\s*$/)?.[0] ?? '';
  const core = input.trim();
  if (!core) return input;

  // 1. Exact lookup
  const exactHit = ALL_EXACT_EN[core];
  if (exactHit) return `${leadingSpace}${exactHit}${trailingSpace}`;

  // 2. Regex dynamic templates
  for (const [pattern, replacer] of REGEX_EN) {
    const match = core.match(pattern);
    if (match) {
      return `${leadingSpace}${replacer(...match)}${trailingSpace}`;
    }
  }

  // 3. Phrase-level fallback substitution
  let result = core;
  for (const [ru, en] of PHRASE_REPLACEMENTS) {
    if (result.includes(ru)) {
      result = result.split(ru).join(en);
    }
  }

  // 4. Secondary word-level Russian->English arcade glossary if any Cyrillic remains
  if (CYRILLIC_RE.test(result)) {
    result = applyGlossaryFallback(result);
  }

  return `${leadingSpace}${result}${trailingSpace}`;
}

const WORD_GLOSSARY: Array<[RegExp, string]> = [
  [/\bПобеда\b/g, 'Victory'],
  [/\bПоражение\b/g, 'Defeat'],
  [/\bПобед[аыу]?\b/gi, 'Wins'],
  [/\bИгрок[аиов]?\b/gi, 'Player'],
  [/\bСоперник[аиов]?\b/gi, 'Opponent'],
  [/\bБосс[ау]?\b/gi, 'Boss'],
  [/\bРейтинг[ае]?\b/gi, 'Rating'],
  [/\bТокен[аыов]?\b/gi, 'Tokens'],
  [/\bБабл[ао]\b/gi, 'Tokens'],
  [/\bСтавк[аиуе]\b/gi, 'Stake'],
  [/\bБанк[ае]?\b/gi, 'Bank'],
  [/\bАватарк?[аиуе]?\b/gi, 'Avatar'],
  [/\bАрен[аыуе]\b/gi, 'Arena'],
  [/\bМатч[аие]?\b/gi, 'Match'],
  [/\bВызов[ае]?\b/gi, 'Challenge'],
  [/\bДуэл[ьи]\b/gi, 'Duel'],
  [/\bРаунд[аыов]?\b/gi, 'Round'],
  [/\bВолн[аыу]\b/gi, 'Wave'],
  [/\bУровн[яейи]+\b/gi, 'Level'],
  [/\bСектор[аыов]?\b/gi, 'Sector'],
  [/\bЛабиринт[аыов]?\b/gi, 'Maze'],
  [/\bКирпич[ией]+\b/gi, 'Bricks'],
  [/\bПризрак[иов]?\b/gi, 'Ghosts'],
  [/\bБомб[аыу]?\b/gi, 'Bomb'],
  [/\bТанк[аиов]?\b/gi, 'Tank'],
  [/\bКорабл[ьяи]\b/gi, 'Ship'],
  [/\bРакетк[аиуе]\b/gi, 'Paddle'],
  [/\bМяч[аи]?\b/gi, 'Ball'],
  [/\bШар[аыов]?\b/gi, 'Ball'],
  [/\bСтен[аыу]\b/gi, 'Wall'],
  [/\bЛуч[аи]?\b/gi, 'Beam'],
  [/\bЩит[аы]?\b/gi, 'Shield'],
  [/\bБрон[яию]\b/gi, 'Armor'],
  [/\bМагнит[ае]?\b/gi, 'Magnet'],
  [/\bТелепорт[аы]?\b/gi, 'Teleport'],
  [/\bЗаморозк[аиу]\b/gi, 'Freeze'],
  [/\bСкорост[ьи]\b/gi, 'Speed'],
  [/\bУскорени[ея]\b/gi, 'Boost'],
  [/\bОчк[иов]+\b/gi, 'Points'],
  [/\bЖизн[ией]+\b/gi, 'Lives'],
  [/\bСери[яию]\b/gi, 'Streak'],
  [/\bМножител[ья]\b/gi, 'Multiplier'],
  [/\bРекорд[аыов]?\b/gi, 'Record'],
  [/\bВерси[яию]\b/gi, 'Version'],
  [/\bДокументаци[яию]\b/gi, 'Docs'],
  [/\bНастройк[иа]\b/gi, 'Settings'],
  [/\bУправлени[ея]\b/gi, 'Controls'],
  [/\bКлавиш[аи]\b/gi, 'Keys'],
  [/\bКнопк[аиу]\b/gi, 'Button'],
  [/\bРежим[ае]?\b/gi, 'Mode'],
  [/\bСложност[ьи]\b/gi, 'Difficulty'],
  [/\bОнлайн[ае]?\b/gi, 'Online'],
  [/\bОфлайн\b/gi, 'Offline'],
  [/\bПрофил[ья]\b/gi, 'Profile'],
  [/\bНик[ае]?\b/gi, 'Callsign'],
  [/\bПозывной\b/gi, 'Callsign'],
  [/\bЗаявк[аиу]\b/gi, 'Slot'],
  [/\bСпис[окке]+\b/gi, 'List'],
  [/\bТаблица\b/gi, 'Table'],
  [/\bМагазин\b/gi, 'Shop'],
  [/\bСпецэффект[аыов]?\b/gi, 'FX'],
  [/\bБесплатн[оаыей]+\b/gi, 'Free'],
  [/\bПолный экран\b/gi, 'Fullscreen'],
  [/\bЗвук[аи]?\b/gi, 'Sound'],
  [/\bМузык[аиу]\b/gi, 'Music'],
  [/\bГолос[ае]?\b/gi, 'Voice'],
  [/\bСигнал[ае]?\b/gi, 'Signal'],
  [/\bЭкран[ае]?\b/gi, 'Screen'],
  [/\bУведомлени[яей]+\b/gi, 'Notifications'],
  [/\bЦель\b/gi, 'Goal'],
  [/\bФлот[ае]?\b/gi, 'Fleet'],
  [/\bВирус[аыов]?\b/gi, 'Virus'],
  [/\bОбод[ае]?\b/gi, 'Rim'],
  [/\bКолодец\b/gi, 'Well'],
  [/\bТуннел[ьяе]\b/gi, 'Tunnel'],
  [/\bГравитаци[яию]\b/gi, 'Gravity'],
  [/\bПланет[аыу]\b/gi, 'Planet'],
  [/\bТорпед[аыу]\b/gi, 'Torpedo'],
  [/\bЯблок[аои]\b/gi, 'Apple'],
  [/\bХвост[ае]?\b/gi, 'Tail'],
  [/\bВихр[ья]\b/gi, 'Vortex'],
  [/\bПоле\b/gi, 'Grid'],
  [/\bЗахват[ае]?\b/gi, 'Capture'],
  [/\bФлиппер[аыов]?\b/gi, 'Flipper'],
  [/\bБампер[аыов]?\b/gi, 'Bumper'],
  [/\bСупер-пилюл[яи]\b/gi, 'Power Pellet'],
  [/\bСупер-Заппер[аом]?\b/gi, 'Super-Zapper'],
  [/\bГиперпрыжок\b/gi, 'Hyperjump'],
  [/\bОгненный\b/gi, 'Fire'],
  [/\bЗолотой\b/gi, 'Golden'],
  [/\bНеоновый\b/gi, 'Neon'],
  [/\bАркадный\b/gi, 'Arcade'],
  [/\bИгра\b/gi, 'Game'],
  [/\bИгры\b/gi, 'Games'],
  [/\bОгонь\b/gi, 'Fire'],
  [/\bПрыжок\b/gi, 'Jump'],
  [/\bВраг[аиов]?\b/gi, 'Enemy'],
  [/\bСчёт\b/gi, 'Score'],
  [/\bВремя\b/gi, 'Time'],
  [/\bГотов[аы]?\b/gi, 'Ready'],
  [/\bОшибка\b/gi, 'Error'],
];

function applyGlossaryFallback(text: string): string {
  let out = text;
  for (const [re, rep] of WORD_GLOSSARY) {
    out = out.replace(re, rep);
  }
  return out;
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

function translateDomSubtree(root: Node): void {
  if (currentLangState !== 'en') return;

  const walker = document.createTreeWalker(
    root,
    NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT
  );

  const processNode = (node: Node) => {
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
      if (el.getAttribute('data-no-i18n') === '1') return;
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
        if (m.type === 'characterData' && m.target) {
          const val = m.target.nodeValue;
          if (val && CYRILLIC_RE.test(val)) {
            const next = translateText(val, 'en');
            if (next !== val) m.target.nodeValue = next;
          }
        } else if (m.type === 'attributes' && m.target instanceof Element && m.attributeName) {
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
