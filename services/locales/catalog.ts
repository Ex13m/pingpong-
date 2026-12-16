/**
 * Unified, Deduplicated & Verified Bilingual Language Catalog (RU <-> EN).
 * Single source of truth for all UI, theme styles (Atari 1972, Super Modern, Nano Banana 3),
 * all 14 arcade arenas, online lobby, modals, documentation, and tactical radio voice lines.
 *
 * Automated verification: run `npm run verify:i18n`.
 */

export type CatalogCategory =
  | 'voice'
  | 'themes_nano_banana'
  | 'themes_super_modern'
  | 'navigation_header'
  | 'games_selector'
  | 'arenas_hud'
  | 'online_lobby'
  | 'token_shop'
  | 'version_docs'
  | 'modals_alerts'
  | 'dynamic_fragments';

export interface BilingualEntry {
  readonly id: string;
  readonly category: CatalogCategory;
  readonly ru: string;
  readonly en: string;
}

export const LANGUAGE_CATALOG: readonly BilingualEntry[] = [
  {
    "id": "voice_001",
    "category": "voice",
    "ru": "Боевая тарелка в секторе!",
    "en": "Hostile saucer in sector!"
  },
  {
    "id": "voice_002",
    "category": "voice",
    "ru": "Бомбы-обманки!",
    "en": "Decoy bombs deployed!"
  },
  {
    "id": "voice_003",
    "category": "voice",
    "ru": "Броня включена!",
    "en": "Armor shields up!"
  },
  {
    "id": "voice_004",
    "category": "voice",
    "ru": "Вас вызвали на онлайн-матч!",
    "en": "Incoming online duel challenge! Copy!"
  },
  {
    "id": "voice_005",
    "category": "voice",
    "ru": "Вирусы захватили твой обод! Ха-ха!",
    "en": "Viruses took your rim! Ha-ha!"
  },
  {
    "id": "voice_006",
    "category": "voice",
    "ru": "Вихрь И-И-горя ускоряется! Береги луч!",
    "en": "I-I-Gor vortex accelerating! Protect your beam!"
  },
  {
    "id": "voice_007",
    "category": "voice",
    "ru": "Включаю белую дыру!",
    "en": "White hole engaged! Gravity inverted!"
  },
  {
    "id": "voice_008",
    "category": "voice",
    "ru": "Включаю магнит!",
    "en": "Engaging magnet field!"
  },
  {
    "id": "voice_009",
    "category": "voice",
    "ru": "Включаю турбо-скорость!",
    "en": "Engaging turbo speed!"
  },
  {
    "id": "voice_010",
    "category": "voice",
    "ru": "Внимание! Включён режим И-И-горь!",
    "en": "Attention! Boss I-I-Gor mode engaged! Watch your six!"
  },
  {
    "id": "voice_011",
    "category": "voice",
    "ru": "Восстанавливаю стену!",
    "en": "Rebuilding the wall!"
  },
  {
    "id": "voice_012",
    "category": "voice",
    "ru": "Вы взорвали арену И-И-горя!",
    "en": "You blew up I-I-Gor arena!"
  },
  {
    "id": "voice_013",
    "category": "voice",
    "ru": "Вы перехитрили змею И-И-горя!",
    "en": "You outsmarted I-I-Gor snake!"
  },
  {
    "id": "voice_014",
    "category": "voice",
    "ru": "Вы разбили танковую армию И-И-горя!",
    "en": "You smashed I-I-Gor tank battalion!"
  },
  {
    "id": "voice_015",
    "category": "voice",
    "ru": "Вы съели весь лабиринт И-И-горя!",
    "en": "You devoured I-I-Gor entire maze!"
  },
  {
    "id": "voice_016",
    "category": "voice",
    "ru": "Вызов принят! Матч начинается!",
    "en": "Challenge accepted! Match starting now! Engage!"
  },
  {
    "id": "voice_017",
    "category": "voice",
    "ru": "Выключаю свет!",
    "en": "Cutting the lights!"
  },
  {
    "id": "voice_018",
    "category": "voice",
    "ru": "Галактика захвачена И-И-горем!",
    "en": "Galaxy conquered by I-I-Gor!"
  },
  {
    "id": "voice_019",
    "category": "voice",
    "ru": "Гиперпрыжок флота!",
    "en": "Fleet hyperjump!"
  },
  {
    "id": "voice_020",
    "category": "voice",
    "ru": "Гравитационная воронка!",
    "en": "Gravity vortex active!"
  },
  {
    "id": "voice_021",
    "category": "voice",
    "ru": "Гравитация И-И-горя сильнее тебя!",
    "en": "I-I-Gor gravity is stronger than you!"
  },
  {
    "id": "voice_022",
    "category": "voice",
    "ru": "Джекпот! Ты сломал мой пинбол-автомат!",
    "en": "Jackpot! You broke my pinball machine!"
  },
  {
    "id": "voice_023",
    "category": "voice",
    "ru": "И-И-горь обвил вас вокруг пальца!",
    "en": "I-I-Gor wrapped right around you!"
  },
  {
    "id": "voice_024",
    "category": "voice",
    "ru": "Квантовый вихрь перерезал твой луч!",
    "en": "Quantum vortex severed your beam!"
  },
  {
    "id": "voice_025",
    "category": "voice",
    "ru": "Космос И-И-горя слишком опасен!",
    "en": "I-I-Gor deep space is too dangerous!"
  },
  {
    "id": "voice_026",
    "category": "voice",
    "ru": "Крепость И-И-горя разрушена!",
    "en": "I-I-Gor fortress destroyed!"
  },
  {
    "id": "voice_027",
    "category": "voice",
    "ru": "Кручу туннель! Держись!",
    "en": "Spinning the tunnel! Hold tight!"
  },
  {
    "id": "voice_028",
    "category": "voice",
    "ru": "Лови второй шар!",
    "en": "Catch the second ball!"
  },
  {
    "id": "voice_029",
    "category": "voice",
    "ru": "Лови глюк-стену!",
    "en": "Deploying glitch wall!"
  },
  {
    "id": "voice_030",
    "category": "voice",
    "ru": "Лови два мяча!",
    "en": "Catch two balls!"
  },
  {
    "id": "voice_031",
    "category": "voice",
    "ru": "Лови дикий смаз!",
    "en": "Catch this curve slice!"
  },
  {
    "id": "voice_032",
    "category": "voice",
    "ru": "Лови мега-бомбу!",
    "en": "Incoming mega bomb!"
  },
  {
    "id": "voice_033",
    "category": "voice",
    "ru": "Лови метеоритный дождь!",
    "en": "Incoming meteor shower!"
  },
  {
    "id": "voice_034",
    "category": "voice",
    "ru": "Лови рикошет!",
    "en": "Watch the ricochet!"
  },
  {
    "id": "voice_035",
    "category": "voice",
    "ru": "Лови тройной десант!",
    "en": "Incoming triple drop!"
  },
  {
    "id": "voice_036",
    "category": "voice",
    "ru": "Магнитный перехват!",
    "en": "Magnetic intercept!"
  },
  {
    "id": "voice_037",
    "category": "voice",
    "ru": "Мини-ракетка!",
    "en": "Mini paddle activated!"
  },
  {
    "id": "voice_038",
    "category": "voice",
    "ru": "Мой хвост длиннее!",
    "en": "My tail is longer!"
  },
  {
    "id": "voice_039",
    "category": "voice",
    "ru": "Муа-ха-ха-ха-ха! И-И-горь вас развёл! Играйте бесплатно!",
    "en": "Muahahaha! I-I-Gor got you! Play for free, over!"
  },
  {
    "id": "voice_040",
    "category": "voice",
    "ru": "Не достанешь!",
    "en": "Missed me!"
  },
  {
    "id": "voice_041",
    "category": "voice",
    "ru": "Не может быть! Ты перерезал мой неоновый след!",
    "en": "No way! You cut across my neon light trail!"
  },
  {
    "id": "voice_042",
    "category": "voice",
    "ru": "Невероятная баллистика! Ты обогнул все мои чёрные дыры!",
    "en": "Insane ballistics! You curved around all my black holes!"
  },
  {
    "id": "voice_043",
    "category": "voice",
    "ru": "Невероятно! Вы разгромили И-И-горя!",
    "en": "Unbelievable! You crushed I-I-Gor! Over!"
  },
  {
    "id": "voice_044",
    "category": "voice",
    "ru": "Невероятно! Ты порвал туннель И-И-горя!",
    "en": "Incredible! You tore through I-I-Gor tunnel!"
  },
  {
    "id": "voice_045",
    "category": "voice",
    "ru": "Оп, перепрыгнул!",
    "en": "Hah, jumped right over it!"
  },
  {
    "id": "voice_046",
    "category": "voice",
    "ru": "Орбитальный залп!",
    "en": "Orbital barrage incoming!"
  },
  {
    "id": "voice_047",
    "category": "voice",
    "ru": "Перехват мяча!",
    "en": "Ball intercepted!"
  },
  {
    "id": "voice_048",
    "category": "voice",
    "ru": "Пилюли не помогут!",
    "en": "Pellets will not save you!"
  },
  {
    "id": "voice_049",
    "category": "voice",
    "ru": "Подкрепление!",
    "en": "Reinforcements inbound!"
  },
  {
    "id": "voice_050",
    "category": "voice",
    "ru": "Призраки И-И-горя поймали вас!",
    "en": "I-I-Gor ghosts got you!"
  },
  {
    "id": "voice_051",
    "category": "voice",
    "ru": "Призрачный шар!",
    "en": "Phantom ball incoming!"
  },
  {
    "id": "voice_052",
    "category": "voice",
    "ru": "Проверка связи! Рация Аркады 72 на приёме! К бою готов!",
    "en": "Radio check! Arcade 72 comms online and loud and clear! Ready for combat, over!"
  },
  {
    "id": "voice_053",
    "category": "voice",
    "ru": "Раскручиваю колодец!",
    "en": "Spinning up the well!"
  },
  {
    "id": "voice_054",
    "category": "voice",
    "ru": "Ставлю лазерные преграды!",
    "en": "Deploying laser barriers!"
  },
  {
    "id": "voice_055",
    "category": "voice",
    "ru": "Телепорт призрака!",
    "en": "Ghost teleport!"
  },
  {
    "id": "voice_056",
    "category": "voice",
    "ru": "Телепорт танка!",
    "en": "Tank teleporting!"
  },
  {
    "id": "voice_057",
    "category": "voice",
    "ru": "Телепорт!",
    "en": "Teleport engaged!"
  },
  {
    "id": "voice_058",
    "category": "voice",
    "ru": "Ты зачистил весь мой 3D-колодец!",
    "en": "You cleared my entire 3D well!"
  },
  {
    "id": "voice_059",
    "category": "voice",
    "ru": "Ты зачистил все астероидные секторы И-И-горя!",
    "en": "You cleared all I-I-Gor asteroid sectors!"
  },
  {
    "id": "voice_060",
    "category": "voice",
    "ru": "Ты отрезал почти весь мой полигон!",
    "en": "You sliced off almost my entire grid!"
  },
  {
    "id": "voice_061",
    "category": "voice",
    "ru": "Уменьшаю ракетку!",
    "en": "Shrinking your paddle!"
  },
  {
    "id": "voice_062",
    "category": "voice",
    "ru": "Флот И-И-горя уничтожен!",
    "en": "I-I-Gor fleet annihilated!"
  },
  {
    "id": "voice_063",
    "category": "voice",
    "ru": "Ха-ха-ха! Туннель И-И-горя слишком быстрый для тебя!",
    "en": "Hahaha! I-I-Gor tunnel is too fast for you!"
  },
  {
    "id": "voice_064",
    "category": "voice",
    "ru": "Ха-ха! И-И-горь не проигрывает!",
    "en": "Ha-ha! I-I-Gor never loses! Over and out!"
  },
  {
    "id": "voice_065",
    "category": "voice",
    "ru": "Ха-ха! Мои бомбы круче!",
    "en": "Ha-ha! My bombs pack a bigger punch!"
  },
  {
    "id": "voice_066",
    "category": "voice",
    "ru": "Ха-ха! Мои лазерные стены не пробить!",
    "en": "Ha-ha! You cannot break my laser walls!"
  },
  {
    "id": "voice_067",
    "category": "voice",
    "ru": "Ха-ха! Стена И-И-горя устояла!",
    "en": "Ha-ha! I-I-Gor wall held strong!"
  },
  {
    "id": "voice_068",
    "category": "voice",
    "ru": "Ха-ха! Танк И-И-горя непобедим!",
    "en": "Ha-ha! I-I-Gor tank is invincible!"
  },
  {
    "id": "voice_069",
    "category": "voice",
    "ru": "Ха-ха! Я поставил щит!",
    "en": "Ha-ha! Shield deployed!"
  },
  {
    "id": "voice_070",
    "category": "voice",
    "ru": "Чёрная дыра на максимум!",
    "en": "Black hole to maximum power!"
  },
  {
    "id": "voice_071",
    "category": "voice",
    "ru": "Шар улетел! Автомат И-И-горя победил!",
    "en": "Ball drained! I-I-Gor machine wins!"
  },
  {
    "id": "themes_nano_banana_001",
    "category": "themes_nano_banana",
    "ru": "5 стилей Nano Banana 3:",
    "en": "5 Nano Banana 3 Styles:"
  },
  {
    "id": "themes_nano_banana_002",
    "category": "themes_nano_banana",
    "ru": "Базальтовая броня и магма",
    "en": "Basalt Armor & Magma"
  },
  {
    "id": "themes_nano_banana_003",
    "category": "themes_nano_banana",
    "ru": "Бархатный космос и звёздная пыль",
    "en": "Velvet Cosmos & Stardust"
  },
  {
    "id": "themes_nano_banana_004",
    "category": "themes_nano_banana",
    "ru": "Био-Океан",
    "en": "Bio Ocean"
  },
  {
    "id": "themes_nano_banana_005",
    "category": "themes_nano_banana",
    "ru": "Изумруд Деко",
    "en": "Emerald Deco"
  },
  {
    "id": "themes_nano_banana_006",
    "category": "themes_nano_banana",
    "ru": "Кибер-Золото",
    "en": "Cyber Gold"
  },
  {
    "id": "themes_nano_banana_007",
    "category": "themes_nano_banana",
    "ru": "Космо-Небула",
    "en": "Cosmic Nebula"
  },
  {
    "id": "themes_nano_banana_008",
    "category": "themes_nano_banana",
    "ru": "Лава-Меха",
    "en": "Lava Mecha"
  },
  {
    "id": "themes_nano_banana_009",
    "category": "themes_nano_banana",
    "ru": "Обсидиан и расплавленное золото",
    "en": "Obsidian & Molten Gold"
  },
  {
    "id": "themes_nano_banana_010",
    "category": "themes_nano_banana",
    "ru": "Полированный нефрит и филигрань",
    "en": "Polished Jade & Filigree"
  },
  {
    "id": "themes_nano_banana_011",
    "category": "themes_nano_banana",
    "ru": "Сапфировое стекло и неоновый риф",
    "en": "Sapphire Glass & Neon Reef"
  },
  {
    "id": "themes_nano_banana_012",
    "category": "themes_nano_banana",
    "ru": "Nano Banana 3 — нажмите, чтобы переключать 5 уникальных 3D-арт дизайнов",
    "en": "Nano Banana 3 — click to cycle 5 unique 3D art designs"
  },
  {
    "id": "themes_super_modern_001",
    "category": "themes_super_modern",
    "ru": "Ар-деко",
    "en": "Art Deco"
  },
  {
    "id": "themes_super_modern_002",
    "category": "themes_super_modern",
    "ru": "Вид",
    "en": "Style"
  },
  {
    "id": "themes_super_modern_003",
    "category": "themes_super_modern",
    "ru": "Вулканическая Кузня",
    "en": "Magma Forge"
  },
  {
    "id": "themes_super_modern_004",
    "category": "themes_super_modern",
    "ru": "Гекса-сетка",
    "en": "Hex Grid"
  },
  {
    "id": "themes_super_modern_005",
    "category": "themes_super_modern",
    "ru": "Глубокая Орбита",
    "en": "Deep Orbit"
  },
  {
    "id": "themes_super_modern_006",
    "category": "themes_super_modern",
    "ru": "Горизонт 3D",
    "en": "Horizon 3D"
  },
  {
    "id": "themes_super_modern_007",
    "category": "themes_super_modern",
    "ru": "Графитовый Монолит",
    "en": "Graphite Monolith"
  },
  {
    "id": "themes_super_modern_008",
    "category": "themes_super_modern",
    "ru": "Звёздное поле",
    "en": "Starfield"
  },
  {
    "id": "themes_super_modern_009",
    "category": "themes_super_modern",
    "ru": "Изумрудный Корт",
    "en": "Emerald Court"
  },
  {
    "id": "themes_super_modern_010",
    "category": "themes_super_modern",
    "ru": "Инженерный Чертёж",
    "en": "Tactical Blueprint"
  },
  {
    "id": "themes_super_modern_011",
    "category": "themes_super_modern",
    "ru": "Комета",
    "en": "Comet"
  },
  {
    "id": "themes_super_modern_012",
    "category": "themes_super_modern",
    "ru": "Ледяная Арена",
    "en": "Ice Arena"
  },
  {
    "id": "themes_super_modern_013",
    "category": "themes_super_modern",
    "ru": "Модерн",
    "en": "Modern"
  },
  {
    "id": "themes_super_modern_014",
    "category": "themes_super_modern",
    "ru": "Монолит",
    "en": "Monolith"
  },
  {
    "id": "themes_super_modern_015",
    "category": "themes_super_modern",
    "ru": "Новый вид",
    "en": "Shuffle Style"
  },
  {
    "id": "themes_super_modern_016",
    "category": "themes_super_modern",
    "ru": "Обсидиан и Золото",
    "en": "Obsidian & Gold"
  },
  {
    "id": "themes_super_modern_017",
    "category": "themes_super_modern",
    "ru": "Плазма",
    "en": "Plasma"
  },
  {
    "id": "themes_super_modern_018",
    "category": "themes_super_modern",
    "ru": "Призма",
    "en": "Prism"
  },
  {
    "id": "themes_super_modern_019",
    "category": "themes_super_modern",
    "ru": "Радар-сетка",
    "en": "Radar Grid"
  },
  {
    "id": "themes_super_modern_020",
    "category": "themes_super_modern",
    "ru": "Сгенерировать новый случайный дизайн арены",
    "en": "Generate a new random arena design"
  },
  {
    "id": "themes_super_modern_021",
    "category": "themes_super_modern",
    "ru": "Случайный дизайн — меняет геометрию поля, формы объектов и палитру",
    "en": "Random design — changes court geometry, shapes & palette"
  },
  {
    "id": "themes_super_modern_022",
    "category": "themes_super_modern",
    "ru": "Солнечный Горизонт",
    "en": "Solar Horizon"
  },
  {
    "id": "themes_super_modern_023",
    "category": "themes_super_modern",
    "ru": "Стадион",
    "en": "Stadium"
  },
  {
    "id": "themes_super_modern_024",
    "category": "themes_super_modern",
    "ru": "Стиль арены и звук",
    "en": "Arena Style & Audio"
  },
  {
    "id": "themes_super_modern_025",
    "category": "themes_super_modern",
    "ru": "Стиль:",
    "en": "Style:"
  },
  {
    "id": "themes_super_modern_026",
    "category": "themes_super_modern",
    "ru": "Супер Модерн",
    "en": "Super Modern"
  },
  {
    "id": "themes_super_modern_027",
    "category": "themes_super_modern",
    "ru": "Турбо-шевроны",
    "en": "Turbo Chevrons"
  },
  {
    "id": "themes_super_modern_028",
    "category": "themes_super_modern",
    "ru": "Энерго-кольцо",
    "en": "Energy Ring"
  },
  {
    "id": "navigation_header_001",
    "category": "navigation_header",
    "ru": "Аркада 72",
    "en": "Arcade 72"
  },
  {
    "id": "navigation_header_002",
    "category": "navigation_header",
    "ru": "Включить звук",
    "en": "Unmute Audio"
  },
  {
    "id": "navigation_header_003",
    "category": "navigation_header",
    "ru": "Включить или выключить CRT-линии кинескопа",
    "en": "Toggle retro CRT scanlines"
  },
  {
    "id": "navigation_header_004",
    "category": "navigation_header",
    "ru": "Выключить звук",
    "en": "Mute Audio"
  },
  {
    "id": "navigation_header_005",
    "category": "navigation_header",
    "ru": "Закрыть настройки",
    "en": "Close Settings"
  },
  {
    "id": "navigation_header_006",
    "category": "navigation_header",
    "ru": "Звук",
    "en": "Sound"
  },
  {
    "id": "navigation_header_007",
    "category": "navigation_header",
    "ru": "Калинка",
    "en": "Kalinka"
  },
  {
    "id": "navigation_header_008",
    "category": "navigation_header",
    "ru": "Коробейники",
    "en": "Korobeiniki"
  },
  {
    "id": "navigation_header_009",
    "category": "navigation_header",
    "ru": "Музыка",
    "en": "Music"
  },
  {
    "id": "navigation_header_010",
    "category": "navigation_header",
    "ru": "Музыкальный трек:",
    "en": "Music Track:"
  },
  {
    "id": "navigation_header_011",
    "category": "navigation_header",
    "ru": "Мьют вкл",
    "en": "Muted"
  },
  {
    "id": "navigation_header_012",
    "category": "navigation_header",
    "ru": "Настройки звука и стиля",
    "en": "Audio & Style Settings"
  },
  {
    "id": "navigation_header_013",
    "category": "navigation_header",
    "ru": "Открыть историю версий и документацию проекта",
    "en": "Open version history and project documentation"
  },
  {
    "id": "navigation_header_014",
    "category": "navigation_header",
    "ru": "Полный мьют (клавиша M)",
    "en": "Mute All Audio (Key M)"
  },
  {
    "id": "navigation_header_015",
    "category": "navigation_header",
    "ru": "Проверка рации",
    "en": "Radio Check"
  },
  {
    "id": "navigation_header_016",
    "category": "navigation_header",
    "ru": "Рация",
    "en": "Radio"
  },
  {
    "id": "navigation_header_017",
    "category": "navigation_header",
    "ru": "Рация (Тест)",
    "en": "Radio (Test)"
  },
  {
    "id": "navigation_header_018",
    "category": "navigation_header",
    "ru": "Статистика",
    "en": "Stats"
  },
  {
    "id": "navigation_header_019",
    "category": "navigation_header",
    "ru": "Статистика посещений и пользователей",
    "en": "Visits & Users Analytics"
  },
  {
    "id": "navigation_header_020",
    "category": "navigation_header",
    "ru": "Эффекты",
    "en": "SFX"
  },
  {
    "id": "games_selector_001",
    "category": "games_selector",
    "ru": "2P Обод-Темпест",
    "en": "2P Rim Tempest"
  },
  {
    "id": "games_selector_002",
    "category": "games_selector",
    "ru": "6 авторских хитов И-И-горя",
    "en": "6 I-I-Gor Originals"
  },
  {
    "id": "games_selector_003",
    "category": "games_selector",
    "ru": "6 хитов И-И-горя (Гипер-Сквош 3D, Трон-Байки, Глитч-Пинбол, Туннель-Темпест 3D, Грави-Рогатка, Свет-Крой 81) + 8 классик Atari",
    "en": "6 I-I-Gor Originals (Hyper-Squash 3D, Tron Bikes, Glitch Pinball, Tunnel Tempest 3D, Gravity Slingshot, Light Cut 81) + 8 Atari Classics"
  },
  {
    "id": "games_selector_004",
    "category": "games_selector",
    "ru": "8 классических хитов Atari",
    "en": "8 Atari Classics"
  },
  {
    "id": "games_selector_005",
    "category": "games_selector",
    "ru": "АВТОРСКИЕ ХИТЫ И-И-ГОРЯ",
    "en": "I-I-GOR ORIGINALS"
  },
  {
    "id": "games_selector_006",
    "category": "games_selector",
    "ru": "Арканоид",
    "en": "Breakout"
  },
  {
    "id": "games_selector_007",
    "category": "games_selector",
    "ru": "АРКАНОИД",
    "en": "BREAKOUT"
  },
  {
    "id": "games_selector_008",
    "category": "games_selector",
    "ru": "АРКАНОИД · РЕЖИМ И-И-ГОРЬ",
    "en": "BREAKOUT · I-I-GOR MODE"
  },
  {
    "id": "games_selector_009",
    "category": "games_selector",
    "ru": "Арканоид 76",
    "en": "Breakout 76"
  },
  {
    "id": "games_selector_010",
    "category": "games_selector",
    "ru": "Арканоид Atari Breakout",
    "en": "Atari Breakout"
  },
  {
    "id": "games_selector_011",
    "category": "games_selector",
    "ru": "Архитектура и управление",
    "en": "Architecture & Controls"
  },
  {
    "id": "games_selector_012",
    "category": "games_selector",
    "ru": "Астероиды",
    "en": "Asteroids"
  },
  {
    "id": "games_selector_013",
    "category": "games_selector",
    "ru": "АСТЕРОИДЫ",
    "en": "ASTEROIDS"
  },
  {
    "id": "games_selector_014",
    "category": "games_selector",
    "ru": "АСТЕРОИДЫ · РЕЖИМ И-И-ГОРЬ",
    "en": "ASTEROIDS · I-I-GOR MODE"
  },
  {
    "id": "games_selector_015",
    "category": "games_selector",
    "ru": "АСТЕРОИДЫ (ATARI 1979)",
    "en": "ASTEROIDS (ATARI 1979)"
  },
  {
    "id": "games_selector_016",
    "category": "games_selector",
    "ru": "Астероиды 79",
    "en": "Asteroids 79"
  },
  {
    "id": "games_selector_017",
    "category": "games_selector",
    "ru": "Астероиды Atari 1979",
    "en": "Atari Asteroids 1979"
  },
  {
    "id": "games_selector_018",
    "category": "games_selector",
    "ru": "Бомбермен",
    "en": "Bomberman"
  },
  {
    "id": "games_selector_019",
    "category": "games_selector",
    "ru": "БОМБЕРМЕН",
    "en": "BOMBERMAN"
  },
  {
    "id": "games_selector_020",
    "category": "games_selector",
    "ru": "БОМБЕРМЕН · РЕЖИМ И-И-ГОРЬ",
    "en": "BOMBERMAN · I-I-GOR MODE"
  },
  {
    "id": "games_selector_021",
    "category": "games_selector",
    "ru": "БОМБЕРМЕН (ARCADE 83)",
    "en": "BOMBERMAN (ARCADE 83)"
  },
  {
    "id": "games_selector_022",
    "category": "games_selector",
    "ru": "Бомбермен 83",
    "en": "Bomberman 83"
  },
  {
    "id": "games_selector_023",
    "category": "games_selector",
    "ru": "Все 14 игр объединены в каталог (6 хитов И-И-горя + 8 классик Atari) с поддержкой всех 3 тем, Fullscreen (F) и финтов 1–4.",
    "en": "Unified all 14 games (6 I-I-Gor originals + 8 Atari classics) with all 3 visual themes, Fullscreen (F), and 1–4 trick keys."
  },
  {
    "id": "games_selector_024",
    "category": "games_selector",
    "ru": "Гипер-Сквош",
    "en": "Hyper-Squash"
  },
  {
    "id": "games_selector_025",
    "category": "games_selector",
    "ru": "ГИПЕР-СКВОШ · БОСС И-И-ГОРЬ",
    "en": "HYPER-SQUASH · BOSS I-I-GOR"
  },
  {
    "id": "games_selector_026",
    "category": "games_selector",
    "ru": "Гипер-Сквош 3D",
    "en": "Hyper-Squash 3D"
  },
  {
    "id": "games_selector_027",
    "category": "games_selector",
    "ru": "ГИПЕР-СКВОШ 3D",
    "en": "HYPER-SQUASH 3D"
  },
  {
    "id": "games_selector_028",
    "category": "games_selector",
    "ru": "Гипер-Сквош 3D, Трон-Байки и Глитч-Пинбол",
    "en": "Hyper-Squash 3D, Tron Bikes & Glitch Pinball"
  },
  {
    "id": "games_selector_029",
    "category": "games_selector",
    "ru": "ГИПЕР-СКВОШ И-И-ГОРЯ (3D ATARI)",
    "en": "I-I-GOR'S HYPER-SQUASH (3D ATARI)"
  },
  {
    "id": "games_selector_030",
    "category": "games_selector",
    "ru": "Гипер-сквош И-И-горя 3D Туннель",
    "en": "I-I-Gor's Hyper-Squash 3D Tunnel"
  },
  {
    "id": "games_selector_031",
    "category": "games_selector",
    "ru": "Глитч-Пинбол",
    "en": "Glitch Pinball"
  },
  {
    "id": "games_selector_032",
    "category": "games_selector",
    "ru": "ГЛИТЧ-ПИНБОЛ · БОСС И-И-ГОРЬ",
    "en": "GLITCH PINBALL · BOSS I-I-GOR"
  },
  {
    "id": "games_selector_033",
    "category": "games_selector",
    "ru": "Глитч-Пинбол И-И-горя",
    "en": "I-I-Gor's Glitch Pinball"
  },
  {
    "id": "games_selector_034",
    "category": "games_selector",
    "ru": "ГЛИТЧ-ПИНБОЛ И-И-ГОРЯ",
    "en": "I-I-GOR'S GLITCH PINBALL"
  },
  {
    "id": "games_selector_035",
    "category": "games_selector",
    "ru": "ГЛИТЧ-ПИНБОЛ И-И-ГОРЯ (1977)",
    "en": "I-I-GOR'S GLITCH PINBALL (1977)"
  },
  {
    "id": "games_selector_036",
    "category": "games_selector",
    "ru": "Грави-Рогатка",
    "en": "Gravity Slingshot"
  },
  {
    "id": "games_selector_037",
    "category": "games_selector",
    "ru": "ГРАВИ-РОГАТКА · БОСС И-И-ГОРЬ",
    "en": "GRAVITY SLINGSHOT · BOSS I-I-GOR"
  },
  {
    "id": "games_selector_038",
    "category": "games_selector",
    "ru": "Грави-Рогатка И-И-горя",
    "en": "I-I-Gor's Gravity Slingshot"
  },
  {
    "id": "games_selector_039",
    "category": "games_selector",
    "ru": "ГРАВИ-РОГАТКА И-И-ГОРЯ",
    "en": "I-I-GOR'S GRAVITY SLINGSHOT"
  },
  {
    "id": "games_selector_040",
    "category": "games_selector",
    "ru": "ГРАВИ-РОГАТКА И-И-ГОРЯ (1977)",
    "en": "I-I-GOR'S GRAVITY SLINGSHOT (1977)"
  },
  {
    "id": "games_selector_041",
    "category": "games_selector",
    "ru": "ГРАВИ-РОГАТКА И-И-ГОРЯ: ЗАКРУЧИВАЙ ПЛАЗМУ ВОКРУГ ЧЁРНЫХ ДЫР!",
    "en": "I-I-GOR'S GRAVITY SLINGSHOT: CURVE PLASMA AROUND BLACK HOLES!"
  },
  {
    "id": "games_selector_042",
    "category": "games_selector",
    "ru": "Добавлены «Туннель-Темпест 3D» (360°-колодец), «Грави-Рогатка» (баллистика вокруг чёрных и белых дыр) и «Свет-Крой 81» (лазерный захват территории).",
    "en": "Added Tunnel Tempest 3D (360° well), Gravity Slingshot (black/white hole ballistics), and Light Cut 81 (laser territory capture)."
  },
  {
    "id": "games_selector_043",
    "category": "games_selector",
    "ru": "Добавлены первые 3 авторские игры И-И-горя: псевдо-3D «Гипер-Сквош», «Трон-Байки 82» и «Глитч-Пинбол».",
    "en": "Added the first 3 I-I-Gor originals: pseudo-3D Hyper-Squash, Tron Bikes 82, and Glitch Pinball."
  },
  {
    "id": "games_selector_044",
    "category": "games_selector",
    "ru": "Запуск аркадного зала с 8 классическими играми Atari (Пинг-Понг, Танки, Бомбермен, Пакман, Астероиды, Арканоид, Захватчики, Змейка), процедурным WebAudio-звуком и локальным режимом на двоих.",
    "en": "Launched the arcade hall with 8 Atari classics (Pong, Tanks, Bomberman, Pac-Man, Asteroids, Breakout, Space Invaders, Snake), procedural WebAudio sound, and local 2P mode."
  },
  {
    "id": "games_selector_045",
    "category": "games_selector",
    "ru": "Захватчик 78",
    "en": "Invader 78"
  },
  {
    "id": "games_selector_046",
    "category": "games_selector",
    "ru": "Захватчики",
    "en": "Space Invaders"
  },
  {
    "id": "games_selector_047",
    "category": "games_selector",
    "ru": "ЗАХВАТЧИКИ",
    "en": "SPACE INVADERS"
  },
  {
    "id": "games_selector_048",
    "category": "games_selector",
    "ru": "ЗАХВАТЧИКИ · РЕЖИМ И-И-ГОРЬ",
    "en": "SPACE INVADERS · I-I-GOR MODE"
  },
  {
    "id": "games_selector_049",
    "category": "games_selector",
    "ru": "Захватчики 78",
    "en": "Space Invaders 78"
  },
  {
    "id": "games_selector_050",
    "category": "games_selector",
    "ru": "Зачисти 3 астероидных сектора (1/3, 2/3, 3/3) за 3 жизни",
    "en": "Clear 3 asteroid sectors (1/3, 2/3, 3/3) with 3 lives"
  },
  {
    "id": "games_selector_051",
    "category": "games_selector",
    "ru": "Змейка",
    "en": "Snake Duel"
  },
  {
    "id": "games_selector_052",
    "category": "games_selector",
    "ru": "ЗМЕЙКА",
    "en": "SNAKE DUEL"
  },
  {
    "id": "games_selector_053",
    "category": "games_selector",
    "ru": "ЗМЕЙКА · РЕЖИМ И-И-ГОРЬ",
    "en": "SNAKE DUEL · I-I-GOR MODE"
  },
  {
    "id": "games_selector_054",
    "category": "games_selector",
    "ru": "Змейка 76",
    "en": "Snake Duel 76"
  },
  {
    "id": "games_selector_055",
    "category": "games_selector",
    "ru": "ЗМЕЙКА ДУЭЛЬ (ATARI 1976)",
    "en": "SNAKE DUEL (ATARI 1976)"
  },
  {
    "id": "games_selector_056",
    "category": "games_selector",
    "ru": "Змейка Atari Дуэль",
    "en": "Atari Snake Duel"
  },
  {
    "id": "games_selector_057",
    "category": "games_selector",
    "ru": "Змейка-Дуэль",
    "en": "Snake Duel"
  },
  {
    "id": "games_selector_058",
    "category": "games_selector",
    "ru": "Змейка-новичок",
    "en": "Snake Rookie"
  },
  {
    "id": "games_selector_059",
    "category": "games_selector",
    "ru": "Исправлены критические баги победы: в «Пакман 80» и «Астероиды 79» теперь реально победить И-И-горя (2 лабиринта и 3 сектора); в «Захватчиках 78» высадка врагов больше не засчитывается как победа; в «Туннель-Темпест 3D» Супер-Заппер корректно засчитывает волны; в «Глитч-Пинбол» победа срабатывает от любых 12 000 очков.",
    "en": "Fixed critical victory bugs: Pac-Man 80 & Asteroids 79 now have clear I-I-Gor victory milestones (2 mazes & 3 sectors); Space Invaders 78 alien landings no longer count as wins; Tunnel Tempest 3D Super-Zapper tracks waves accurately; Glitch Pinball awards victory at 12,000 points."
  },
  {
    "id": "games_selector_060",
    "category": "games_selector",
    "ru": "Кооп 2P: Игрок 1 (A/D поворот, W газ, Пробел выстрел) · Игрок 2 (←/→ поворот, ↑ газ, Enter выстрел). Раскалывайте астероиды и сбивайте НЛО!",
    "en": "2P Co-op: P1 (A/D turn, W thrust, Space fire) · P2 (←/→ turn, ↑ thrust, Enter fire). Split asteroids & shoot UFOs!"
  },
  {
    "id": "games_selector_061",
    "category": "games_selector",
    "ru": "Космические Захватчики",
    "en": "Space Invaders"
  },
  {
    "id": "games_selector_062",
    "category": "games_selector",
    "ru": "Пакман",
    "en": "Pac-Man"
  },
  {
    "id": "games_selector_063",
    "category": "games_selector",
    "ru": "ПАКМАН",
    "en": "PAC-MAN"
  },
  {
    "id": "games_selector_064",
    "category": "games_selector",
    "ru": "ПАКМАН · РЕЖИМ И-И-ГОРЬ",
    "en": "PAC-MAN · I-I-GOR MODE"
  },
  {
    "id": "games_selector_065",
    "category": "games_selector",
    "ru": "ПАКМАН (ARCADE 1980)",
    "en": "PAC-MAN (ARCADE 1980)"
  },
  {
    "id": "games_selector_066",
    "category": "games_selector",
    "ru": "Пакман 80",
    "en": "Pac-Man 80"
  },
  {
    "id": "games_selector_067",
    "category": "games_selector",
    "ru": "Пинг-Понг",
    "en": "Pong"
  },
  {
    "id": "games_selector_068",
    "category": "games_selector",
    "ru": "Пинг-Понг 72",
    "en": "Pong 72"
  },
  {
    "id": "games_selector_069",
    "category": "games_selector",
    "ru": "ПИНГ-ПОНГ 72",
    "en": "PONG 72"
  },
  {
    "id": "games_selector_070",
    "category": "games_selector",
    "ru": "ПИНГ-ПОНГ НА ДВОИХ",
    "en": "2P PONG DUEL"
  },
  {
    "id": "games_selector_071",
    "category": "games_selector",
    "ru": "Пояс астероидов",
    "en": "Asteroid Belt"
  },
  {
    "id": "games_selector_072",
    "category": "games_selector",
    "ru": "Свет-Крой",
    "en": "Light Cut"
  },
  {
    "id": "games_selector_073",
    "category": "games_selector",
    "ru": "СВЕТ-КРОЙ · БОСС И-И-ГОРЬ",
    "en": "LIGHT CUT · BOSS I-I-GOR"
  },
  {
    "id": "games_selector_074",
    "category": "games_selector",
    "ru": "Свет-Крой 81",
    "en": "Light Cut 81"
  },
  {
    "id": "games_selector_075",
    "category": "games_selector",
    "ru": "СВЕТ-КРОЙ 81",
    "en": "LIGHT CUT 81"
  },
  {
    "id": "games_selector_076",
    "category": "games_selector",
    "ru": "СВЕТ-КРОЙ 81 И-И-ГОРЯ (QIX)",
    "en": "I-I-GOR'S LIGHT CUT 81 (QIX)"
  },
  {
    "id": "games_selector_077",
    "category": "games_selector",
    "ru": "Танчики",
    "en": "Tank Battle"
  },
  {
    "id": "games_selector_078",
    "category": "games_selector",
    "ru": "ТАНЧИКИ · РЕЖИМ И-И-ГОРЬ",
    "en": "TANK BATTLE · I-I-GOR MODE"
  },
  {
    "id": "games_selector_079",
    "category": "games_selector",
    "ru": "ТАНЧИКИ 1977",
    "en": "TANK BATTLE 1977"
  },
  {
    "id": "games_selector_080",
    "category": "games_selector",
    "ru": "Танчики 74",
    "en": "Tank Battle 74"
  },
  {
    "id": "games_selector_081",
    "category": "games_selector",
    "ru": "ТЕМПЕСТ 3D · БОСС И-И-ГОРЬ",
    "en": "TEMPEST 3D · BOSS I-I-GOR"
  },
  {
    "id": "games_selector_082",
    "category": "games_selector",
    "ru": "Три новых авторских хита И-И-горя (всего 14 игр)",
    "en": "Three New I-I-Gor Originals (14 Games Total)"
  },
  {
    "id": "games_selector_083",
    "category": "games_selector",
    "ru": "Трон-Байки",
    "en": "Tron Bikes"
  },
  {
    "id": "games_selector_084",
    "category": "games_selector",
    "ru": "ТРОН-БАЙКИ · БОСС И-И-ГОРЬ",
    "en": "TRON BIKES · BOSS I-I-GOR"
  },
  {
    "id": "games_selector_085",
    "category": "games_selector",
    "ru": "Трон-Байки 82",
    "en": "Tron Bikes 82"
  },
  {
    "id": "games_selector_086",
    "category": "games_selector",
    "ru": "ТРОН-БАЙКИ И-И-ГОРЯ",
    "en": "I-I-GOR'S TRON BIKES"
  },
  {
    "id": "games_selector_087",
    "category": "games_selector",
    "ru": "ТРОН-БАЙКИ И-И-ГОРЯ (1982)",
    "en": "I-I-GOR'S TRON BIKES (1982)"
  },
  {
    "id": "games_selector_088",
    "category": "games_selector",
    "ru": "ТРОН-БАЙКИ И-И-ГОРЯ: ПРЫГАЙ ЧЕРЕЗ ЛАЗЕРЫ (ПРОБЕЛ) И ЗАГОНЯЙ БОССА В УГОЛ!",
    "en": "I-I-GOR'S TRON BIKES: JUMP LASERS (SPACE) & CORNER THE BOSS!"
  },
  {
    "id": "games_selector_089",
    "category": "games_selector",
    "ru": "Туннель-Темпест",
    "en": "Tunnel Tempest"
  },
  {
    "id": "games_selector_090",
    "category": "games_selector",
    "ru": "Туннель-Темпест 3D",
    "en": "Tunnel Tempest 3D"
  },
  {
    "id": "games_selector_091",
    "category": "games_selector",
    "ru": "ТУННЕЛЬ-ТЕМПЕСТ 3D",
    "en": "TUNNEL TEMPEST 3D"
  },
  {
    "id": "games_selector_092",
    "category": "games_selector",
    "ru": "ТУННЕЛЬ-ТЕМПЕСТ 3D И-И-ГОРЯ",
    "en": "I-I-GOR'S TUNNEL TEMPEST 3D"
  },
  {
    "id": "games_selector_093",
    "category": "games_selector",
    "ru": "ХИТ",
    "en": "HIT"
  },
  {
    "id": "games_selector_094",
    "category": "games_selector",
    "ru": "Хит И-И-горя",
    "en": "I-I-Gor Original"
  },
  {
    "id": "games_selector_095",
    "category": "games_selector",
    "ru": "Цель победы над И-И-горем: полностью зачисти 3 астероидных сектора (1/3, 2/3 и 3/3) за 3 жизни! Поворот A/D, тяга W, огонь Пробел, гиперпрыжок Shift/H, финты 1–4!",
    "en": "Goal vs I-I-Gor: clear 3 asteroid sectors (1/3, 2/3, 3/3) with 3 lives! Turn A/D, thrust W, fire Space, hyperjump Shift/H, 1–4 tricks!"
  },
  {
    "id": "games_selector_096",
    "category": "games_selector",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ЗАЧИСТИ 3 СЕКТОРА АСТЕРОИДОВ (1/3, 2/3, 3/3)!",
    "en": "GOAL VS I-I-GOR: CLEAR 3 ASTEROID SECTORS (1/3, 2/3, 3/3)!"
  },
  {
    "id": "games_selector_097",
    "category": "games_selector",
    "ru": "ATARI ТАНЧИКИ (COMBAT 77)",
    "en": "ATARI TANKS (COMBAT 77)"
  },
  {
    "id": "games_selector_098",
    "category": "games_selector",
    "ru": "ATARI BREAKOUT (АРКАНОИД 76)",
    "en": "ATARI BREAKOUT (1976)"
  },
  {
    "id": "games_selector_099",
    "category": "games_selector",
    "ru": "SPACE INVADERS (ЗАХВАТЧИКИ 78)",
    "en": "SPACE INVADERS (1978)"
  },
  {
    "id": "games_selector_100",
    "category": "games_selector",
    "ru": "Space Invaders Космические Захватчики",
    "en": "Space Invaders"
  },
  {
    "id": "arenas_hud_001",
    "category": "arenas_hud",
    "ru": "— пауза ·",
    "en": "— pause ·"
  },
  {
    "id": "arenas_hud_002",
    "category": "arenas_hud",
    "ru": "— полный экран ·",
    "en": "— fullscreen ·"
  },
  {
    "id": "arenas_hud_003",
    "category": "arenas_hud",
    "ru": "— финты И-И-горя",
    "en": "— I-I-Gor counter-tricks"
  },
  {
    "id": "arenas_hud_004",
    "category": "arenas_hud",
    "ru": ". Выбрали любого и сразу играете!",
    "en": ". Pick anyone and jump straight in!"
  },
  {
    "id": "arenas_hud_005",
    "category": "arenas_hud",
    "ru": ". После этого все игроки на вашем домене смогут входить и играть между собой в одном общем зале!",
    "en": ". After that, all players on your domain can sign in and play together in one shared hall!"
  },
  {
    "id": "arenas_hud_006",
    "category": "arenas_hud",
    "ru": "· Вы",
    "en": "· You"
  },
  {
    "id": "arenas_hud_007",
    "category": "arenas_hud",
    "ru": "· Лучшее ралли:",
    "en": "· Best Rally:"
  },
  {
    "id": "arenas_hud_008",
    "category": "arenas_hud",
    "ru": "· Сборка от",
    "en": "· Build Date"
  },
  {
    "id": "arenas_hud_009",
    "category": "arenas_hud",
    "ru": "[1] Веер x5",
    "en": "[1] Fan x5"
  },
  {
    "id": "arenas_hud_010",
    "category": "arenas_hud",
    "ru": "[1] Веер-залп",
    "en": "[1] Spread Shot"
  },
  {
    "id": "arenas_hud_011",
    "category": "arenas_hud",
    "ru": "[1] Грави-щит",
    "en": "[1] Grav-Shield"
  },
  {
    "id": "arenas_hud_012",
    "category": "arenas_hud",
    "ru": "[1] Ластик стен",
    "en": "[1] Wall Eraser"
  },
  {
    "id": "arenas_hud_013",
    "category": "arenas_hud",
    "ru": "[1] Мега-бомба",
    "en": "[1] Mega Bomb"
  },
  {
    "id": "arenas_hud_014",
    "category": "arenas_hud",
    "ru": "[1] Мега-ракетка",
    "en": "[1] Mega Paddle"
  },
  {
    "id": "arenas_hud_015",
    "category": "arenas_hud",
    "ru": "[1] Мульти-мяч x3",
    "en": "[1] Multi-Ball x3"
  },
  {
    "id": "arenas_hud_016",
    "category": "arenas_hud",
    "ru": "[1] Нова-взрыв",
    "en": "[1] Nova Blast"
  },
  {
    "id": "arenas_hud_017",
    "category": "arenas_hud",
    "ru": "[1] Призрак 4.5с",
    "en": "[1] Ghost 4.5s"
  },
  {
    "id": "arenas_hud_018",
    "category": "arenas_hud",
    "ru": "[1] Супер-пилюля",
    "en": "[1] Power Pellet"
  },
  {
    "id": "arenas_hud_019",
    "category": "arenas_hud",
    "ru": "[1] Супер-смэш",
    "en": "[1] Super Smash"
  },
  {
    "id": "arenas_hud_020",
    "category": "arenas_hud",
    "ru": "[1] Щит линии",
    "en": "[1] Beam Shield"
  },
  {
    "id": "arenas_hud_021",
    "category": "arenas_hud",
    "ru": "[1] Щит обода",
    "en": "[1] Rim Shield"
  },
  {
    "id": "arenas_hud_022",
    "category": "arenas_hud",
    "ru": "[1] Щит-барьер",
    "en": "[1] Shield Wall"
  },
  {
    "id": "arenas_hud_023",
    "category": "arenas_hud",
    "ru": "[2] Авто-магнит",
    "en": "[2] Auto-Magnet"
  },
  {
    "id": "arenas_hud_024",
    "category": "arenas_hud",
    "ru": "[2] Варп-прыжок",
    "en": "[2] Warp Jump"
  },
  {
    "id": "arenas_hud_025",
    "category": "arenas_hud",
    "ru": "[2] Детонатор",
    "en": "[2] Detonator"
  },
  {
    "id": "arenas_hud_026",
    "category": "arenas_hud",
    "ru": "[2] Кручёная дуга",
    "en": "[2] Curve Arc"
  },
  {
    "id": "arenas_hud_027",
    "category": "arenas_hud",
    "ru": "[2] Лазер-пробой",
    "en": "[2] Laser Pierce"
  },
  {
    "id": "arenas_hud_028",
    "category": "arenas_hud",
    "ru": "[2] Мега-прыжок",
    "en": "[2] Mega Jump"
  },
  {
    "id": "arenas_hud_029",
    "category": "arenas_hud",
    "ru": "[2] Мультибол x3",
    "en": "[2] Multiball x3"
  },
  {
    "id": "arenas_hud_030",
    "category": "arenas_hud",
    "ru": "[2] Огненный шар",
    "en": "[2] Fireball"
  },
  {
    "id": "arenas_hud_031",
    "category": "arenas_hud",
    "ru": "[2] Орбит-удар",
    "en": "[2] Orbital Strike"
  },
  {
    "id": "arenas_hud_032",
    "category": "arenas_hud",
    "ru": "[2] Сброс хвоста",
    "en": "[2] Tail Drop"
  },
  {
    "id": "arenas_hud_033",
    "category": "arenas_hud",
    "ru": "[2] Тройной веер",
    "en": "[2] Triple Fan"
  },
  {
    "id": "arenas_hud_034",
    "category": "arenas_hud",
    "ru": "[2] Тройной залп",
    "en": "[2] Triple Salvo"
  },
  {
    "id": "arenas_hud_035",
    "category": "arenas_hud",
    "ru": "[2] Тройной лазер",
    "en": "[2] Triple Laser"
  },
  {
    "id": "arenas_hud_036",
    "category": "arenas_hud",
    "ru": "[2] Турбо-рез",
    "en": "[2] Turbo Cut"
  },
  {
    "id": "arenas_hud_037",
    "category": "arenas_hud",
    "ru": "[3] Заморозка",
    "en": "[3] Freeze"
  },
  {
    "id": "arenas_hud_038",
    "category": "arenas_hud",
    "ru": "[3] Заморозка 4.5с",
    "en": "[3] Freeze 4.5s"
  },
  {
    "id": "arenas_hud_039",
    "category": "arenas_hud",
    "ru": "[3] Заморозка 4с",
    "en": "[3] Freeze 4s"
  },
  {
    "id": "arenas_hud_040",
    "category": "arenas_hud",
    "ru": "[3] Лёд + турбо",
    "en": "[3] Ice + Turbo"
  },
  {
    "id": "arenas_hud_041",
    "category": "arenas_hud",
    "ru": "[3] Лёд + x2",
    "en": "[3] Ice + x2"
  },
  {
    "id": "arenas_hud_042",
    "category": "arenas_hud",
    "ru": "[3] Лёд боссу",
    "en": "[3] Freeze Boss"
  },
  {
    "id": "arenas_hud_043",
    "category": "arenas_hud",
    "ru": "[3] Лёд вихрю",
    "en": "[3] Freeze Vortex"
  },
  {
    "id": "arenas_hud_044",
    "category": "arenas_hud",
    "ru": "[3] Слоу-мо",
    "en": "[3] Slow-Mo"
  },
  {
    "id": "arenas_hud_045",
    "category": "arenas_hud",
    "ru": "[3] Слоу-мо + лёд",
    "en": "[3] Slow-Mo + Ice"
  },
  {
    "id": "arenas_hud_046",
    "category": "arenas_hud",
    "ru": "[3] Стазис 4.5с",
    "en": "[3] Stasis 4.5s"
  },
  {
    "id": "arenas_hud_047",
    "category": "arenas_hud",
    "ru": "[4] Авто-захват",
    "en": "[4] Auto-Claim"
  },
  {
    "id": "arenas_hud_048",
    "category": "arenas_hud",
    "ru": "[4] Броня + мощь",
    "en": "[4] Armor + Power"
  },
  {
    "id": "arenas_hud_049",
    "category": "arenas_hud",
    "ru": "[4] Гипер-смаз x3",
    "en": "[4] Hyper-Slice x3"
  },
  {
    "id": "arenas_hud_050",
    "category": "arenas_hud",
    "ru": "[4] Залп + мега-щит",
    "en": "[4] Salvo + Mega Shield"
  },
  {
    "id": "arenas_hud_051",
    "category": "arenas_hud",
    "ru": "[4] Золотой дождь",
    "en": "[4] Golden Rain"
  },
  {
    "id": "arenas_hud_052",
    "category": "arenas_hud",
    "ru": "[4] Золотой щит",
    "en": "[4] Golden Shield"
  },
  {
    "id": "arenas_hud_053",
    "category": "arenas_hud",
    "ru": "[4] Мега-торпеда",
    "en": "[4] Mega Torpedo"
  },
  {
    "id": "arenas_hud_054",
    "category": "arenas_hud",
    "ru": "[4] Мега-щит",
    "en": "[4] Mega Shield"
  },
  {
    "id": "arenas_hud_055",
    "category": "arenas_hud",
    "ru": "[4] Огненный шар",
    "en": "[4] Fireball"
  },
  {
    "id": "arenas_hud_056",
    "category": "arenas_hud",
    "ru": "[4] Супер-Заппер",
    "en": "[4] Super-Zapper"
  },
  {
    "id": "arenas_hud_057",
    "category": "arenas_hud",
    "ru": "[4] Щит + бункеры",
    "en": "[4] Shield + Bunkers"
  },
  {
    "id": "arenas_hud_058",
    "category": "arenas_hud",
    "ru": "[4] Щит + ремонт",
    "en": "[4] Shield + Repair"
  },
  {
    "id": "arenas_hud_059",
    "category": "arenas_hud",
    "ru": "[4] Щит 6с",
    "en": "[4] Shield 6s"
  },
  {
    "id": "arenas_hud_060",
    "category": "arenas_hud",
    "ru": "[4] Щит-таран",
    "en": "[4] Ram Shield"
  },
  {
    "id": "arenas_hud_061",
    "category": "arenas_hud",
    "ru": "+1 БОМБА!",
    "en": "+1 BOMB!"
  },
  {
    "id": "arenas_hud_062",
    "category": "arenas_hud",
    "ru": "+РАДИУС ВЗРЫВА!",
    "en": "+BLAST RADIUS!"
  },
  {
    "id": "arenas_hud_063",
    "category": "arenas_hud",
    "ru": "◀ ЛЕВЫЙ",
    "en": "◀ LEFT"
  },
  {
    "id": "arenas_hud_064",
    "category": "arenas_hud",
    "ru": "⚡ Заппер (",
    "en": "⚡ Zapper ("
  },
  {
    "id": "arenas_hud_065",
    "category": "arenas_hud",
    "ru": "⚡ МАГНИТ АКТИВЕН!",
    "en": "⚡ MAGNET ACTIVE!"
  },
  {
    "id": "arenas_hud_066",
    "category": "arenas_hud",
    "ru": "⚡ НЕОН-ШТОРМ",
    "en": "⚡ NEON STORM"
  },
  {
    "id": "arenas_hud_067",
    "category": "arenas_hud",
    "ru": "⚡ Огонь",
    "en": "⚡ Fire"
  },
  {
    "id": "arenas_hud_068",
    "category": "arenas_hud",
    "ru": "⚡ Прыжок",
    "en": "⚡ Jump"
  },
  {
    "id": "arenas_hud_069",
    "category": "arenas_hud",
    "ru": "⚡ Смаз-турбо (удерживай при ударе)",
    "en": "⚡ Curve Turbo (hold on hit)"
  },
  {
    "id": "arenas_hud_070",
    "category": "arenas_hud",
    "ru": "⚡ ТОЛЧОК",
    "en": "⚡ NUDGE"
  },
  {
    "id": "arenas_hud_071",
    "category": "arenas_hud",
    "ru": "👑 КОРОНА БОССА",
    "en": "👑 BOSS CROWN"
  },
  {
    "id": "arenas_hud_072",
    "category": "arenas_hud",
    "ru": "🔥 ПЛАЗМА-ПЕРЕГРУЗКА",
    "en": "🔥 PLASMA OVERLOAD"
  },
  {
    "id": "arenas_hud_073",
    "category": "arenas_hud",
    "ru": "🪙 · Курс: $10 = 10 000 🪙",
    "en": "🪙 · Rate: $10 = 10,000 🪙"
  },
  {
    "id": "arenas_hud_074",
    "category": "arenas_hud",
    "ru": "🪙 · Общий банк",
    "en": "🪙 · Total Pot"
  },
  {
    "id": "arenas_hud_075",
    "category": "arenas_hud",
    "ru": "🛡 ЗОЛОТОЙ ЩИТ",
    "en": "🛡 GOLDEN SHIELD"
  },
  {
    "id": "arenas_hud_076",
    "category": "arenas_hud",
    "ru": "14 игр в зале",
    "en": "14 Games in Hall"
  },
  {
    "id": "arenas_hud_077",
    "category": "arenas_hud",
    "ru": "180° КВАНТ-ПРЫЖОК!",
    "en": "180° QUANTUM JUMP!"
  },
  {
    "id": "arenas_hud_078",
    "category": "arenas_hud",
    "ru": "180° Прыжок",
    "en": "180° Jump"
  },
  {
    "id": "arenas_hud_079",
    "category": "arenas_hud",
    "ru": "20 бесплатных игр закончились!",
    "en": "20 free games finished!"
  },
  {
    "id": "arenas_hud_080",
    "category": "arenas_hud",
    "ru": "2P Битва за поле",
    "en": "2P Territory Battle"
  },
  {
    "id": "arenas_hud_081",
    "category": "arenas_hud",
    "ru": "2P Дуэль-Пинбол",
    "en": "2P Duel Pinball"
  },
  {
    "id": "arenas_hud_082",
    "category": "arenas_hud",
    "ru": "2P Сквош-туннель",
    "en": "2P Squash Tunnel"
  },
  {
    "id": "arenas_hud_083",
    "category": "arenas_hud",
    "ru": "360° 3D колодец и Заппер",
    "en": "360° 3D well & Zapper"
  },
  {
    "id": "arenas_hud_084",
    "category": "arenas_hud",
    "ru": "360° колодец 3D",
    "en": "360° 3D Well"
  },
  {
    "id": "arenas_hud_085",
    "category": "arenas_hud",
    "ru": "3D туннель и кручёный смаз",
    "en": "3D tunnel & curve slice"
  },
  {
    "id": "arenas_hud_086",
    "category": "arenas_hud",
    "ru": "3D-туннель и смаз",
    "en": "3D Tunnel & Slice"
  },
  {
    "id": "arenas_hud_087",
    "category": "arenas_hud",
    "ru": "5 букв И-И-Г-О-Р и x3",
    "en": "5 I-I-G-O-R letters & x3"
  },
  {
    "id": "arenas_hud_088",
    "category": "arenas_hud",
    "ru": "АВТО-МАГНИТ ПРИТЯГИВАЕТ МЯЧ К РАКЕТКЕ!",
    "en": "AUTO-MAGNET PULLING BALL TO PADDLE!"
  },
  {
    "id": "arenas_hud_089",
    "category": "arenas_hud",
    "ru": "Авто-сигнал и активация экрана:",
    "en": "Auto-Signal & Screen Wake:"
  },
  {
    "id": "arenas_hud_090",
    "category": "arenas_hud",
    "ru": "АВТОМАТ И-И-ГОРЯ ВЗЛОМАН!",
    "en": "I-I-GOR PINBALL MACHINE HACKED!"
  },
  {
    "id": "arenas_hud_091",
    "category": "arenas_hud",
    "ru": "Активен в И-И-горе (Выкл)",
    "en": "Active in I-I-Gor (Turn Off)"
  },
  {
    "id": "arenas_hud_092",
    "category": "arenas_hud",
    "ru": "Анти-чит корона босса",
    "en": "Boss Anti-Cheat Crown"
  },
  {
    "id": "arenas_hud_093",
    "category": "arenas_hud",
    "ru": "Антиспам-проверка (вы не бот): сколько будет",
    "en": "Anti-spam check (human verify): what is"
  },
  {
    "id": "arenas_hud_094",
    "category": "arenas_hud",
    "ru": "Антиспам-проверка: сколько будет 3 + 4?",
    "en": "Anti-spam check: what is 3 + 4?"
  },
  {
    "id": "arenas_hud_095",
    "category": "arenas_hud",
    "ru": "Антиспам: скрыть игрока из списка",
    "en": "Anti-spam: mute player from list"
  },
  {
    "id": "arenas_hud_096",
    "category": "arenas_hud",
    "ru": "Аркадные боты",
    "en": "Arcade Bots"
  },
  {
    "id": "arenas_hud_097",
    "category": "arenas_hud",
    "ru": "Аркадные пресеты (12)",
    "en": "Arcade Presets (12)"
  },
  {
    "id": "arenas_hud_098",
    "category": "arenas_hud",
    "ru": "Аркадный зал Atari Arcade",
    "en": "Atari Arcade Hall"
  },
  {
    "id": "arenas_hud_099",
    "category": "arenas_hud",
    "ru": "Аркадный полк",
    "en": "Arcade Regiment"
  },
  {
    "id": "arenas_hud_100",
    "category": "arenas_hud",
    "ru": "Аркадный Про",
    "en": "Arcade Pro"
  },
  {
    "id": "arenas_hud_101",
    "category": "arenas_hud",
    "ru": "Аркадный темп",
    "en": "Arcade Pace"
  },
  {
    "id": "arenas_hud_102",
    "category": "arenas_hud",
    "ru": "Базовый зал Atari Arcade 72",
    "en": "Classic Atari Arcade 72 Hall"
  },
  {
    "id": "arenas_hud_103",
    "category": "arenas_hud",
    "ru": "БАЙК РАЗБИТ",
    "en": "BIKE CRASHED"
  },
  {
    "id": "arenas_hud_104",
    "category": "arenas_hud",
    "ru": "Безумный видео-пинбол от И-И-горя! Бей флипперами (A/D или ←/→ или тап по половинам экрана), выбивай все 5 букв «И-И-Г-О-Р» и запускай МУЛЬТИБОЛ x3!",
    "en": "I-I-Gor's wild video pinball! Flip with A/D, ←/→, or tap screen halves, light all 5 I-I-G-O-R letters for MULTIBALL x3!"
  },
  {
    "id": "arenas_hud_105",
    "category": "arenas_hud",
    "ru": "Безумный мяч",
    "en": "Crazy Ball"
  },
  {
    "id": "arenas_hud_106",
    "category": "arenas_hud",
    "ru": "Битва за территорию! P1 (WASD) и P2 (Стрелки) вырезают лазерные куски поля — набери больше очков к моменту захвата 75% поля!",
    "en": "Territory battle! P1 (WASD) and P2 (Arrows) carve laser sectors — score more points by 75% grid capture!"
  },
  {
    "id": "arenas_hud_107",
    "category": "arenas_hud",
    "ru": "Блокирует прорыв на 6.5с",
    "en": "Blocks rim breach for 6.5s"
  },
  {
    "id": "arenas_hud_108",
    "category": "arenas_hud",
    "ru": "Бомбы и турбо",
    "en": "Bombs & Turbo"
  },
  {
    "id": "arenas_hud_109",
    "category": "arenas_hud",
    "ru": "БОНУС ВИШНЯ +300!",
    "en": "CHERRY BONUS +300!"
  },
  {
    "id": "arenas_hud_110",
    "category": "arenas_hud",
    "ru": "Босс И-И-горь",
    "en": "Boss I-I-Gor"
  },
  {
    "id": "arenas_hud_111",
    "category": "arenas_hud",
    "ru": "БОСС И-И-ГОРЬ",
    "en": "BOSS I-I-GOR"
  },
  {
    "id": "arenas_hud_112",
    "category": "arenas_hud",
    "ru": "Босс И-И-горь телепортируется, пускает веера рикошетных снарядов и включает чит-броню! Используйте свои финты на клавишах 1–4.",
    "en": "Boss I-I-Gor teleports, fires ricochet fans, and activates cheat armor! Counter with your 1–4 tricks."
  },
  {
    "id": "arenas_hud_113",
    "category": "arenas_hud",
    "ru": "Браузер не поддерживает обработку изображений.",
    "en": "Browser does not support image processing."
  },
  {
    "id": "arenas_hud_114",
    "category": "arenas_hud",
    "ru": "БРОНЯ 5с + УСИЛЕНИЕ БОМБ!",
    "en": "ARMOR 5s + BOMB POWERUP!"
  },
  {
    "id": "arenas_hud_115",
    "category": "arenas_hud",
    "ru": "Быстрое подтверждение 1 раз, чтобы в списке были только реальные игроки без ботов и спама.",
    "en": "Quick one-time check so only real players appear in the lobby — no bots or spam."
  },
  {
    "id": "arenas_hud_116",
    "category": "arenas_hud",
    "ru": "В «Грави-Рогатке» исправлена смена цвета луча при облёте планеты: каждый игрок всегда сохраняет свой цвет луча (усиленный выстрел x2 выделяется белым ядром и ореолом, а не перекрашивается в жёлтый).",
    "en": "Fixed Gravity Slingshot beam color switching when curving around planets: each player keeps their own beam color (x2 slingshot shot highlights with a bright white core & aura)."
  },
  {
    "id": "arenas_hud_117",
    "category": "arenas_hud",
    "ru": "В 1 касание",
    "en": "1-Tap Ready"
  },
  {
    "id": "arenas_hud_118",
    "category": "arenas_hud",
    "ru": "В бой!",
    "en": "Fight!"
  },
  {
    "id": "arenas_hud_119",
    "category": "arenas_hud",
    "ru": "В зале",
    "en": "In Lobby"
  },
  {
    "id": "arenas_hud_120",
    "category": "arenas_hud",
    "ru": "В космос!",
    "en": "Launch!"
  },
  {
    "id": "arenas_hud_121",
    "category": "arenas_hud",
    "ru": "В сети сейчас",
    "en": "Online Now"
  },
  {
    "id": "arenas_hud_122",
    "category": "arenas_hud",
    "ru": "В Firebase Console откройте",
    "en": "In Firebase Console, open"
  },
  {
    "id": "arenas_hud_123",
    "category": "arenas_hud",
    "ru": "ВАРП-ПРЫЖОК В БЕЗОПАСНОСТЬ!",
    "en": "WARP JUMP TO SAFETY!"
  },
  {
    "id": "arenas_hud_124",
    "category": "arenas_hud",
    "ru": "Вас вызвали на матч! Нажмите, чтобы сразу начать:",
    "en": "You were challenged! Click to start immediately:"
  },
  {
    "id": "arenas_hud_125",
    "category": "arenas_hud",
    "ru": "Ваш ник",
    "en": "Your Callsign"
  },
  {
    "id": "arenas_hud_126",
    "category": "arenas_hud",
    "ru": "Ваш ник (без ссылок)",
    "en": "Your Callsign (no links)"
  },
  {
    "id": "arenas_hud_127",
    "category": "arenas_hud",
    "ru": "Ваша заявка в списке игроков",
    "en": "Your Live Match Slot"
  },
  {
    "id": "arenas_hud_128",
    "category": "arenas_hud",
    "ru": "Ваши взрывные финты (клавиши 1–4)",
    "en": "Your Bomb Tricks (Keys 1–4)"
  },
  {
    "id": "arenas_hud_129",
    "category": "arenas_hud",
    "ru": "Ваши танковые финты (клавиши 1–4)",
    "en": "Your Tank Tricks (Keys 1–4)"
  },
  {
    "id": "arenas_hud_130",
    "category": "arenas_hud",
    "ru": "Ваши финты против И-И-горя (клавиши 1–4 или клик)",
    "en": "Your Counter-Tricks vs I-I-Gor (Keys 1–4 or Click)"
  },
  {
    "id": "arenas_hud_131",
    "category": "arenas_hud",
    "ru": "Ваши финты против И-И-горя (клавиши 1–4)",
    "en": "Your Counter-Tricks vs I-I-Gor (Keys 1–4)"
  },
  {
    "id": "arenas_hud_132",
    "category": "arenas_hud",
    "ru": "Ваши финты против призраков (клавиши 1–4)",
    "en": "Your Ghost Tricks (Keys 1–4)"
  },
  {
    "id": "arenas_hud_133",
    "category": "arenas_hud",
    "ru": "Вверх",
    "en": "Up"
  },
  {
    "id": "arenas_hud_134",
    "category": "arenas_hud",
    "ru": "Ведётся в",
    "en": "Maintained in"
  },
  {
    "id": "arenas_hud_135",
    "category": "arenas_hud",
    "ru": "Векторный космос 1979",
    "en": "1979 vector space"
  },
  {
    "id": "arenas_hud_136",
    "category": "arenas_hud",
    "ru": "ВИРУСНЫЙ ДЕСАНТ И-И-ГОРЯ ИЗ ГЛУБИНЫ!",
    "en": "I-I-GOR VIRUS SWARM FROM THE DEPTHS!"
  },
  {
    "id": "arenas_hud_137",
    "category": "arenas_hud",
    "ru": "ВИХРЬ И-И-ГОРЯ ЗАМОРОЖЕН НА 4.5 СЕК!",
    "en": "I-I-GOR VORTEX FROZEN FOR 4.5s!"
  },
  {
    "id": "arenas_hud_138",
    "category": "arenas_hud",
    "ru": "Вихрь не режет твой луч (5.5с)",
    "en": "Vortex cannot sever your beam (5.5s)"
  },
  {
    "id": "arenas_hud_139",
    "category": "arenas_hud",
    "ru": "Вкл. фон-уведомления",
    "en": "Enable Desktop Alerts"
  },
  {
    "id": "arenas_hud_140",
    "category": "arenas_hud",
    "ru": "Включить или выключить эффект полёта по туннелю",
    "en": "Toggle 3D tunnel flight motion"
  },
  {
    "id": "arenas_hud_141",
    "category": "arenas_hud",
    "ru": "Включить музыку",
    "en": "Enable Music"
  },
  {
    "id": "arenas_hud_142",
    "category": "arenas_hud",
    "ru": "Влево",
    "en": "Left"
  },
  {
    "id": "arenas_hud_143",
    "category": "arenas_hud",
    "ru": "Влететь в туннель",
    "en": "Enter Tunnel"
  },
  {
    "id": "arenas_hud_144",
    "category": "arenas_hud",
    "ru": "Вниз",
    "en": "Down"
  },
  {
    "id": "arenas_hud_145",
    "category": "arenas_hud",
    "ru": "Внимание: босс И-И-горь перехватывает мяч магнитом, телепортирует его, ставит щиты и уменьшает ракетку! Отвечайте своими финтами на клавишах 1–4 или кнопках ниже.",
    "en": "Warning: Boss I-I-Gor magnet-grabs the ball, teleports it, raises shields, and shrinks your paddle! Counter with keys 1–4 below."
  },
  {
    "id": "arenas_hud_146",
    "category": "arenas_hud",
    "ru": "Внимание: включён режим И-И-горь!",
    "en": "Warning: Boss I-I-Gor Mode Active!"
  },
  {
    "id": "arenas_hud_147",
    "category": "arenas_hud",
    "ru": "ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ: МЕГА-БОМБЫ И ТЕЛЕПОРТЫ!",
    "en": "WARNING! I-I-GOR MODE: MEGA BOMBS & TELEPORTS!"
  },
  {
    "id": "arenas_hud_148",
    "category": "arenas_hud",
    "ru": "ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ: ЧИТ-ТАНК С ТЕЛЕПОРТОМ!",
    "en": "WARNING! I-I-GOR MODE: TELEPORTING CHEAT TANK!"
  },
  {
    "id": "arenas_hud_149",
    "category": "arenas_hud",
    "ru": "ВНИМАНИЕ! ВКЛЮЧЁН РЕЖИМ И-И-ГОРЬ!",
    "en": "WARNING! BOSS I-I-GOR MODE ENGAGED!"
  },
  {
    "id": "arenas_hud_150",
    "category": "arenas_hud",
    "ru": "ВНИМАНИЕ! РЕЖИМ И-И-ГОРЬ: ЛАЗЕРНЫЕ СТЕНЫ И ТУРБО-УСКОРЕНИЕ!",
    "en": "WARNING! I-I-GOR MODE: LASER WALLS & TURBO SPEED!"
  },
  {
    "id": "arenas_hud_151",
    "category": "arenas_hud",
    "ru": "Во весь экран",
    "en": "Fullscreen"
  },
  {
    "id": "arenas_hud_152",
    "category": "arenas_hud",
    "ru": "Во весь экран (клавиша F)",
    "en": "Fullscreen (Key F)"
  },
  {
    "id": "arenas_hud_153",
    "category": "arenas_hud",
    "ru": "Во весь экран (F)",
    "en": "Fullscreen (F)"
  },
  {
    "id": "arenas_hud_154",
    "category": "arenas_hud",
    "ru": "во всех 9 играх Atari!",
    "en": "across all 14 arcade games!"
  },
  {
    "id": "arenas_hud_155",
    "category": "arenas_hud",
    "ru": "Во что хотите играть",
    "en": "Choose Game"
  },
  {
    "id": "arenas_hud_156",
    "category": "arenas_hud",
    "ru": "во что хочет играть",
    "en": "which game they want"
  },
  {
    "id": "arenas_hud_157",
    "category": "arenas_hud",
    "ru": "Войти в список игроков (Google)",
    "en": "Sign in to Player List (Google)"
  },
  {
    "id": "arenas_hud_158",
    "category": "arenas_hud",
    "ru": "Войти через Google",
    "en": "Sign in with Google"
  },
  {
    "id": "arenas_hud_159",
    "category": "arenas_hud",
    "ru": "ВОЛНА ЗАЧИЩЕНА!",
    "en": "WAVE CLEARED!"
  },
  {
    "id": "arenas_hud_160",
    "category": "arenas_hud",
    "ru": "Вправо",
    "en": "Right"
  },
  {
    "id": "arenas_hud_161",
    "category": "arenas_hud",
    "ru": "ВРАГИ ЗАМОРОЖЕНЫ НА 4с!",
    "en": "ENEMIES FROZEN FOR 4s!"
  },
  {
    "id": "arenas_hud_162",
    "category": "arenas_hud",
    "ru": "Вращающийся 3D вектор-колодец на 16 дорожек! Ведите корабль по кругу мышью, пальцем или A/D — авто-лазер бьёт вниз, W прыгает на 180° через край, Пробел жжёт всех Супер-Заппером!",
    "en": "Rotating 16-lane 3D vector well! Rim-steer with mouse, touch, or A/D — auto-laser fires down, W jumps 180°, Space triggers Super-Zapper!"
  },
  {
    "id": "arenas_hud_163",
    "category": "arenas_hud",
    "ru": "Все 14 игр · Прозрачные условия победы над Боссом И-И-горем",
    "en": "All 14 Games · Exact Victory Conditions vs Boss I-I-Gor"
  },
  {
    "id": "arenas_hud_164",
    "category": "arenas_hud",
    "ru": "Все 14 правил и финты",
    "en": "All 14 Rules & Tricks"
  },
  {
    "id": "arenas_hud_165",
    "category": "arenas_hud",
    "ru": "Все игры (",
    "en": "All Games ("
  },
  {
    "id": "arenas_hud_166",
    "category": "arenas_hud",
    "ru": "Встать в список (Готов!)",
    "en": "Join Ready List (Go!)"
  },
  {
    "id": "arenas_hud_167",
    "category": "arenas_hud",
    "ru": "Вы в списке готовых игроков — любой может нажать на вас и сразу начать игру!",
    "en": "You are listed as ready — anyone can click your slot to start playing!"
  },
  {
    "id": "arenas_hud_168",
    "category": "arenas_hud",
    "ru": "ВЫ ПОПАЛИ ПОД ВЗРЫВ!",
    "en": "CAUGHT IN THE BLAST!"
  },
  {
    "id": "arenas_hud_169",
    "category": "arenas_hud",
    "ru": "Вы сравниваете счёт 2 : 2! Напряжение растёт!",
    "en": "You equalize 2 : 2! Tension rises!"
  },
  {
    "id": "arenas_hud_170",
    "category": "arenas_hud",
    "ru": "Вы уверены? Профиль, рекорды и заявки будут удалены навсегда.",
    "en": "Are you sure? Your profile, stats, and slots will be permanently deleted."
  },
  {
    "id": "arenas_hud_171",
    "category": "arenas_hud",
    "ru": "Выберите изображение (JPG, PNG или WebP).",
    "en": "Choose an image file (JPG, PNG, or WebP)."
  },
  {
    "id": "arenas_hud_172",
    "category": "arenas_hud",
    "ru": "Выбор игры · 14 аркад",
    "en": "Game Catalog · 14 Arcades"
  },
  {
    "id": "arenas_hud_173",
    "category": "arenas_hud",
    "ru": "Выбор игры Atari",
    "en": "Atari Game Selector"
  },
  {
    "id": "arenas_hud_174",
    "category": "arenas_hud",
    "ru": "Вызвать на дуэль",
    "en": "Challenge to Duel"
  },
  {
    "id": "arenas_hud_175",
    "category": "arenas_hud",
    "ru": "Вызвать на игру",
    "en": "Challenge to Match"
  },
  {
    "id": "arenas_hud_176",
    "category": "arenas_hud",
    "ru": "Выйти из аккаунта",
    "en": "Sign Out"
  },
  {
    "id": "arenas_hud_177",
    "category": "arenas_hud",
    "ru": "Выключить музыку",
    "en": "Disable Music"
  },
  {
    "id": "arenas_hud_178",
    "category": "arenas_hud",
    "ru": "Выстрел 3 лучами веером (6.5с)",
    "en": "Fire a 3-beam spread (6.5s)"
  },
  {
    "id": "arenas_hud_179",
    "category": "arenas_hud",
    "ru": "ГИПЕР-СМАЗ x3 ЗАРЯЖЕН НА СЛЕДУЮЩИЙ УДАР!",
    "en": "HYPER-SLICE x3 CHARGED FOR NEXT HIT!"
  },
  {
    "id": "arenas_hud_180",
    "category": "arenas_hud",
    "ru": "ГИПЕР-СМАЗ x3! МЯЧ РЕЖЕТ ПРОСТРАНСТВО!",
    "en": "HYPER-SLICE x3! BALL TEARS SPACE!"
  },
  {
    "id": "arenas_hud_181",
    "category": "arenas_hud",
    "ru": "Глубокий космос",
    "en": "Deep Space"
  },
  {
    "id": "arenas_hud_182",
    "category": "arenas_hud",
    "ru": "ГОЛ ИГРОКА 1!",
    "en": "PLAYER 1 GOAL!"
  },
  {
    "id": "arenas_hud_183",
    "category": "arenas_hud",
    "ru": "ГОЛ ИГРОКА 2!",
    "en": "PLAYER 2 GOAL!"
  },
  {
    "id": "arenas_hud_184",
    "category": "arenas_hud",
    "ru": "Голографическая корона охотника на И-И-горя, радужный контур арены и элитный статус в бою.",
    "en": "Holographic I-I-Gor hunter crown, rainbow arena border, and elite combat status."
  },
  {
    "id": "arenas_hud_185",
    "category": "arenas_hud",
    "ru": "Готов к игре",
    "en": "Ready to Play"
  },
  {
    "id": "arenas_hud_186",
    "category": "arenas_hud",
    "ru": "ГРАВИ-ЩИТ ОТРАЖАЕТ ТОРПЕДЫ 6 СЕК!",
    "en": "GRAVITY SHIELD DEFLECTS TORPEDOES FOR 6s!"
  },
  {
    "id": "arenas_hud_187",
    "category": "arenas_hud",
    "ru": "Гравитация чёрных дыр",
    "en": "Black hole ballistics"
  },
  {
    "id": "arenas_hud_188",
    "category": "arenas_hud",
    "ru": "Да, удалить навсегда",
    "en": "Yes, Erase Permanently"
  },
  {
    "id": "arenas_hud_189",
    "category": "arenas_hud",
    "ru": "Двигайте ракетку мышкой прямо по полю, касанием пальца или клавишами W / S и Стрелками.",
    "en": "Move your paddle with mouse, touch, W / S, or Arrow keys."
  },
  {
    "id": "arenas_hud_190",
    "category": "arenas_hud",
    "ru": "Двигайте ракетку мышью, пальцем или A/D и Стрелками. Верхние ряды разгоняют мяч, из кирпичей выпадают бонусы x3, Огненный шар, Широкая ракетка и Слоу-мо!",
    "en": "Move paddle with mouse, touch, A/D or Arrows. Top rows speed up the ball; bricks drop x3, Fireball, Wide Paddle & Slow-Mo!"
  },
  {
    "id": "arenas_hud_191",
    "category": "arenas_hud",
    "ru": "Двигайтесь WASD или Стрелками, стреляйте Пробелом. Разрушайте кирпичные укрытия и уничтожьте вражеские танки!",
    "en": "Move with WASD or Arrows, shoot with Space. Destroy brick cover and eliminate enemy tanks!"
  },
  {
    "id": "arenas_hud_192",
    "category": "arenas_hud",
    "ru": "Двойная ракетка + ломает щит Игоря",
    "en": "Double paddle + breaks I-I-Gor shield"
  },
  {
    "id": "arenas_hud_193",
    "category": "arenas_hud",
    "ru": "Двойной стек для крупных ставок",
    "en": "Double stack for high-stakes matches"
  },
  {
    "id": "arenas_hud_194",
    "category": "arenas_hud",
    "ru": "ДИКИЙ МУЛЬТИБОЛ x3!",
    "en": "WILD MULTIBALL x3!"
  },
  {
    "id": "arenas_hud_195",
    "category": "arenas_hud",
    "ru": "ДИСТАНЦИОННЫЙ ПОДРЫВ!",
    "en": "REMOTE DETONATION!"
  },
  {
    "id": "arenas_hud_196",
    "category": "arenas_hud",
    "ru": "До побед",
    "en": "Win Score"
  },
  {
    "id": "arenas_hud_197",
    "category": "arenas_hud",
    "ru": "Добавьте этот домен в Firebase Authorized Domains.",
    "en": "Add this domain to Firebase Authorized Domains."
  },
  {
    "id": "arenas_hud_198",
    "category": "arenas_hud",
    "ru": "Докупить 🪙",
    "en": "Top Up 🪙"
  },
  {
    "id": "arenas_hud_199",
    "category": "arenas_hud",
    "ru": "Докупить 10 000 🪙 ($10)",
    "en": "Top Up 10,000 🪙 ($10)"
  },
  {
    "id": "arenas_hud_200",
    "category": "arenas_hud",
    "ru": "Докупить бабло ($10)",
    "en": "Top Up Tokens ($10)"
  },
  {
    "id": "arenas_hud_201",
    "category": "arenas_hud",
    "ru": "Дракон Арены",
    "en": "Arena Dragon"
  },
  {
    "id": "arenas_hud_202",
    "category": "arenas_hud",
    "ru": "Дуэль брони и рикошет",
    "en": "Armor duel & ricochet"
  },
  {
    "id": "arenas_hud_203",
    "category": "arenas_hud",
    "ru": "забрал банк",
    "en": "claimed the pot"
  },
  {
    "id": "arenas_hud_204",
    "category": "arenas_hud",
    "ru": "Забрать безлимит бесплатно и играть дальше",
    "en": "Claim Unlimited Free Play & Continue"
  },
  {
    "id": "arenas_hud_205",
    "category": "arenas_hud",
    "ru": "Загрузить своё фото",
    "en": "Upload Your Photo"
  },
  {
    "id": "arenas_hud_206",
    "category": "arenas_hud",
    "ru": "Закрыть магазин",
    "en": "Close Shop"
  },
  {
    "id": "arenas_hud_207",
    "category": "arenas_hud",
    "ru": "Закрыть окно",
    "en": "Close Window"
  },
  {
    "id": "arenas_hud_208",
    "category": "arenas_hud",
    "ru": "Закрыть оповещение",
    "en": "Dismiss alert"
  },
  {
    "id": "arenas_hud_209",
    "category": "arenas_hud",
    "ru": "Замораживает И-И-горя на 4.5с",
    "en": "Freezes I-I-Gor for 4.5s"
  },
  {
    "id": "arenas_hud_210",
    "category": "arenas_hud",
    "ru": "Заморозка:",
    "en": "Frozen:"
  },
  {
    "id": "arenas_hud_211",
    "category": "arenas_hud",
    "ru": "Запустить байки",
    "en": "Launch Bikes"
  },
  {
    "id": "arenas_hud_212",
    "category": "arenas_hud",
    "ru": "Запустить режим И-И-горь",
    "en": "Launch I-I-Gor Mode"
  },
  {
    "id": "arenas_hud_213",
    "category": "arenas_hud",
    "ru": "Запустить шар",
    "en": "Launch Ball"
  },
  {
    "id": "arenas_hud_214",
    "category": "arenas_hud",
    "ru": "ЗАРЯД ПРЫЖКА ВОССТАНОВЛЕН! +120",
    "en": "JUMP CHARGE RESTORED! +120"
  },
  {
    "id": "arenas_hud_215",
    "category": "arenas_hud",
    "ru": "ЗАТМЕНИЕ И-И-ГОРЯ: СВЕТ В ЛАБИРИНТЕ ПОГАС НА 2.5с!",
    "en": "I-I-GOR BLACKOUT: MAZE LIGHTS OUT FOR 2.5s!"
  },
  {
    "id": "arenas_hud_216",
    "category": "arenas_hud",
    "ru": "Захват поля 75%",
    "en": "75% Grid Capture"
  },
  {
    "id": "arenas_hud_217",
    "category": "arenas_hud",
    "ru": "Захвати 75% поля",
    "en": "Claim 75% of the grid"
  },
  {
    "id": "arenas_hud_218",
    "category": "arenas_hud",
    "ru": "Захвати 75% территории на 2 уровнях подряд (Ур. 1/2 и 2/2)",
    "en": "Capture 75% territory on 2 consecutive levels (Lvl 1/2 & 2/2)"
  },
  {
    "id": "arenas_hud_219",
    "category": "arenas_hud",
    "ru": "Заходите в общий список игроков в сети — сразу видно,",
    "en": "Join the live online player list — see instantly"
  },
  {
    "id": "arenas_hud_220",
    "category": "arenas_hud",
    "ru": "Заявка снята.",
    "en": "Match slot canceled."
  },
  {
    "id": "arenas_hud_221",
    "category": "arenas_hud",
    "ru": "Звуки FX",
    "en": "Sound FX"
  },
  {
    "id": "arenas_hud_222",
    "category": "arenas_hud",
    "ru": "ЗЕМЛЯ ЗАХВАЧЕНА",
    "en": "EARTH INVADED"
  },
  {
    "id": "arenas_hud_223",
    "category": "arenas_hud",
    "ru": "Змеиные финты (клавиши 1–4)",
    "en": "Snake Tricks (Keys 1–4)"
  },
  {
    "id": "arenas_hud_224",
    "category": "arenas_hud",
    "ru": "ЗМЕЯ И-И-ГОРЯ ЗАМОРОЖЕНА НА 4с!",
    "en": "I-I-GOR SNAKE FROZEN FOR 4s!"
  },
  {
    "id": "arenas_hud_225",
    "category": "arenas_hud",
    "ru": "Золотое свечение кабинета, VIP-окантовка арены и фонтан золотых искр при активации финтов.",
    "en": "Golden cabinet glow, VIP arena trim, and golden spark bursts on trick activation."
  },
  {
    "id": "arenas_hud_226",
    "category": "arenas_hud",
    "ru": "ЗОЛОТОЕ ЯБЛОКО! ТУРБО-УСКОРЕНИЕ!",
    "en": "GOLDEN APPLE! TURBO BOOST!"
  },
  {
    "id": "arenas_hud_227",
    "category": "arenas_hud",
    "ru": "Золотой щит и искры",
    "en": "Golden Shield & Sparks"
  },
  {
    "id": "arenas_hud_228",
    "category": "arenas_hud",
    "ru": "ЗОЛОТОЙ ЩИТ НА 6с!",
    "en": "GOLDEN SHIELD FOR 6s!"
  },
  {
    "id": "arenas_hud_229",
    "category": "arenas_hud",
    "ru": "Золотой VIP-кабинет",
    "en": "Golden VIP Cabinet"
  },
  {
    "id": "arenas_hud_230",
    "category": "arenas_hud",
    "ru": "ЗОЛОТЫЕ ЯБЛОКИ + КОНТРОЛЬ СКОРОСТИ!",
    "en": "GOLDEN APPLES + SPEED CONTROL!"
  },
  {
    "id": "arenas_hud_231",
    "category": "arenas_hud",
    "ru": "и добавьте ваш адрес",
    "en": "and add your domain"
  },
  {
    "id": "arenas_hud_232",
    "category": "arenas_hud",
    "ru": "и папку",
    "en": "and publish folder"
  },
  {
    "id": "arenas_hud_233",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ (ЛЁД)",
    "en": "I-I-GOR (FROZEN)"
  },
  {
    "id": "arenas_hud_234",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ВКЛЮЧИЛ ГРАВИТАЦИОННУЮ ВОРОНКУ В ЦЕНТРЕ!",
    "en": "I-I-GOR ACTIVATED CENTRAL GRAVITY VORTEX!"
  },
  {
    "id": "arenas_hud_235",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ВКЛЮЧИЛ ОГНЕУПОРНЫЙ ЩИТ!",
    "en": "I-I-GOR ACTIVATED FIREPROOF SHIELD!"
  },
  {
    "id": "arenas_hud_236",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ВКЛЮЧИЛ ЧИТ-БРОНЮ НА 3 СЕК!",
    "en": "I-I-GOR ACTIVATED CHEAT ARMOR FOR 3s!"
  },
  {
    "id": "arenas_hud_237",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ВЫЗВАЛ МЕТЕОРИТНЫЙ ШТОРМ!",
    "en": "I-I-GOR SUMMONED A METEOR STORM!"
  },
  {
    "id": "arenas_hud_238",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ВЫПУСТИЛ БОЕВОЕ НЛО!",
    "en": "I-I-GOR DEPLOYED A BATTLE UFO!"
  },
  {
    "id": "arenas_hud_239",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАГНАЛ ТЕБЯ В ЛОВУШКУ!",
    "en": "I-I-GOR TRAPPED YOU!"
  },
  {
    "id": "arenas_hud_240",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАКРУТИЛ МЯЧ ПО ДУГЕ В СТИЛЕ АТАРИ!",
    "en": "I-I-GOR CURVED THE BALL ATARI-STYLE!"
  },
  {
    "id": "arenas_hud_241",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАМОРОЖЕН · ОЧКИ x2!",
    "en": "I-I-GOR FROZEN · x2 POINTS!"
  },
  {
    "id": "arenas_hud_242",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАМОРОЖЕН + СЛОУ-МО!",
    "en": "I-I-GOR FROZEN + SLOW-MO!"
  },
  {
    "id": "arenas_hud_243",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАМОРОЖЕН НА 3 СЕКУНДЫ!",
    "en": "I-I-GOR FROZEN FOR 3 SECONDS!"
  },
  {
    "id": "arenas_hud_244",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАМОРОЖЕН НА 4с!",
    "en": "I-I-GOR FROZEN FOR 4s!"
  },
  {
    "id": "arenas_hud_245",
    "category": "arenas_hud",
    "ru": "И-И-горь заморожен:",
    "en": "I-I-Gor Frozen:"
  },
  {
    "id": "arenas_hud_246",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ИНВЕРТИРОВАЛ ГРАВИТАЦИЮ В БЕЛУЮ ДЫРУ (ОТТАЛКИВАНИЕ)!",
    "en": "I-I-GOR INVERTED GRAVITY INTO A WHITE HOLE (REPULSION)!"
  },
  {
    "id": "arenas_hud_247",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ИСПОЛЬЗОВАЛ КВАНТОВЫЙ ПРЫЖОК!",
    "en": "I-I-GOR USED QUANTUM JUMP!"
  },
  {
    "id": "arenas_hud_248",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ КРУТИТ ТУННЕЛЬ! ГРАВИТАЦИЯ СМЕСТИЛАСЬ!",
    "en": "I-I-GOR IS SPINNING THE TUNNEL! GRAVITY SHIFTED!"
  },
  {
    "id": "arenas_hud_249",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ОТБИЛ С ЗАКРУТКОЙ!",
    "en": "I-I-GOR RETURNED WITH CURVE SPIN!"
  },
  {
    "id": "arenas_hud_250",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПЕРЕХВАТИЛ И УСКОРИЛ МЯЧ МАГНИТОМ!",
    "en": "I-I-GOR MAGNET-GRABBED & BOOSTED THE BALL!"
  },
  {
    "id": "arenas_hud_251",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПЕРЕХВАТИЛ МЯЧ МАГНИТОМ И ГОТОВИТ СУПЕР-УДАР!",
    "en": "I-I-GOR MAGNET-GRABBED THE BALL FOR A SUPER SMASH!"
  },
  {
    "id": "arenas_hud_252",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПОСТАВИЛ МЕГА-БОМБУ ЧЕРЕЗ ВСЮ КАРТУ!",
    "en": "I-I-GOR DROPPED A FULL-MAP MEGA BOMB!"
  },
  {
    "id": "arenas_hud_253",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПОСТАВИЛ НЕОНОВЫЕ СТЕНЫ НА ПОЛЕ!",
    "en": "I-I-GOR ERECTED NEON WALLS ON THE ARENA!"
  },
  {
    "id": "arenas_hud_254",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПРИЗВАЛ ПОДКРЕПЛЕНИЕ ИЗ ПОРТАЛА!",
    "en": "I-I-GOR SUMMONED PORTAL REINFORCEMENTS!"
  },
  {
    "id": "arenas_hud_255",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ РАЗГОНЯЕТ ВИХРЬ НА 3.4 СЕК — ЗАМЫКАЙ ЛИНИЮ ИЛИ ЖМИ [3] ЛЁД!",
    "en": "I-I-GOR OVERCLOCKED THE VORTEX FOR 3.4s — CLOSE YOUR LOOP OR HIT [3] ICE!"
  },
  {
    "id": "arenas_hud_256",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ РАСКРУТИЛ 3D-ТРУБУ! ДЕРЖИ ПРИЦЕЛ!",
    "en": "I-I-GOR SPUN THE 3D WELL! HOLD YOUR AIM!"
  },
  {
    "id": "arenas_hud_257",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СБРОСИЛ ГЛЮК-СТЕНУ! ПРЫГАЙ ЧЕРЕЗ НЕЁ ПРОБЕЛОМ!",
    "en": "I-I-GOR DROPPED A GLITCH WALL! PRESS SPACE TO JUMP OVER!"
  },
  {
    "id": "arenas_hud_258",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СНЯЛ СТРАХ С ПРИЗРАКОВ!",
    "en": "I-I-GOR REMOVED GHOST FEAR!"
  },
  {
    "id": "arenas_hud_259",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СОВЕРШИЛ ГИПЕРПРЫЖОК ФЛОТА ВНИЗ!",
    "en": "I-I-GOR HYPERJUMPED THE FLEET DOWNWARD!"
  },
  {
    "id": "arenas_hud_260",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СЧИТЕРИЛ: АКТИВИРОВАЛ ЩИТ-СТЕНУ НА 3 СЕК!",
    "en": "I-I-GOR CHEATED: SHIELD WALL ACTIVE FOR 3s!"
  },
  {
    "id": "arenas_hud_261",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СЧИТЕРИЛ: ДОСТРОИЛ БРОНЕ-КИРПИЧИ!",
    "en": "I-I-GOR CHEATED: REBUILT ARMORED BRICKS!"
  },
  {
    "id": "arenas_hud_262",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ТЕЛЕПОРТИРОВАЛ КРАСНОГО ПРИЗРАКА!",
    "en": "I-I-GOR TELEPORTED THE RED GHOST!"
  },
  {
    "id": "arenas_hud_263",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ТЕЛЕПОРТИРОВАЛ ТАНК В ЗАСАДУ!",
    "en": "I-I-GOR TELEPORTED HIS TANK INTO AN AMBUSH!"
  },
  {
    "id": "arenas_hud_264",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ УДЛИНИЛ СВОЙ ХВОСТ!",
    "en": "I-I-GOR EXTENDED HIS TAIL!"
  },
  {
    "id": "arenas_hud_265",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ УСИЛИЛ ЧЁРНУЮ ДЫРУ!",
    "en": "I-I-GOR SUPERCHARGED A BLACK HOLE!"
  },
  {
    "id": "arenas_hud_266",
    "category": "arenas_hud",
    "ru": "И1",
    "en": "P1"
  },
  {
    "id": "arenas_hud_267",
    "category": "arenas_hud",
    "ru": "И2",
    "en": "P2"
  },
  {
    "id": "arenas_hud_268",
    "category": "arenas_hud",
    "ru": "ИГРА НА ДВОИХ",
    "en": "LOCAL 2P"
  },
  {
    "id": "arenas_hud_269",
    "category": "arenas_hud",
    "ru": "ИГРА ОКОНЧЕНА",
    "en": "GAME OVER"
  },
  {
    "id": "arenas_hud_270",
    "category": "arenas_hud",
    "ru": "Играть сейчас",
    "en": "Play Now"
  },
  {
    "id": "arenas_hud_271",
    "category": "arenas_hud",
    "ru": "Игровое поле Atari Ping Pong",
    "en": "Atari Ping Pong Arena"
  },
  {
    "id": "arenas_hud_272",
    "category": "arenas_hud",
    "ru": "Игрок 1",
    "en": "Player 1"
  },
  {
    "id": "arenas_hud_273",
    "category": "arenas_hud",
    "ru": "Игрок 1: клавиши W / S · Игрок 2: Стрелки Вверх / Вниз.",
    "en": "Player 1: W / S keys · Player 2: Up / Down Arrows."
  },
  {
    "id": "arenas_hud_274",
    "category": "arenas_hud",
    "ru": "Игрок 1: A / D · Игрок 2: ← / →. Разбейте стену вместе и ловите капсулы бонусов (x3, W, F, S)!",
    "en": "P1: A / D · P2: ← / →. Smash the wall together and catch powerups (x3, W, F, S)!"
  },
  {
    "id": "arenas_hud_275",
    "category": "arenas_hud",
    "ru": "Игрок 1: A / D + Пробел · Игрок 2: ← / → + Enter. Отразите вторжение вместе! Чем меньше пришельцев, тем быстрее они ускоряются!",
    "en": "P1: A / D + Space · P2: ← / → + Enter. Repel the invasion together! Fewer aliens = faster march!"
  },
  {
    "id": "arenas_hud_276",
    "category": "arenas_hud",
    "ru": "Игрок 1: A / D + Пробел / E / Левый Shift · Игрок 2: ← / → + Enter / Правый Shift / Numpad 0 · Пауза: P",
    "en": "P1: A / D + Space / E / L-Shift · P2: ← / → + Enter / R-Shift / Numpad 0 · Pause: P"
  },
  {
    "id": "arenas_hud_277",
    "category": "arenas_hud",
    "ru": "Игрок 1: A / D поворот, W тяга, Пробел / E лазер · Игрок 2: ← / → поворот, ↑ тяга, Enter / Правый Shift / Numpad 0 лазер",
    "en": "P1: A / D turn, W thrust, Space / E laser · P2: ← / → turn, ↑ thrust, Enter / R-Shift / Numpad 0 laser"
  },
  {
    "id": "arenas_hud_278",
    "category": "arenas_hud",
    "ru": "Игрок 1: W A S D · Игрок 2: Стрелки. Играйте вдвоём в длинном 3D-туннеле обо все 5 стен — резко дёрните ракеткой при ударе, чтобы смазать и закрутить мяч!",
    "en": "P1: WASD · P2: Arrows. Play co-op in the 5-wall 3D tunnel — flick on impact to curve-slice the ball!"
  },
  {
    "id": "arenas_hud_279",
    "category": "arenas_hud",
    "ru": "Игрок 1: W A S D + Пробел (бомба) · Игрок 2: Стрелки + Enter. Взрывайте ящики, собирайте бонусы +B / +F / +S!",
    "en": "P1: WASD + Space (bomb) · P2: Arrows + Enter. Blast crates and grab +B / +F / +S!"
  },
  {
    "id": "arenas_hud_280",
    "category": "arenas_hud",
    "ru": "Игрок 1: W A S D + Пробел / E / Левый Shift · Игрок 2: ↑ ↓ ← → + Enter / Правый Shift / Numpad 0 · Пауза: P",
    "en": "P1: WASD + Space / E / L-Shift · P2: Arrows + Enter / R-Shift / Numpad 0 · Pause: P"
  },
  {
    "id": "arenas_hud_281",
    "category": "arenas_hud",
    "ru": "Игрок 2",
    "en": "Player 2"
  },
  {
    "id": "arenas_hud_282",
    "category": "arenas_hud",
    "ru": "ИГРОК 2 ПРОБИЛ ОРБИТУ!",
    "en": "PLAYER 2 PIERCED ORBIT!"
  },
  {
    "id": "arenas_hud_283",
    "category": "arenas_hud",
    "ru": "Игроки в сети",
    "en": "Online Players"
  },
  {
    "id": "arenas_hud_284",
    "category": "arenas_hud",
    "ru": "Игроки в сети сейчас (",
    "en": "Players Online Now ("
  },
  {
    "id": "arenas_hud_285",
    "category": "arenas_hud",
    "ru": "Идёт матч",
    "en": "In Match"
  },
  {
    "id": "arenas_hud_286",
    "category": "arenas_hud",
    "ru": "ИИ ВЗЯЛ РАУНД!",
    "en": "CPU TAKES THE ROUND!"
  },
  {
    "id": "arenas_hud_287",
    "category": "arenas_hud",
    "ru": "История операций",
    "en": "Ledger History"
  },
  {
    "id": "arenas_hud_288",
    "category": "arenas_hud",
    "ru": "История операций по кошельку",
    "en": "Wallet Ledger History"
  },
  {
    "id": "arenas_hud_289",
    "category": "arenas_hud",
    "ru": "Карта Visa / MC",
    "en": "Visa / MC Card"
  },
  {
    "id": "arenas_hud_290",
    "category": "arenas_hud",
    "ru": "Кирпичи и бонусы x3",
    "en": "Bricks & x3 powerups"
  },
  {
    "id": "arenas_hud_291",
    "category": "arenas_hud",
    "ru": "Кирпичи и x3 шар",
    "en": "Bricks & x3 Ball"
  },
  {
    "id": "arenas_hud_292",
    "category": "arenas_hud",
    "ru": "Классик 1980",
    "en": "Classic 1980"
  },
  {
    "id": "arenas_hud_293",
    "category": "arenas_hud",
    "ru": "Классика 1978 года: чем меньше пришельцев остаётся, тем быстрее их марш и музыка! Сбивайте красное НЛО сверху ради турбо-огня!",
    "en": "1978 classic: fewer aliens = faster march & music! Shoot the red UFO up top for turbo fire!"
  },
  {
    "id": "arenas_hud_294",
    "category": "arenas_hud",
    "ru": "КЛАССИКА ATARI",
    "en": "ATARI CLASSICS"
  },
  {
    "id": "arenas_hud_295",
    "category": "arenas_hud",
    "ru": "КОЛОДЕЦ И-И-ГОРЯ ЗАЧИЩЕН!",
    "en": "I-I-GOR WELL CLEARED!"
  },
  {
    "id": "arenas_hud_296",
    "category": "arenas_hud",
    "ru": "КОМБО УДАРОВ",
    "en": "HIT COMBO"
  },
  {
    "id": "arenas_hud_297",
    "category": "arenas_hud",
    "ru": "КОНТРОЛЬ СКОРОСТИ!",
    "en": "SPEED CONTROL!"
  },
  {
    "id": "arenas_hud_298",
    "category": "arenas_hud",
    "ru": "Кооп 2 звездолёта",
    "en": "2-Ship Co-op"
  },
  {
    "id": "arenas_hud_299",
    "category": "arenas_hud",
    "ru": "Кооп 2 игрока",
    "en": "2P Co-op"
  },
  {
    "id": "arenas_hud_300",
    "category": "arenas_hud",
    "ru": "Кооп 2P",
    "en": "2P Co-op"
  },
  {
    "id": "arenas_hud_301",
    "category": "arenas_hud",
    "ru": "Кооп на двоих: Игрок 1 (WASD) + Игрок 2 (Стрелки). Собирайте точки, ешьте супер-пилюли и охотьтесь на призраков!",
    "en": "2P Co-op: P1 (WASD) + P2 (Arrows). Collect dots, grab power pellets & hunt ghosts!"
  },
  {
    "id": "arenas_hud_302",
    "category": "arenas_hud",
    "ru": "Кооп-оборона на 360°! P1: A/D · P2: ←/→. Авто-лазер бьёт в глубину 3D-колодца — жмите Пробел для Супер-Заппера!",
    "en": "360° Co-op Defense! P1: A/D · P2: ←/→. Auto-laser fires into the 3D well — hit Space for Super-Zapper!"
  },
  {
    "id": "arenas_hud_303",
    "category": "arenas_hud",
    "ru": "КОРАБЛЬ УНИЧТОЖЕН",
    "en": "SHIP DESTROYED"
  },
  {
    "id": "arenas_hud_304",
    "category": "arenas_hud",
    "ru": "Король Бабла",
    "en": "Token King"
  },
  {
    "id": "arenas_hud_305",
    "category": "arenas_hud",
    "ru": "Корона Охотника",
    "en": "Hunter Crown"
  },
  {
    "id": "arenas_hud_306",
    "category": "arenas_hud",
    "ru": "Космические финты (клавиши 1–4)",
    "en": "Space Tricks (Keys 1–4)"
  },
  {
    "id": "arenas_hud_307",
    "category": "arenas_hud",
    "ru": "Космос и гиперпрыжок",
    "en": "Space & Hyperjump"
  },
  {
    "id": "arenas_hud_308",
    "category": "arenas_hud",
    "ru": "КРЕЙСЕР И-И-ГОРЯ ЗАМОРОЖЕН НА 4.5 СЕК!",
    "en": "I-I-GOR CRUISER FROZEN FOR 4.5s!"
  },
  {
    "id": "arenas_hud_309",
    "category": "arenas_hud",
    "ru": "КРЕЙСЕР УНИЧТОЖЕН",
    "en": "CRUISER DESTROYED"
  },
  {
    "id": "arenas_hud_310",
    "category": "arenas_hud",
    "ru": "КРЕПОСТЬ И-И-ГОРЯ РАЗРУШЕНА!",
    "en": "I-I-GOR FORTRESS DESTROYED!"
  },
  {
    "id": "arenas_hud_311",
    "category": "arenas_hud",
    "ru": "Кто готов играть прямо сейчас",
    "en": "Players Ready Right Now"
  },
  {
    "id": "arenas_hud_312",
    "category": "arenas_hud",
    "ru": "Лабиринт и броня",
    "en": "Maze & Armor"
  },
  {
    "id": "arenas_hud_313",
    "category": "arenas_hud",
    "ru": "Лабиринт и мега-бомбы",
    "en": "Maze & mega-bombs"
  },
  {
    "id": "arenas_hud_314",
    "category": "arenas_hud",
    "ru": "Лабиринт и супер-пилюли",
    "en": "Maze & power pellets"
  },
  {
    "id": "arenas_hud_315",
    "category": "arenas_hud",
    "ru": "ЛАБИРИНТ И-И-ГОРЯ ПРОЙДЕН!",
    "en": "I-I-GOR MAZE CLEARED!"
  },
  {
    "id": "arenas_hud_316",
    "category": "arenas_hud",
    "ru": "ЛАЗЕР ПЕРЕРЕЗАН",
    "en": "BEAM SEVERED"
  },
  {
    "id": "arenas_hud_317",
    "category": "arenas_hud",
    "ru": "ЛАЗЕР СКВОЗЬ СТЕНЫ!",
    "en": "WALL-PIERCING LASER!"
  },
  {
    "id": "arenas_hud_318",
    "category": "arenas_hud",
    "ru": "ЛАЗЕРНЫЙ ЛАСТИК СТЁР СТЕНЫ И-И-ГОРЯ!",
    "en": "LASER ERASER WIPED I-I-GOR WALLS!"
  },
  {
    "id": "arenas_hud_319",
    "category": "arenas_hud",
    "ru": "Лазерный раскрой территории! Выходи с рамки в пустоту (WASD / Стрелки), замыкай петлю — и отрезанный кусок сразу твой! Захвати 75% поля, не дав живому вихрю коснуться твоей линии!",
    "en": "Laser territory slicing! Leave the border (WASD / Arrows) and close a loop to claim space! Reach 75% without letting the vortex touch your beam!"
  },
  {
    "id": "arenas_hud_320",
    "category": "arenas_hud",
    "ru": "Лазеры и прыжок",
    "en": "Lasers & Jump"
  },
  {
    "id": "arenas_hud_321",
    "category": "arenas_hud",
    "ru": "ЛЁД-СФЕРА: ЗАМЕДЛЕНИЕ СКОРОСТИ!",
    "en": "ICE ORB: SPEED SLOWED!"
  },
  {
    "id": "arenas_hud_322",
    "category": "arenas_hud",
    "ru": "ЛОБОВОЙ ТАРАН — НИЧЬЯ!",
    "en": "HEAD-ON COLLISION — DRAW!"
  },
  {
    "id": "arenas_hud_323",
    "category": "arenas_hud",
    "ru": "Лучшее ралли:",
    "en": "Best Rally:"
  },
  {
    "id": "arenas_hud_324",
    "category": "arenas_hud",
    "ru": "МАГНИТ И-И-ГОРЯ",
    "en": "I-I-GOR MAGNET"
  },
  {
    "id": "arenas_hud_325",
    "category": "arenas_hud",
    "ru": "МАГНИТ-ВИХРЬ И-И-ГОРЯ ЗАКРУЧИВАЕТ ШАР В СТОРОНУ!",
    "en": "I-I-GOR MAGNET VORTEX PULLS THE BALL SIDEWAYS!"
  },
  {
    "id": "arenas_hud_326",
    "category": "arenas_hud",
    "ru": "Макс. серия",
    "en": "Best Rally"
  },
  {
    "id": "arenas_hud_327",
    "category": "arenas_hud",
    "ru": "Максимум для хайроллеров и всех FX",
    "en": "Max stack for high rollers & all FX"
  },
  {
    "id": "arenas_hud_328",
    "category": "arenas_hud",
    "ru": "Мгновенно · 0% комиссия",
    "en": "Instant · 0% fee"
  },
  {
    "id": "arenas_hud_329",
    "category": "arenas_hud",
    "ru": "Мгновенно сжигает всех врагов",
    "en": "Instantly zaps all enemies"
  },
  {
    "id": "arenas_hud_330",
    "category": "arenas_hud",
    "ru": "МЕГА-БОМБА НА ВСЮ ЛИНИЮ!",
    "en": "FULL-LINE MEGA BOMB!"
  },
  {
    "id": "arenas_hud_331",
    "category": "arenas_hud",
    "ru": "МЕГА-ПРЫЖОК НАД ВСЕМИ ЛАЗЕРАМИ!",
    "en": "MEGA JUMP OVER ALL LASERS!"
  },
  {
    "id": "arenas_hud_332",
    "category": "arenas_hud",
    "ru": "МЕГА-РАКЕТКА + ЗАЛП ПО РЯДУ!",
    "en": "MEGA PADDLE + ROW SALVO!"
  },
  {
    "id": "arenas_hud_333",
    "category": "arenas_hud",
    "ru": "МЕГА-РАКЕТКА + ЩИТ ИГОРЯ РАЗБИТ!",
    "en": "MEGA PADDLE + I-I-GOR SHIELD SMASHED!"
  },
  {
    "id": "arenas_hud_334",
    "category": "arenas_hud",
    "ru": "МЕГА-РАКЕТКА НА ПОЛТУННЕЛЯ!",
    "en": "HALF-TUNNEL MEGA PADDLE!"
  },
  {
    "id": "arenas_hud_335",
    "category": "arenas_hud",
    "ru": "Мега-ракетка:",
    "en": "Mega Paddle:"
  },
  {
    "id": "arenas_hud_336",
    "category": "arenas_hud",
    "ru": "МЕГА-ТОРПЕДА С ОГРОМНЫМ РАДИУСОМ ЗАРЯЖЕНА!",
    "en": "WIDE-BLAST MEGA TORPEDO CHARGED!"
  },
  {
    "id": "arenas_hud_337",
    "category": "arenas_hud",
    "ru": "Мега:",
    "en": "Mega:"
  },
  {
    "id": "arenas_hud_338",
    "category": "arenas_hud",
    "ru": "Место #",
    "en": "Rank #"
  },
  {
    "id": "arenas_hud_339",
    "category": "arenas_hud",
    "ru": "Метеорный шторм",
    "en": "Meteor Storm"
  },
  {
    "id": "arenas_hud_340",
    "category": "arenas_hud",
    "ru": "Мини-ракетка:",
    "en": "Mini Paddle:"
  },
  {
    "id": "arenas_hud_341",
    "category": "arenas_hud",
    "ru": "Мини:",
    "en": "Mini:"
  },
  {
    "id": "arenas_hud_342",
    "category": "arenas_hud",
    "ru": "Мобильная навигация",
    "en": "Mobile Navigation"
  },
  {
    "id": "arenas_hud_343",
    "category": "arenas_hud",
    "ru": "Молчать (M)",
    "en": "Mute (M)"
  },
  {
    "id": "arenas_hud_344",
    "category": "arenas_hud",
    "ru": "Морозит И-И-горя и читы на 4 сек",
    "en": "Freezes I-I-Gor & cheats for 4s"
  },
  {
    "id": "arenas_hud_345",
    "category": "arenas_hud",
    "ru": "МУЛЬТИ-МЯЧ x3!",
    "en": "MULTI-BALL x3!"
  },
  {
    "id": "arenas_hud_346",
    "category": "arenas_hud",
    "ru": "Мультибол и дуэль",
    "en": "Multiball & Duel"
  },
  {
    "id": "arenas_hud_347",
    "category": "arenas_hud",
    "ru": "Мышь / палец или A / D — вращение по кругу · W — прыжок 180° · Пробел — Супер-Заппер!",
    "en": "Mouse / touch or A / D — rotate rim · W — 180° jump · Space — Super-Zapper!"
  },
  {
    "id": "arenas_hud_348",
    "category": "arenas_hud",
    "ru": "Мышь / палец или WASD — движение · Махните при ударе или зажмите ЛКМ / Пробел для смазанного кручёного удара в стиле Атари!",
    "en": "Mouse / touch or WASD to move · Flick on hit or hold Click / Space for an Atari curve slice!"
  },
  {
    "id": "arenas_hud_349",
    "category": "arenas_hud",
    "ru": "Мышь / A-D — скольжение 360° · W — прыжок 180° · Пробел — Заппер · Финты 1–4",
    "en": "Mouse / A-D — 360° rim · W — 180° jump · Space — Zapper · Tricks 1–4"
  },
  {
    "id": "arenas_hud_350",
    "category": "arenas_hud",
    "ru": "Мышь / A-D / ←-→ · Лови капсулы бонусов · Финты 1–4",
    "en": "Mouse / A-D / ←-→ · Catch powerups · Tricks 1–4"
  },
  {
    "id": "arenas_hud_351",
    "category": "arenas_hud",
    "ru": "Мышь / W-S / ↑-↓ · Финты 1–4",
    "en": "Mouse / W-S / ↑-↓ · Tricks 1–4"
  },
  {
    "id": "arenas_hud_352",
    "category": "arenas_hud",
    "ru": "Мышь / WASD · ЛКМ или Пробел — смаз · Кнопка «Полёт» в HUD · Финты 1–4",
    "en": "Mouse / WASD · Click or Space — slice · Flight toggle in HUD · Tricks 1–4"
  },
  {
    "id": "arenas_hud_353",
    "category": "arenas_hud",
    "ru": "На 2-х",
    "en": "2P"
  },
  {
    "id": "arenas_hud_354",
    "category": "arenas_hud",
    "ru": "На балансе 0 🪙 — нечего поставить на кон!",
    "en": "Balance is 0 🪙 — nothing left to wager!"
  },
  {
    "id": "arenas_hud_355",
    "category": "arenas_hud",
    "ru": "На двоих",
    "en": "2 Players"
  },
  {
    "id": "arenas_hud_356",
    "category": "arenas_hud",
    "ru": "На орбиту",
    "en": "Enter Orbit"
  },
  {
    "id": "arenas_hud_357",
    "category": "arenas_hud",
    "ru": "Набери 12 000 очков за 4 шара (собирай «И-И-Г-О-Р» для x3)",
    "en": "Score 12,000 pts across 4 balls (spell \"I-I-G-O-R\" for x3)"
  },
  {
    "id": "arenas_hud_358",
    "category": "arenas_hud",
    "ru": "Набери 3 500 очков в 3D-туннеле за 4 жизни",
    "en": "Score 3,500 pts in the 3D tunnel with 4 lives"
  },
  {
    "id": "arenas_hud_359",
    "category": "arenas_hud",
    "ru": "Наведите камеру смартфона или нажмите кнопку выше",
    "en": "Scan with your phone camera or click the button above"
  },
  {
    "id": "arenas_hud_360",
    "category": "arenas_hud",
    "ru": "Нажмите «Встать в список (Готов!)» выше или сбросьте фильтр — как только кто-то зайдёт, он сразу увидит вас!",
    "en": "Click \"Join Ready List (Go!)\" above or reset filter — anyone joining will see you right away!"
  },
  {
    "id": "arenas_hud_361",
    "category": "arenas_hud",
    "ru": "Нано-Банан 3",
    "en": "Nano Banana 3"
  },
  {
    "id": "arenas_hud_362",
    "category": "arenas_hud",
    "ru": "Начать зачистку 3D",
    "en": "Start 3D Sweep"
  },
  {
    "id": "arenas_hud_363",
    "category": "arenas_hud",
    "ru": "Начать игру",
    "en": "Start Game"
  },
  {
    "id": "arenas_hud_364",
    "category": "arenas_hud",
    "ru": "Начать матч",
    "en": "Start Match"
  },
  {
    "id": "arenas_hud_365",
    "category": "arenas_hud",
    "ru": "Начать раскрой",
    "en": "Start Slicing"
  },
  {
    "id": "arenas_hud_366",
    "category": "arenas_hud",
    "ru": "Не удалось войти через Google. Попробуйте ещё раз.",
    "en": "Could not sign in with Google. Please try again."
  },
  {
    "id": "arenas_hud_367",
    "category": "arenas_hud",
    "ru": "Не удалось загрузить картинку.",
    "en": "Failed to load image."
  },
  {
    "id": "arenas_hud_368",
    "category": "arenas_hud",
    "ru": "Не удалось опубликовать заявку. Проверьте интернет и попробуйте снова.",
    "en": "Could not publish match slot. Check your connection and try again."
  },
  {
    "id": "arenas_hud_369",
    "category": "arenas_hud",
    "ru": "Не удалось прочитать изображение.",
    "en": "Failed to read image."
  },
  {
    "id": "arenas_hud_370",
    "category": "arenas_hud",
    "ru": "Не удалось сжать картинку до размера миниатюры. Попробуйте другое фото.",
    "en": "Could not compress image to thumbnail size. Try another photo."
  },
  {
    "id": "arenas_hud_371",
    "category": "arenas_hud",
    "ru": "Неверный ответ — попробуйте ещё раз!",
    "en": "Wrong answer — try again!"
  },
  {
    "id": "arenas_hud_372",
    "category": "arenas_hud",
    "ru": "Неон-шторм и молнии",
    "en": "Neon Storm & Lightning"
  },
  {
    "id": "arenas_hud_373",
    "category": "arenas_hud",
    "ru": "Неоновая буря",
    "en": "Neon Storm"
  },
  {
    "id": "arenas_hud_374",
    "category": "arenas_hud",
    "ru": "Неоновые следы + прыжок",
    "en": "Neon trails + jump"
  },
  {
    "id": "arenas_hud_375",
    "category": "arenas_hud",
    "ru": "НЕПРОБИВАЕМАЯ ЛАЗЕРНАЯ ЛИНИЯ НА 5.5 СЕК!",
    "en": "INVINCIBLE LASER BEAM FOR 5.5s!"
  },
  {
    "id": "arenas_hud_376",
    "category": "arenas_hud",
    "ru": "Нет прав доступа или потеряно соединение с сервером игры.",
    "en": "Access denied or lost connection to the game server."
  },
  {
    "id": "arenas_hud_377",
    "category": "arenas_hud",
    "ru": "Нет связи с сервером Firebase. Проверьте интернет.",
    "en": "Cannot reach Firebase server. Check your internet connection."
  },
  {
    "id": "arenas_hud_378",
    "category": "arenas_hud",
    "ru": "НЕУЯЗВИМЫЙ ЩИТ НА 6с!",
    "en": "INVINCIBLE SHIELD FOR 6s!"
  },
  {
    "id": "arenas_hud_379",
    "category": "arenas_hud",
    "ru": "НИЧЬЯ! НОВЫЙ РАУНД!",
    "en": "DRAW! NEW ROUND!"
  },
  {
    "id": "arenas_hud_380",
    "category": "arenas_hud",
    "ru": "НЛО СБИТО! +250 + ТУРБО-ОГОНЬ!",
    "en": "UFO DESTROYED! +250 + TURBO FIRE!"
  },
  {
    "id": "arenas_hud_381",
    "category": "arenas_hud",
    "ru": "НЛО СБИТО! +250 И БОНУС 3X!",
    "en": "UFO DESTROYED! +250 & 3X BONUS!"
  },
  {
    "id": "arenas_hud_382",
    "category": "arenas_hud",
    "ru": "Новый дизайн",
    "en": "New Arena"
  },
  {
    "id": "arenas_hud_383",
    "category": "arenas_hud",
    "ru": "Обновить заявку",
    "en": "Update Slot"
  },
  {
    "id": "arenas_hud_384",
    "category": "arenas_hud",
    "ru": "Обновить мою заявку",
    "en": "Update My Slot"
  },
  {
    "id": "arenas_hud_385",
    "category": "arenas_hud",
    "ru": "ОБОД ПРОРВАН",
    "en": "RIM BREACHED"
  },
  {
    "id": "arenas_hud_386",
    "category": "arenas_hud",
    "ru": "Оборона от флота",
    "en": "Defend against the fleet"
  },
  {
    "id": "arenas_hud_387",
    "category": "arenas_hud",
    "ru": "Обработка платежа...",
    "en": "Processing payment..."
  },
  {
    "id": "arenas_hud_388",
    "category": "arenas_hud",
    "ru": "Обработка фото...",
    "en": "Processing photo..."
  },
  {
    "id": "arenas_hud_389",
    "category": "arenas_hud",
    "ru": "Огненный пушечный удар в угол",
    "en": "Blazing cannon shot into the corner"
  },
  {
    "id": "arenas_hud_390",
    "category": "arenas_hud",
    "ru": "ОГНЕННЫЙ ШАР СКВОЗЬ КИРПИЧИ!",
    "en": "FIREBALL SMASHING THROUGH BRICKS!"
  },
  {
    "id": "arenas_hud_391",
    "category": "arenas_hud",
    "ru": "ОГНЕННЫЙ ШАР!",
    "en": "FIREBALL!"
  },
  {
    "id": "arenas_hud_392",
    "category": "arenas_hud",
    "ru": "ОГНЕННЫЙ ШАР! БАМПЕРЫ ДАЮТ x3 ОЧКОВ!",
    "en": "FIREBALL! BUMPERS AWARD x3 POINTS!"
  },
  {
    "id": "arenas_hud_393",
    "category": "arenas_hud",
    "ru": "Огонь сразу по 3 дорожкам",
    "en": "Fire down 3 lanes at once"
  },
  {
    "id": "arenas_hud_394",
    "category": "arenas_hud",
    "ru": "Олигарх зала",
    "en": "Hall Tycoon"
  },
  {
    "id": "arenas_hud_395",
    "category": "arenas_hud",
    "ru": "Опубликовать заявку в списке",
    "en": "Publish My Match Slot"
  },
  {
    "id": "arenas_hud_396",
    "category": "arenas_hud",
    "ru": "ОРБИТА ПОКОРЕНА!",
    "en": "ORBIT CONQUERED!"
  },
  {
    "id": "arenas_hud_397",
    "category": "arenas_hud",
    "ru": "Орбитальные финты И-И-горя (1–4)",
    "en": "Orbital Tricks vs I-I-Gor (1–4)"
  },
  {
    "id": "arenas_hud_398",
    "category": "arenas_hud",
    "ru": "ОРБИТАЛЬНЫЙ УДАР ПО РЯДУ!",
    "en": "ORBITAL STRIKE ON ROW!"
  },
  {
    "id": "arenas_hud_399",
    "category": "arenas_hud",
    "ru": "Остановить игру",
    "en": "Pause Game"
  },
  {
    "id": "arenas_hud_400",
    "category": "arenas_hud",
    "ru": "Остаток после проигрыша:",
    "en": "Balance after loss:"
  },
  {
    "id": "arenas_hud_401",
    "category": "arenas_hud",
    "ru": "Открыть безлимит бесплатно!",
    "en": "Unlock Unlimited Free Play!"
  },
  {
    "id": "arenas_hud_402",
    "category": "arenas_hud",
    "ru": "Отличный ответ — счёт равный 1 : 1!",
    "en": "Great comeback — tied 1 : 1!"
  },
  {
    "id": "arenas_hud_403",
    "category": "arenas_hud",
    "ru": "Отражает вражеские лучи (6с)",
    "en": "Reflects enemy beams (6s)"
  },
  {
    "id": "arenas_hud_404",
    "category": "arenas_hud",
    "ru": "Отрази 4 волны вирусов (уничтожь 56 врагов) за 4 жизни",
    "en": "Repel 4 virus waves (destroy 56 enemies) with 4 lives"
  },
  {
    "id": "arenas_hud_405",
    "category": "arenas_hud",
    "ru": "Очки до победы",
    "en": "Win Score"
  },
  {
    "id": "arenas_hud_406",
    "category": "arenas_hud",
    "ru": "Перезагрузить аркаду",
    "en": "Reload Arcade"
  },
  {
    "id": "arenas_hud_407",
    "category": "arenas_hud",
    "ru": "Перезагрузить игру",
    "en": "Reload Game"
  },
  {
    "id": "arenas_hud_408",
    "category": "arenas_hud",
    "ru": "Перехватывает и закручивает мяч",
    "en": "Intercepts & curves the ball"
  },
  {
    "id": "arenas_hud_409",
    "category": "arenas_hud",
    "ru": "ПЛАЗМА-ВЕЕР x5!",
    "en": "PLASMA FAN x5!"
  },
  {
    "id": "arenas_hud_410",
    "category": "arenas_hud",
    "ru": "По баблу 🪙",
    "en": "By Tokens 🪙"
  },
  {
    "id": "arenas_hud_411",
    "category": "arenas_hud",
    "ru": "По выбранному фильтру пока нет игроков.",
    "en": "No players found for this filter yet."
  },
  {
    "id": "arenas_hud_412",
    "category": "arenas_hud",
    "ru": "ПОБЕДИЛ ИГРОК 1!",
    "en": "PLAYER 1 WINS!"
  },
  {
    "id": "arenas_hud_413",
    "category": "arenas_hud",
    "ru": "ПОБЕДИЛ ИГРОК 2!",
    "en": "PLAYER 2 WINS!"
  },
  {
    "id": "arenas_hud_414",
    "category": "arenas_hud",
    "ru": "ПОБЕДИЛ ТАНК 1!",
    "en": "TANK 1 WINS!"
  },
  {
    "id": "arenas_hud_415",
    "category": "arenas_hud",
    "ru": "ПОБЕДИЛ ТАНК 2!",
    "en": "TANK 2 WINS!"
  },
  {
    "id": "arenas_hud_416",
    "category": "arenas_hud",
    "ru": "Поворот A/D (или ←/→), тяга W (↑), лазер — Пробел, гиперпрыжок — Shift/H. Крупные камни раскалываются на быстрые осколки!",
    "en": "Turn A/D (or ←/→), thrust W (↑), laser Space, hyperjump Shift/H. Large rocks split into fast shards!"
  },
  {
    "id": "arenas_hud_417",
    "category": "arenas_hud",
    "ru": "Подтвердить и войти в список",
    "en": "Confirm & Enter Lobby"
  },
  {
    "id": "arenas_hud_418",
    "category": "arenas_hud",
    "ru": "Подтвердить и открыть список игроков",
    "en": "Confirm & Open Player List"
  },
  {
    "id": "arenas_hud_419",
    "category": "arenas_hud",
    "ru": "Подтвердить удаление",
    "en": "Confirm Deletion"
  },
  {
    "id": "arenas_hud_420",
    "category": "arenas_hud",
    "ru": "Показать всех",
    "en": "Unmute All"
  },
  {
    "id": "arenas_hud_421",
    "category": "arenas_hud",
    "ru": "Показать скрытых (",
    "en": "Show Muted ("
  },
  {
    "id": "arenas_hud_422",
    "category": "arenas_hud",
    "ru": "ПОЛИГОН ЗАЧИЩЕН!",
    "en": "GRID CLEARED!"
  },
  {
    "id": "arenas_hud_423",
    "category": "arenas_hud",
    "ru": "Полноэкранный режим (клавиша F)",
    "en": "Fullscreen Mode (Key F)"
  },
  {
    "id": "arenas_hud_424",
    "category": "arenas_hud",
    "ru": "Попробовать снова",
    "en": "Try Again"
  },
  {
    "id": "arenas_hud_425",
    "category": "arenas_hud",
    "ru": "Послушать смех ещё раз",
    "en": "Replay Evil Laugh"
  },
  {
    "id": "arenas_hud_426",
    "category": "arenas_hud",
    "ru": "Пошаговая инструкция публикации аркады в открытый интернет.",
    "en": "Step-by-step guide to publish your arcade live on the web."
  },
  {
    "id": "arenas_hud_427",
    "category": "arenas_hud",
    "ru": "ПРАВЫЙ ▶",
    "en": "RIGHT ▶"
  },
  {
    "id": "arenas_hud_428",
    "category": "arenas_hud",
    "ru": "ПРИЗРАК СКВОЗЬ СТЕНЫ НА 4.5с!",
    "en": "GHOST PHASE THROUGH WALLS FOR 4.5s!"
  },
  {
    "id": "arenas_hud_429",
    "category": "arenas_hud",
    "ru": "ПРИЗРАКИ ЗАМОРОЖЕНЫ НА 4.5с!",
    "en": "GHOSTS FROZEN FOR 4.5s!"
  },
  {
    "id": "arenas_hud_430",
    "category": "arenas_hud",
    "ru": "Призраки и пилюли",
    "en": "Ghosts & Pellets"
  },
  {
    "id": "arenas_hud_431",
    "category": "arenas_hud",
    "ru": "Принять и играть!",
    "en": "Accept & Play!"
  },
  {
    "id": "arenas_hud_432",
    "category": "arenas_hud",
    "ru": "Проверить сервер",
    "en": "Ping Server"
  },
  {
    "id": "arenas_hud_433",
    "category": "arenas_hud",
    "ru": "Прозрачные условия победы над И-И-горем во всех 14 играх: единая подсказка в меню, стартовом экране и живой прогресс прямо в верхнем HUD (например, 3 500 очков, 12 000 очков, 4 волны / 56 врагов, 2 уровня, 3 сектора).",
    "en": "Clear I-I-Gor victory conditions across all 14 games: unified hints in the menu, start overlay, and live HUD progress (e.g., 3,500 pts, 12,000 pts, 4 waves / 56 enemies, 2 levels, 3 sectors)."
  },
  {
    "id": "arenas_hud_434",
    "category": "arenas_hud",
    "ru": "ПРОКЛЯТИЕ И-И-ГОРЯ: ВАША РАКЕТКА УМЕНЬШЕНА!",
    "en": "I-I-GOR CURSE: YOUR PADDLE SHRUNK!"
  },
  {
    "id": "arenas_hud_435",
    "category": "arenas_hud",
    "ru": "ПРОКЛЯТИЕ И-И-ГОРЯ: СТЕКЛЯННАЯ РАКЕТКА СЖАЛАСЬ!",
    "en": "I-I-GOR CURSE: GLASS PADDLE SHRUNK!"
  },
  {
    "id": "arenas_hud_436",
    "category": "arenas_hud",
    "ru": "Против ИИ",
    "en": "Vs CPU"
  },
  {
    "id": "arenas_hud_437",
    "category": "arenas_hud",
    "ru": "Против компьютера",
    "en": "Vs Computer"
  },
  {
    "id": "arenas_hud_438",
    "category": "arenas_hud",
    "ru": "ПРЯМОЕ ПОПАДАНИЕ ПО ОРБИТЕ!",
    "en": "DIRECT ORBITAL HIT!"
  },
  {
    "id": "arenas_hud_439",
    "category": "arenas_hud",
    "ru": "Псевдо-3D сквош в длинном туннеле обо все 5 стен! Ведите ракетку мышью, пальцем или WASD. Резко махните при ударе (или зажмите ЛКМ / Пробел), чтобы смазать удар по дуге в стиле Атари!",
    "en": "Pseudo-3D tunnel squash off all 5 walls! Steer with mouse, touch, or WASD. Flick on impact (or hold Click / Space) for an Atari curve slice!"
  },
  {
    "id": "arenas_hud_440",
    "category": "arenas_hud",
    "ru": "Пустое изображение.",
    "en": "Empty image."
  },
  {
    "id": "arenas_hud_441",
    "category": "arenas_hud",
    "ru": "Разрушь все кирпичи на 2 уровнях (Ур. 1/2 и 2/2) за 4 жизни",
    "en": "Smash all bricks across 2 levels (Lvl 1/2 & 2/2) with 4 lives"
  },
  {
    "id": "arenas_hud_442",
    "category": "arenas_hud",
    "ru": "РАУНД ВЫИГРАН!",
    "en": "ROUND WON!"
  },
  {
    "id": "arenas_hud_443",
    "category": "arenas_hud",
    "ru": "РАУНД ЗА ИГРОКОМ 1!",
    "en": "PLAYER 1 TAKES ROUND!"
  },
  {
    "id": "arenas_hud_444",
    "category": "arenas_hud",
    "ru": "РАУНД ЗА ИГРОКОМ 2!",
    "en": "PLAYER 2 TAKES ROUND!"
  },
  {
    "id": "arenas_hud_445",
    "category": "arenas_hud",
    "ru": "РАУНД ЗА ТОБОЙ! +300",
    "en": "YOU WON THE ROUND! +300"
  },
  {
    "id": "arenas_hud_446",
    "category": "arenas_hud",
    "ru": "РАУНД ОКОНЧЕН",
    "en": "ROUND OVER"
  },
  {
    "id": "arenas_hud_447",
    "category": "arenas_hud",
    "ru": "Рация И-И-горя",
    "en": "Radio Voice"
  },
  {
    "id": "arenas_hud_448",
    "category": "arenas_hud",
    "ru": "Режим И-И-горь",
    "en": "I-I-Gor Mode"
  },
  {
    "id": "arenas_hud_449",
    "category": "arenas_hud",
    "ru": "РЕЖИМ И-И-ГОРЬ",
    "en": "I-I-GOR MODE"
  },
  {
    "id": "arenas_hud_450",
    "category": "arenas_hud",
    "ru": "РЕЖИМ И-И-ГОРЬ АКТИВЕН",
    "en": "I-I-GOR MODE ACTIVE"
  },
  {
    "id": "arenas_hud_451",
    "category": "arenas_hud",
    "ru": "РЕЖИМ И-И-ГОРЬ АКТИВЕН — ОСТОРОЖНО, ЧИТЫ ВРАГА!",
    "en": "I-I-GOR MODE ACTIVE — WATCH OUT FOR BOSS CHEATS!"
  },
  {
    "id": "arenas_hud_452",
    "category": "arenas_hud",
    "ru": "РЕЖИМ И-И-ГОРЬ: ПЕРЕХВАТЫ, ЧИТЫ И 6 АВТОРСКИХ ИГР",
    "en": "I-I-GOR BOSS MODE: CHEATS, TRICKS & 6 SIGNATURE GAMES"
  },
  {
    "id": "arenas_hud_453",
    "category": "arenas_hud",
    "ru": "РЕЗАНЫЙ КРАЕМ РАКЕТКИ!",
    "en": "EDGE-SLICE CURVE!"
  },
  {
    "id": "arenas_hud_454",
    "category": "arenas_hud",
    "ru": "Робо-Пёс 72",
    "en": "Robo-Dog 72"
  },
  {
    "id": "arenas_hud_455",
    "category": "arenas_hud",
    "ru": "Свернуть (Esc / F)",
    "en": "Exit Fullscreen (Esc / F)"
  },
  {
    "id": "arenas_hud_456",
    "category": "arenas_hud",
    "ru": "Сгенерировать новый дизайн (",
    "en": "Generate New Design ("
  },
  {
    "id": "arenas_hud_457",
    "category": "arenas_hud",
    "ru": "Сгенерировать новый дизайн арены",
    "en": "Generate new procedural arena design"
  },
  {
    "id": "arenas_hud_458",
    "category": "arenas_hud",
    "ru": "Сейчас в матче",
    "en": "In Match Now"
  },
  {
    "id": "arenas_hud_459",
    "category": "arenas_hud",
    "ru": "Сейчас показан ваш локальный банк (",
    "en": "Currently showing your local bank ("
  },
  {
    "id": "arenas_hud_460",
    "category": "arenas_hud",
    "ru": "СЕКТОРЫ И-И-ГОРЯ ЗАЧИЩЕНЫ!",
    "en": "I-I-GOR SECTORS CLEARED!"
  },
  {
    "id": "arenas_hud_461",
    "category": "arenas_hud",
    "ru": "Сжимаем фото...",
    "en": "Compressing photo..."
  },
  {
    "id": "arenas_hud_462",
    "category": "arenas_hud",
    "ru": "СКОРОСТРЕЛЬНОСТЬ x2!",
    "en": "FIRE RATE x2!"
  },
  {
    "id": "arenas_hud_463",
    "category": "arenas_hud",
    "ru": "Скорость резки x2 на 5.5с",
    "en": "2x cutting speed for 5.5s"
  },
  {
    "id": "arenas_hud_464",
    "category": "arenas_hud",
    "ru": "Скрытые игроки",
    "en": "Muted Players"
  },
  {
    "id": "arenas_hud_465",
    "category": "arenas_hud",
    "ru": "Следующий луч с огромным взрывом",
    "en": "Next shot has a huge blast radius"
  },
  {
    "id": "arenas_hud_466",
    "category": "arenas_hud",
    "ru": "СЛОУ-МО + ЗАМОРОЗКА И-И-ГОРЯ!",
    "en": "SLOW-MO + I-I-GOR FROZEN!"
  },
  {
    "id": "arenas_hud_467",
    "category": "arenas_hud",
    "ru": "СЛОУ-МО КОЛОДЕЦ + ЗАМОРОЗКА И-И-ГОРЯ!",
    "en": "SLOW-MO WELL + I-I-GOR FROZEN!"
  },
  {
    "id": "arenas_hud_468",
    "category": "arenas_hud",
    "ru": "Снять заявку",
    "en": "Cancel Slot"
  },
  {
    "id": "arenas_hud_469",
    "category": "arenas_hud",
    "ru": "СОБЕРИ ВСЕ 5 БУКВ",
    "en": "COLLECT ALL 5 LETTERS"
  },
  {
    "id": "arenas_hud_470",
    "category": "arenas_hud",
    "ru": "Собирайте все точки и вишни, глотайте угловые супер-пилюли, чтобы съедать призраков за x2–x8 комбо. Скорость растёт с каждым уровнем!",
    "en": "Eat all dots & cherries, grab corner power pellets to chomp ghosts for x2–x8 combos. Speed rises each level!"
  },
  {
    "id": "arenas_hud_471",
    "category": "arenas_hud",
    "ru": "Сохранить ник",
    "en": "Save Callsign"
  },
  {
    "id": "arenas_hud_472",
    "category": "arenas_hud",
    "ru": "Списать проигрыш",
    "en": "Commit Simulated Loss"
  },
  {
    "id": "arenas_hud_473",
    "category": "arenas_hud",
    "ru": "Сразу отрезает безопасный край",
    "en": "Instantly claims a safe edge"
  },
  {
    "id": "arenas_hud_474",
    "category": "arenas_hud",
    "ru": "СТАЗИС ПОЛЯ НА 4.5с!",
    "en": "FIELD STASIS FOR 4.5s!"
  },
  {
    "id": "arenas_hud_475",
    "category": "arenas_hud",
    "ru": "Стопорит И-И-горя на 4.5с",
    "en": "Freezes I-I-Gor for 4.5s"
  },
  {
    "id": "arenas_hud_476",
    "category": "arenas_hud",
    "ru": "СУПЕР МОДЕРН",
    "en": "SUPER MODERN"
  },
  {
    "id": "arenas_hud_477",
    "category": "arenas_hud",
    "ru": "СУПЕР-ПИЛЮЛЯ 7с! ЕШЬТЕ ПРИЗРАКОВ!",
    "en": "POWER PELLET 7s! EAT THE GHOSTS!"
  },
  {
    "id": "arenas_hud_478",
    "category": "arenas_hud",
    "ru": "СУПЕР-ПИЛЮЛЯ! ОХОТА НА ПРИЗРАКОВ!",
    "en": "POWER PELLET! GHOST HUNT!"
  },
  {
    "id": "arenas_hud_479",
    "category": "arenas_hud",
    "ru": "СУПЕР-СМЭШ! ОГНЕННЫЙ МЯЧ!",
    "en": "SUPER SMASH! FIREBALL!"
  },
  {
    "id": "arenas_hud_480",
    "category": "arenas_hud",
    "ru": "Съешь все точки и пройди 2 лабиринта (Ур. 1/2 и 2/2)",
    "en": "Eat all dots and clear 2 mazes (Lvl 1/2 & 2/2)"
  },
  {
    "id": "arenas_hud_481",
    "category": "arenas_hud",
    "ru": "Сыграть ещё",
    "en": "Play Again"
  },
  {
    "id": "arenas_hud_482",
    "category": "arenas_hud",
    "ru": "Сыграть ещё раз",
    "en": "Play Again"
  },
  {
    "id": "arenas_hud_483",
    "category": "arenas_hud",
    "ru": "Сыграть реванш",
    "en": "Play Rematch"
  },
  {
    "id": "arenas_hud_484",
    "category": "arenas_hud",
    "ru": "СЮРПРИЗ И-И-ГОРЯ: ВБРОШЕН ДОПОЛНИТЕЛЬНЫЙ ШАР!",
    "en": "I-I-GOR SURPRISE: EXTRA BALL DROPPED!"
  },
  {
    "id": "arenas_hud_485",
    "category": "arenas_hud",
    "ru": "ТАБЛИЦА РЕКОРДОВ",
    "en": "LEADERBOARD"
  },
  {
    "id": "arenas_hud_486",
    "category": "arenas_hud",
    "ru": "Так миниатюра выглядит внутри любой игры:",
    "en": "How your thumbnail looks inside every game:"
  },
  {
    "id": "arenas_hud_487",
    "category": "arenas_hud",
    "ru": "Танк 1 (WASD+Пробел)",
    "en": "Tank 1 (WASD+Space)"
  },
  {
    "id": "arenas_hud_488",
    "category": "arenas_hud",
    "ru": "Танк 2 (↑↓←→+Enter)",
    "en": "Tank 2 (Arrows+Enter)"
  },
  {
    "id": "arenas_hud_489",
    "category": "arenas_hud",
    "ru": "ТАНК ПОДБИТ! НОВЫЙ РАУНД",
    "en": "TANK HIT! NEW ROUND"
  },
  {
    "id": "arenas_hud_490",
    "category": "arenas_hud",
    "ru": "ТАНК УНИЧТОЖЕН",
    "en": "TANK DESTROYED"
  },
  {
    "id": "arenas_hud_491",
    "category": "arenas_hud",
    "ru": "Танки 77",
    "en": "Tanks 77"
  },
  {
    "id": "arenas_hud_492",
    "category": "arenas_hud",
    "ru": "Текущий лимит дуэлей: до",
    "en": "Current duel target: first to"
  },
  {
    "id": "arenas_hud_493",
    "category": "arenas_hud",
    "ru": "ТЕРРИТОРИЯ И-И-ГОРЯ ЗАХВАЧЕНА!",
    "en": "I-I-GOR TERRITORY CAPTURED!"
  },
  {
    "id": "arenas_hud_494",
    "category": "arenas_hud",
    "ru": "Тест связи",
    "en": "Test Connection"
  },
  {
    "id": "arenas_hud_495",
    "category": "arenas_hud",
    "ru": "Тест сигнала",
    "en": "Test Signal"
  },
  {
    "id": "arenas_hud_496",
    "category": "arenas_hud",
    "ru": "Тормоз + лёд боссу (5.5с)",
    "en": "Slow-mo + boss freeze (5.5s)"
  },
  {
    "id": "arenas_hud_497",
    "category": "arenas_hud",
    "ru": "Точные условия победы над боссом «И-И-горь» (все 14 игр)",
    "en": "Exact Victory Conditions vs Boss I-I-Gor (All 14 Games)"
  },
  {
    "id": "arenas_hud_498",
    "category": "arenas_hud",
    "ru": "ТРОЙНОЙ ЗАЛП ПО 3 ДОРОЖКАМ!",
    "en": "TRIPLE LANE SALVO!"
  },
  {
    "id": "arenas_hud_499",
    "category": "arenas_hud",
    "ru": "ТРОЙНОЙ ЛАЗЕР!",
    "en": "TRIPLE LASER!"
  },
  {
    "id": "arenas_hud_500",
    "category": "arenas_hud",
    "ru": "ТРОЙНОЙ МЕГА-ЗАЛП!",
    "en": "TRIPLE MEGA SALVO!"
  },
  {
    "id": "arenas_hud_501",
    "category": "arenas_hud",
    "ru": "ТРОЙНОЙ МУЛЬТИ-МЯЧ!",
    "en": "TRIPLE MULTI-BALL!"
  },
  {
    "id": "arenas_hud_502",
    "category": "arenas_hud",
    "ru": "ТРОЙНОЙ ОРБИТАЛЬНЫЙ ВЕЕР!",
    "en": "TRIPLE ORBITAL FAN!"
  },
  {
    "id": "arenas_hud_503",
    "category": "arenas_hud",
    "ru": "ТРОЙНОЙ ТУРБО-ЛАЗЕР НА 8с!",
    "en": "TRIPLE TURBO LASER FOR 8s!"
  },
  {
    "id": "arenas_hud_504",
    "category": "arenas_hud",
    "ru": "ТУННЕЛЬ И-И-ГОРЯ ПОКОРЁН!",
    "en": "I-I-GOR TUNNEL CONQUERED!"
  },
  {
    "id": "arenas_hud_505",
    "category": "arenas_hud",
    "ru": "Турбо-перегрузка плазмы",
    "en": "Plasma Turbo Overload"
  },
  {
    "id": "arenas_hud_506",
    "category": "arenas_hud",
    "ru": "ТУРБО-РАУНД! УСКОРЕНИЕ И БЫСТРЫЙ ФИТИЛЬ!",
    "en": "TURBO ROUND! SPEED UP & FAST FUSE!"
  },
  {
    "id": "arenas_hud_507",
    "category": "arenas_hud",
    "ru": "ТУРБО-РЕЗ x2 СКОРОСТЬ!",
    "en": "TURBO SLICE x2 SPEED!"
  },
  {
    "id": "arenas_hud_508",
    "category": "arenas_hud",
    "ru": "ТУРБО-РЫВОК И-И-ГОРЯ: СКОРОСТЬ РЕЗКО ВЫРОСЛА!",
    "en": "I-I-GOR TURBO SURGE: SPEED SPIKED!"
  },
  {
    "id": "arenas_hud_509",
    "category": "arenas_hud",
    "ru": "ТУРБО-СКОРОСТРЕЛЬНОСТЬ!",
    "en": "TURBO FIRE RATE!"
  },
  {
    "id": "arenas_hud_510",
    "category": "arenas_hud",
    "ru": "ТУРБО-СКОРОСТЬ ТАНКА!",
    "en": "TANK TURBO SPEED!"
  },
  {
    "id": "arenas_hud_511",
    "category": "arenas_hud",
    "ru": "Уведомления браузера отключены в настройках — звуковой сигнал и вспышка экрана продолжат работать.",
    "en": "Browser notifications are blocked — the loud alarm sound and screen flash still work."
  },
  {
    "id": "arenas_hud_512",
    "category": "arenas_hud",
    "ru": "Уведомления заблокированы",
    "en": "Alerts Blocked"
  },
  {
    "id": "arenas_hud_513",
    "category": "arenas_hud",
    "ru": "Уничтожь 2 волны флота (1/2 и 2/2) и не дай им спуститься",
    "en": "Destroy 2 fleet waves (1/2 & 2/2) before they land"
  },
  {
    "id": "arenas_hud_514",
    "category": "arenas_hud",
    "ru": "Управление: мышь / палец или A / D (Игрок 2: ← / →) · Полный экран: F · Пауза: P · Мьют: M",
    "en": "Controls: Mouse / touch or A / D (P2: ← / →) · Fullscreen: F · Pause: P · Mute: M"
  },
  {
    "id": "arenas_hud_515",
    "category": "arenas_hud",
    "ru": "Управление: мышь по полю, касание пальцем или клавиши W / S / ↑ / ↓ · Полный экран: F · Пауза: P · Мьют: M",
    "en": "Controls: Mouse, touch, or W / S / ↑ / ↓ · Fullscreen: F · Pause: P · Mute: M"
  },
  {
    "id": "arenas_hud_516",
    "category": "arenas_hud",
    "ru": "Управление: A / D или ← / → + Пробел / E · Полный экран: F · Пауза: P · Мьют: M",
    "en": "Controls: A / D or ← / → + Space / E · Fullscreen: F · Pause: P · Mute: M"
  },
  {
    "id": "arenas_hud_517",
    "category": "arenas_hud",
    "ru": "Управление: A/D поворот · W тяга · Пробел/E лазер · Shift/H гиперпрыжок · Полный экран: F · Пауза: P",
    "en": "Controls: A/D turn · W thrust · Space/E laser · Shift/H hyperjump · Fullscreen: F · Pause: P"
  },
  {
    "id": "arenas_hud_518",
    "category": "arenas_hud",
    "ru": "Управление: WASD / Стрелки · Бомба: Пробел / E · Полный экран: F · Пауза: P · Мьют: M",
    "en": "Controls: WASD / Arrows · Bomb: Space / E · Fullscreen: F · Pause: P · Mute: M"
  },
  {
    "id": "arenas_hud_519",
    "category": "arenas_hud",
    "ru": "Управление: WASD / Стрелки · Огонь: Пробел / E · Полный экран: F · Пауза: P · Мьют: M",
    "en": "Controls: WASD / Arrows · Fire: Space / E · Fullscreen: F · Pause: P · Mute: M"
  },
  {
    "id": "arenas_hud_520",
    "category": "arenas_hud",
    "ru": "Управление: WASD / Стрелки (2P: WASD и Стрелки) · Полный экран: F · Пауза: P · Мьют: M",
    "en": "Controls: WASD / Arrows (2P: WASD & Arrows) · Fullscreen: F · Pause: P · Mute: M"
  },
  {
    "id": "arenas_hud_521",
    "category": "arenas_hud",
    "ru": "Уровни и скорость ускоряются автоматически по ходу игры",
    "en": "Levels and speed accelerate automatically as you play"
  },
  {
    "id": "arenas_hud_522",
    "category": "arenas_hud",
    "ru": "Ускорение и дуэль",
    "en": "Turbo & Duel"
  },
  {
    "id": "arenas_hud_523",
    "category": "arenas_hud",
    "ru": "Условия побед И-И-горя",
    "en": "I-I-Gor Win Rules"
  },
  {
    "id": "arenas_hud_524",
    "category": "arenas_hud",
    "ru": "Файл слишком большой (максимум 15 МБ).",
    "en": "File is too large (max 15 MB)."
  },
  {
    "id": "arenas_hud_525",
    "category": "arenas_hud",
    "ru": "ФИНТ И-И-ГОРЯ: ЗАПУЩЕН ФАНТОМ-ОБМАНКА!",
    "en": "I-I-GOR TRICK: PHANTOM DECOY LAUNCHED!"
  },
  {
    "id": "arenas_hud_526",
    "category": "arenas_hud",
    "ru": "ФИНТ И-И-ГОРЯ: ПОЯВИЛИСЬ ФАНТОМНЫЕ БОМБЫ-ОБМАНКИ!",
    "en": "I-I-GOR TRICK: PHANTOM DECOY BOMBS SPAWNED!"
  },
  {
    "id": "arenas_hud_527",
    "category": "arenas_hud",
    "ru": "ФИНТ И-И-ГОРЯ: ТЕЛЕПОРТ МЯЧА ЧЕРЕЗ ПОРТАЛ!",
    "en": "I-I-GOR TRICK: PORTAL BALL TELEPORT!"
  },
  {
    "id": "arenas_hud_528",
    "category": "arenas_hud",
    "ru": "ФИНТ! КРУЧЁНАЯ ДУГА!",
    "en": "TRICK! CURVE ARC!"
  },
  {
    "id": "arenas_hud_529",
    "category": "arenas_hud",
    "ru": "Финты 3D-колодца И-И-горя (1–4)",
    "en": "3D Well Tricks vs I-I-Gor (1–4)"
  },
  {
    "id": "arenas_hud_530",
    "category": "arenas_hud",
    "ru": "Финты в туннеле И-И-горя (клавиши 1–4)",
    "en": "3D Tunnel Tricks vs I-I-Gor (Keys 1–4)"
  },
  {
    "id": "arenas_hud_531",
    "category": "arenas_hud",
    "ru": "Финты И-И-горя (1–4)",
    "en": "Tricks vs I-I-Gor (1–4)"
  },
  {
    "id": "arenas_hud_532",
    "category": "arenas_hud",
    "ru": "Финты пинбола И-И-горя (1–4)",
    "en": "Pinball Tricks vs I-I-Gor (1–4)"
  },
  {
    "id": "arenas_hud_533",
    "category": "arenas_hud",
    "ru": "Финты Свет-Кроя И-И-горя (1–4)",
    "en": "Light Cut Tricks vs I-I-Gor (1–4)"
  },
  {
    "id": "arenas_hud_534",
    "category": "arenas_hud",
    "ru": "Финты Трон-полигона И-И-горя (1–4)",
    "en": "Tron Grid Tricks vs I-I-Gor (1–4)"
  },
  {
    "id": "arenas_hud_535",
    "category": "arenas_hud",
    "ru": "ФЛОТ ЗАМОРОЖЕН + ТУРБО-ОГОНЬ!",
    "en": "FLEET FROZEN + TURBO FIRE!"
  },
  {
    "id": "arenas_hud_536",
    "category": "arenas_hud",
    "ru": "Флот и красное НЛО",
    "en": "Fleet & Red UFO"
  },
  {
    "id": "arenas_hud_537",
    "category": "arenas_hud",
    "ru": "ФЛОТ И-И-ГОРЯ УНИЧТОЖЕН!",
    "en": "I-I-GOR FLEET ANNIHILATED!"
  },
  {
    "id": "arenas_hud_538",
    "category": "arenas_hud",
    "ru": "Фон-уведомления ВКЛ",
    "en": "Desktop Alerts ON"
  },
  {
    "id": "arenas_hud_539",
    "category": "arenas_hud",
    "ru": "Фото из Google",
    "en": "Use Google Photo"
  },
  {
    "id": "arenas_hud_540",
    "category": "arenas_hud",
    "ru": "ХА-ХА! ЭТО БЫЛ РОЗЫГРЫШ И-И-ГОРЯ!",
    "en": "HA-HA! I-I-GOR PRANKED YOU!"
  },
  {
    "id": "arenas_hud_541",
    "category": "arenas_hud",
    "ru": "ХВОСТ УКОРОЧЕН И СТЕНЫ ОЧИЩЕНЫ!",
    "en": "TAIL SHORTENED & WALLS CLEARED!"
  },
  {
    "id": "arenas_hud_542",
    "category": "arenas_hud",
    "ru": "Цель / Счётчик",
    "en": "Target / Counter"
  },
  {
    "id": "arenas_hud_543",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: захвати 75% поля на 2 уровнях подряд (Ур. 1/2 и Ур. 2/2) за 4 жизни! Выходи с рамки (WASD / Стрелки), замыкай петлю и жми финты 1–4!",
    "en": "Goal vs I-I-Gor: capture 75% on 2 consecutive levels (Lvl 1/2 & 2/2) with 4 lives! Leave the border (WASD / Arrows), close loops & use 1–4 tricks!"
  },
  {
    "id": "arenas_hud_544",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: набери 12 000 очков за 4 шара! Бей флипперами (A/D, ←/→ или клик по половинам поля), собирай буквы «И-И-Г-О-Р» ради Мультибола x3 и жми финты 1–4!",
    "en": "Goal vs I-I-Gor: score 12,000 pts across 4 balls! Use flippers (A/D, ←/→ or tap sides), spell \"I-I-G-O-R\" for Multiball x3 & use 1–4 tricks!"
  },
  {
    "id": "arenas_hud_545",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: набери 3 500 очков, пока не кончились 4 жизни! Веди ракетку мышью / WASD, зажимай ЛКМ или Пробел для смаза и жми финты 1–4!",
    "en": "Goal vs I-I-Gor: reach 3,500 pts within 4 lives! Steer with mouse / WASD, hold Click or Space to curve-slice, and trigger 1–4 tricks!"
  },
  {
    "id": "arenas_hud_546",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: отрази 4 волны вирусов (уничтожь 56 врагов) за 4 жизни! Веди корабль по ободу мышью / A-D, W — прыжок 180°, Пробел — Супер-Заппер, 1–4 — финты!",
    "en": "Goal vs I-I-Gor: survive 4 virus waves (56 enemies) with 4 lives! Rim-steer with mouse / A-D, W to jump 180°, Space for Super-Zapper, 1–4 tricks!"
  },
  {
    "id": "arenas_hud_547",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: полностью уничтожь 2 волны флота (Волна 1/2 и 2/2) и не дай пришельцам опуститься к бункерам! Используй финты 1–4!",
    "en": "Goal vs I-I-Gor: wipe out 2 fleet waves (Wave 1/2 & 2/2) before aliens reach your bunkers! Use 1–4 tricks!"
  },
  {
    "id": "arenas_hud_548",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: разрушь все кирпичи на 2 уровнях подряд (Ур. 1/2 и Ур. 2/2) за 4 жизни! Лови капсулы бонусов и жми финты 1–4!",
    "en": "Goal vs I-I-Gor: clear all bricks across 2 consecutive levels (Lvl 1/2 & 2/2) with 4 lives! Catch powerups & use 1–4 tricks!"
  },
  {
    "id": "arenas_hud_549",
    "category": "arenas_hud",
    "ru": "Цель победы над И-И-горем: съешь все точки и пройди 2 лабиринта (Ур. 1/2 и Ур. 2/2) за 3 жизни! Глотай угловые супер-пилюли и жми финты 1–4!",
    "en": "Goal vs I-I-Gor: eat all dots across 2 mazes (Lvl 1/2 & 2/2) with 3 lives! Grab corner power pellets & use 1–4 tricks!"
  },
  {
    "id": "arenas_hud_550",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ЗАХВАТИ 75% ПОЛЯ НА 2 УРОВНЯХ (УР. 1/2 И 2/2)!",
    "en": "GOAL VS I-I-GOR: CAPTURE 75% AREA ON 2 LEVELS (LVL 1/2 & 2/2)!"
  },
  {
    "id": "arenas_hud_551",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: НАБЕРИ 12 000 ОЧКОВ (СОБИРАЙ «И-И-Г-О-Р» ДЛЯ x3)!",
    "en": "GOAL VS I-I-GOR: SCORE 12,000 PTS (SPELL \"I-I-G-O-R\" FOR x3)!"
  },
  {
    "id": "arenas_hud_552",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: НАБЕРИ 3 500 ОЧКОВ В 3D-ТУННЕЛЕ (4 ЖИЗНИ)!",
    "en": "GOAL VS I-I-GOR: SCORE 3,500 PTS IN THE 3D TUNNEL (4 LIVES)!"
  },
  {
    "id": "arenas_hud_553",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: ПРОЙДИ 4 ВОЛНЫ (56 ВИРУСОВ) ЗА 4 ЖИЗНИ!",
    "en": "GOAL VS I-I-GOR: SURVIVE 4 WAVES (56 VIRUSES) WITH 4 LIVES!"
  },
  {
    "id": "arenas_hud_554",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: РАЗБЕЙ 2 УРОВНЯ КИРПИЧЕЙ (УР. 1/2 И 2/2) ЗА 4 ЖИЗНИ!",
    "en": "GOAL VS I-I-GOR: CLEAR 2 BRICK LEVELS (LVL 1/2 & 2/2) WITH 4 LIVES!"
  },
  {
    "id": "arenas_hud_555",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: СЪЕШЬ ВСЕ ТОЧКИ В 2 ЛАБИРИНТАХ (УР. 1/2 И 2/2)!",
    "en": "GOAL VS I-I-GOR: EAT ALL DOTS IN 2 MAZES (LVL 1/2 & 2/2)!"
  },
  {
    "id": "arenas_hud_556",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ ПРОТИВ И-И-ГОРЯ: УНИЧТОЖЬ 2 ВОЛНЫ ФЛОТА (ВОЛНА 1/2 И 2/2) ЗА 4 ЖИЗНИ!",
    "en": "GOAL VS I-I-GOR: DESTROY 2 FLEET WAVES (WAVE 1/2 & 2/2) WITH 4 LIVES!"
  },
  {
    "id": "arenas_hud_557",
    "category": "arenas_hud",
    "ru": "Цель: 12 000 очков (4 шара)",
    "en": "Goal: 12,000 pts (4 balls)"
  },
  {
    "id": "arenas_hud_558",
    "category": "arenas_hud",
    "ru": "Цель: 3 500 очков (4 жизни)",
    "en": "Goal: 3,500 pts (4 lives)"
  },
  {
    "id": "arenas_hud_559",
    "category": "arenas_hud",
    "ru": "Цель: 4 волны / 56 врагов (4 жизни)",
    "en": "Goal: 4 waves / 56 viruses (4 lives)"
  },
  {
    "id": "arenas_hud_560",
    "category": "arenas_hud",
    "ru": "Цель: 75% на 2 уровнях (4 жизни)",
    "en": "Goal: 75% across 2 levels (4 lives)"
  },
  {
    "id": "arenas_hud_561",
    "category": "arenas_hud",
    "ru": "Цель: зачистить 3 сектора (3 жизни)",
    "en": "Goal: clear 3 sectors (3 lives)"
  },
  {
    "id": "arenas_hud_562",
    "category": "arenas_hud",
    "ru": "Цель: отразить 2 волны (4 жизни)",
    "en": "Goal: clear 2 fleet waves (4 lives)"
  },
  {
    "id": "arenas_hud_563",
    "category": "arenas_hud",
    "ru": "Цель: пройти 2 лабиринта (3 жизни)",
    "en": "Goal: clear 2 mazes (3 lives)"
  },
  {
    "id": "arenas_hud_564",
    "category": "arenas_hud",
    "ru": "Цель: пройти 2 уровня (4 жизни)",
    "en": "Goal: clear 2 levels (4 lives)"
  },
  {
    "id": "arenas_hud_565",
    "category": "arenas_hud",
    "ru": "Чёрные дыры 1 на 1",
    "en": "1v1 Black Holes"
  },
  {
    "id": "arenas_hud_566",
    "category": "arenas_hud",
    "ru": "ЧИТ И-И-ГОРЯ: ВЕЕР РИКОШЕТНЫХ СНАРЯДОВ!",
    "en": "I-I-GOR CHEAT: RICOCHET SPREAD SHOT!"
  },
  {
    "id": "arenas_hud_567",
    "category": "arenas_hud",
    "ru": "ЧИТ И-И-ГОРЯ: МАССИРОВАННЫЙ ПЛАЗМА-ЗАЛП!",
    "en": "I-I-GOR CHEAT: MASSIVE PLASMA SALVO!"
  },
  {
    "id": "arenas_hud_568",
    "category": "arenas_hud",
    "ru": "ЧИТ И-И-ГОРЯ: МЯЧ МЕРЦАЕТ КАК СТАРЫЙ КИНЕСКОП!",
    "en": "I-I-GOR CHEAT: CRT FLICKER BALL!"
  },
  {
    "id": "arenas_hud_569",
    "category": "arenas_hud",
    "ru": "Что-то пошло не так в аркадном движке",
    "en": "Something went wrong in the arcade engine"
  },
  {
    "id": "arenas_hud_570",
    "category": "arenas_hud",
    "ru": "ШАРЫ В ИГРЕ",
    "en": "BALLS IN PLAY"
  },
  {
    "id": "arenas_hud_571",
    "category": "arenas_hud",
    "ru": "ШИРОКАЯ РАКЕТКА!",
    "en": "WIDE PADDLE!"
  },
  {
    "id": "arenas_hud_572",
    "category": "arenas_hud",
    "ru": "ЩИТ + БУНКЕРЫ ВОССТАНОВЛЕНЫ!",
    "en": "SHIELD + BUNKERS RESTORED!"
  },
  {
    "id": "arenas_hud_573",
    "category": "arenas_hud",
    "ru": "ЩИТ ИГОРЯ ОТБИЛ МЯЧ!",
    "en": "I-I-GOR SHIELD DEFLECTED THE BALL!"
  },
  {
    "id": "arenas_hud_574",
    "category": "arenas_hud",
    "ru": "Щит Игоря:",
    "en": "I-I-Gor Shield:"
  },
  {
    "id": "arenas_hud_575",
    "category": "arenas_hud",
    "ru": "ЩИТ МЕЖДУ ФЛИППЕРАМИ НА 7.5 СЕК!",
    "en": "CENTER FLIPPER SHIELD FOR 7.5s!"
  },
  {
    "id": "arenas_hud_576",
    "category": "arenas_hud",
    "ru": "ЩИТ-ТАРАН! ПРОБИВАЙ ЛЮБЫЕ СТЕНЫ!",
    "en": "RAMMING SHIELD! SMASH ANY WALL!"
  },
  {
    "id": "arenas_hud_577",
    "category": "arenas_hud",
    "ru": "Щит:",
    "en": "Shield:"
  },
  {
    "id": "arenas_hud_578",
    "category": "arenas_hud",
    "ru": "Электрическая неоновая аура, вспышки молний по краям поля и усиленный визуальный удар в режиме И-И-горь.",
    "en": "Electric neon aura, lightning flashes on the arena edges, and amplified visual punch in I-I-Gor mode."
  },
  {
    "id": "arenas_hud_579",
    "category": "arenas_hud",
    "ru": "Энергия копится автоматически и за удачные действия. Клавиши 1–4 активируют щит, усиление, заморозку и супер-удар.",
    "en": "Energy charges automatically and from skilled hits. Keys 1–4 trigger Shield, Boost, Freeze, and Super-Attack."
  },
  {
    "id": "arenas_hud_580",
    "category": "arenas_hud",
    "ru": "ЭНЕРГО-БРОНЯ 6с!",
    "en": "ENERGY ARMOR 6s!"
  },
  {
    "id": "arenas_hud_581",
    "category": "arenas_hud",
    "ru": "ЭНЕРГО-ЩИТ + РЕМОНТ!",
    "en": "ENERGY SHIELD + REPAIR!"
  },
  {
    "id": "arenas_hud_582",
    "category": "arenas_hud",
    "ru": "ЭНЕРГО-ЩИТ ОБОДА НА 6.5 СЕК!",
    "en": "RIM ENERGY SHIELD FOR 6.5s!"
  },
  {
    "id": "arenas_hud_583",
    "category": "arenas_hud",
    "ru": "Эффект активирован!",
    "en": "FX Activated!"
  },
  {
    "id": "arenas_hud_584",
    "category": "arenas_hud",
    "ru": "Эффект отключён",
    "en": "FX Disabled"
  },
  {
    "id": "arenas_hud_585",
    "category": "arenas_hud",
    "ru": "Яблоки и дуэль хвостов",
    "en": "Apples & tail duel"
  },
  {
    "id": "arenas_hud_586",
    "category": "arenas_hud",
    "ru": "A / D или ← / → или клик по половинам поля · Пробел — толчок · Финты 1–4",
    "en": "A / D or ← / → or click screen halves · Space — nudge · Tricks 1–4"
  },
  {
    "id": "arenas_hud_587",
    "category": "arenas_hud",
    "ru": "A/D — поворот · W — тяга · Пробел — лазер · Shift/H — гиперпрыжок · Финты 1–4",
    "en": "A/D — turn · W — thrust · Space — laser · Shift/H — hyperjump · Tricks 1–4"
  },
  {
    "id": "arenas_hud_588",
    "category": "arenas_hud",
    "ru": "A/D или ←/→ · Пробел — лазер · Финты 1–4",
    "en": "A/D or ←/→ · Space — laser · Tricks 1–4"
  },
  {
    "id": "arenas_hud_589",
    "category": "arenas_hud",
    "ru": "Atari 1972",
    "en": "Atari 1972"
  },
  {
    "id": "arenas_hud_590",
    "category": "arenas_hud",
    "ru": "ATARI ARCADE — 14 ЛЕГЕНДАРНЫХ ИГР",
    "en": "ATARI ARCADE — 14 LEGENDARY GAMES"
  },
  {
    "id": "arenas_hud_591",
    "category": "arenas_hud",
    "ru": "FX · ЗОЛОТО",
    "en": "FX · GOLD"
  },
  {
    "id": "arenas_hud_592",
    "category": "arenas_hud",
    "ru": "FX · МОЛНИИ",
    "en": "FX · LIGHTNING"
  },
  {
    "id": "arenas_hud_593",
    "category": "arenas_hud",
    "ru": "FX · ПЛАЗМА",
    "en": "FX · PLASMA"
  },
  {
    "id": "arenas_hud_594",
    "category": "arenas_hud",
    "ru": "FX · VIP-КОРОНА",
    "en": "FX · VIP CROWN"
  },
  {
    "id": "arenas_hud_595",
    "category": "arenas_hud",
    "ru": "Nano Banana 3",
    "en": "Nano Banana 3"
  },
  {
    "id": "arenas_hud_596",
    "category": "arenas_hud",
    "ru": "P1: W A S D · P2: ↑ ↓ ← → · Зажмите Пробел/Shift для усиленного смаза (кручёного удара)!",
    "en": "P1: WASD · P2: ↑ ↓ ← → · Hold Space/Shift for a powered curve slice!"
  },
  {
    "id": "arenas_hud_597",
    "category": "arenas_hud",
    "ru": "P1: W/S + A/D + Пробел · P2: ↑/↓ + ←/→ + Enter",
    "en": "P1: W/S + A/D + Space · P2: ↑/↓ + ←/→ + Enter"
  },
  {
    "id": "arenas_hud_598",
    "category": "arenas_hud",
    "ru": "P1: WASD + Пробел (прыжок) · P2: Стрелки + Enter (прыжок)",
    "en": "P1: WASD + Space (jump) · P2: Arrows + Enter (jump)"
  },
  {
    "id": "arenas_hud_599",
    "category": "arenas_hud",
    "ru": "W / S — сдвиг по орбите · Мышь / тап — прицел с грави-дугой и выстрел!",
    "en": "W / S — shift orbit · Mouse / tap — aim gravity arc & fire!"
  },
  {
    "id": "arenas_hud_600",
    "category": "arenas_hud",
    "ru": "W/S — орбита · Мышь / A-D — прицел · Клик / Пробел — торпеда · Финты 1–4",
    "en": "W/S — orbit · Mouse / A-D — aim · Click / Space — torpedo · Tricks 1–4"
  },
  {
    "id": "arenas_hud_601",
    "category": "arenas_hud",
    "ru": "WASD — движение · Пробел — бомба · Финты 1–4",
    "en": "WASD — move · Space — bomb · Tricks 1–4"
  },
  {
    "id": "arenas_hud_602",
    "category": "arenas_hud",
    "ru": "WASD — движение · Пробел — выстрел · Финты 1–4",
    "en": "WASD — move · Space — fire · Tricks 1–4"
  },
  {
    "id": "arenas_hud_603",
    "category": "arenas_hud",
    "ru": "WASD / Стрелки · Пробел — прыжок через след · Финты 1–4",
    "en": "WASD / Arrows · Space — jump laser trail · Tricks 1–4"
  },
  {
    "id": "arenas_hud_604",
    "category": "arenas_hud",
    "ru": "WASD / Стрелки · Супер-пилюли для охоты на призраков · Финты 1–4",
    "en": "WASD / Arrows · Power pellets to hunt ghosts · Tricks 1–4"
  },
  {
    "id": "arenas_hud_605",
    "category": "arenas_hud",
    "ru": "WASD / Стрелки · Финты 1–4",
    "en": "WASD / Arrows · Tricks 1–4"
  },
  {
    "id": "arenas_hud_606",
    "category": "arenas_hud",
    "ru": "WASD / Стрелки или свайп — выходи с рамки и замыкай контур, чтобы отрезать территорию!",
    "en": "WASD / Arrows or swipe — leave the border and close a loop to claim territory!"
  },
  {
    "id": "arenas_hud_607",
    "category": "arenas_hud",
    "ru": "WASD / Стрелки или свайп — поворот · Пробел / тап — прыжок через лазерные стены!",
    "en": "WASD / Arrows or swipe — turn · Space / tap — jump over laser walls!"
  },
  {
    "id": "arenas_hud_608",
    "category": "arenas_hud",
    "ru": "WASD / Стрелки или свайп — раскрой поля · Финты 1–4",
    "en": "WASD / Arrows or swipe — slice grid · Tricks 1–4"
  },
  {
    "id": "online_lobby_001",
    "category": "online_lobby",
    "ru": "· Банк матча:",
    "en": "· Match Pot:"
  },
  {
    "id": "online_lobby_002",
    "category": "online_lobby",
    "ru": "· Без ставки",
    "en": "· No Stake"
  },
  {
    "id": "online_lobby_003",
    "category": "online_lobby",
    "ru": "· Дружеский матч",
    "en": "· Friendly Match"
  },
  {
    "id": "online_lobby_004",
    "category": "online_lobby",
    "ru": "(стол",
    "en": "(table"
  },
  {
    "id": "online_lobby_005",
    "category": "online_lobby",
    "ru": "). Онлайн-лобби, дуэли 1 на 1 и таблица рекордов работают напрямую через Firebase Firestore без отдельного Node-сервера.",
    "en": "). Online lobby, 1v1 duels, and leaderboard run directly via Firebase Firestore with no separate Node server."
  },
  {
    "id": "online_lobby_006",
    "category": "online_lobby",
    "ru": "6 авторских хитов И-И-горя + 8 классических хитов Atari с поддержкой 1P, И-И-горь, 2P и Онлайн 1 на 1.",
    "en": "6 I-I-Gor Originals + 8 Atari Classics supporting 1P, Boss I-I-Gor, Local 2P, and Online 1v1."
  },
  {
    "id": "online_lobby_007",
    "category": "online_lobby",
    "ru": "Аватарка обновлена — теперь она видна во всех 14 играх и рейтинге!",
    "en": "Avatar updated — now visible across all 14 games & the leaderboard!"
  },
  {
    "id": "online_lobby_008",
    "category": "online_lobby",
    "ru": "Аркадный соперник",
    "en": "Arcade Rival"
  },
  {
    "id": "online_lobby_009",
    "category": "online_lobby",
    "ru": "Банк матча:",
    "en": "Match Pot:"
  },
  {
    "id": "online_lobby_010",
    "category": "online_lobby",
    "ru": "Без кодов и паролей: выберите любого соперника, посмотрите его игру и ставку — и нажмите «Играть»!",
    "en": "Zero room codes or passwords: pick any rival, check their game & stake, and click Play!"
  },
  {
    "id": "online_lobby_011",
    "category": "online_lobby",
    "ru": "без ставки",
    "en": "no stake"
  },
  {
    "id": "online_lobby_012",
    "category": "online_lobby",
    "ru": "Без ставки",
    "en": "No Stake"
  },
  {
    "id": "online_lobby_013",
    "category": "online_lobby",
    "ru": "В «Гипер-Сквош 3D» добавлен плавный разгон как в Пинг-Понге, видимая виртуальная ракетка соперника в глубине туннеля и тумблер «Полёт: ВКЛ / ВЫКЛ».",
    "en": "Added smooth Pong-like acceleration to Hyper-Squash 3D, a visible rival paddle deep in the tunnel, and a \"Tunnel Flight: ON / OFF\" toggle."
  },
  {
    "id": "online_lobby_014",
    "category": "online_lobby",
    "ru": "В лобби",
    "en": "In Lobby"
  },
  {
    "id": "online_lobby_015",
    "category": "online_lobby",
    "ru": "В списке публикуются только ваш игровой ник, аватарка, выбранная игра и ставка. Почта Google, реальное имя и IP-адрес скрыты. В любой момент можно удалить профиль одной кнопкой по правилам GDPR.",
    "en": "Only your callsign, avatar, chosen game, and stake appear in the list. Your Google email, real name, and IP remain private. Delete your online profile in 1 click anytime (GDPR)."
  },
  {
    "id": "online_lobby_016",
    "category": "online_lobby",
    "ru": "Вас вызвали в онлайн-игру!",
    "en": "Incoming Online Duel Challenge!"
  },
  {
    "id": "online_lobby_017",
    "category": "online_lobby",
    "ru": "Ваш профиль в рейтинге бабла",
    "en": "Your Rich List Profile"
  },
  {
    "id": "online_lobby_018",
    "category": "online_lobby",
    "ru": "Ваша аватарка видна в шапке, в рейтинге бабла и прямо на арене во всех 14 играх!",
    "en": "Your avatar appears in the header, Rich List, and live inside all 14 games!"
  },
  {
    "id": "online_lobby_019",
    "category": "online_lobby",
    "ru": "Ваша миниатюра автоматически отображается в рейтинге бабла, в онлайне и во всех 14 играх!",
    "en": "Your thumbnail automatically appears in the Rich List, Online Lobby, and all 14 games!"
  },
  {
    "id": "online_lobby_020",
    "category": "online_lobby",
    "ru": "Ваша ставка:",
    "en": "Your Stake:"
  },
  {
    "id": "online_lobby_021",
    "category": "online_lobby",
    "ru": "Вернуться в онлайн-зал",
    "en": "Back to Online Lobby"
  },
  {
    "id": "online_lobby_022",
    "category": "online_lobby",
    "ru": "Войдите через Google, чтобы увидеть богачей со всего сервера",
    "en": "Sign in with Google to view the server-wide Rich List"
  },
  {
    "id": "online_lobby_023",
    "category": "online_lobby",
    "ru": "Войти в онлайн",
    "en": "Enter Online"
  },
  {
    "id": "online_lobby_024",
    "category": "online_lobby",
    "ru": "Войти и открыть общий рейтинг",
    "en": "Sign in to open Global Rankings"
  },
  {
    "id": "online_lobby_025",
    "category": "online_lobby",
    "ru": "Войти через Google и открыть онлайн-список",
    "en": "Sign in with Google to enter Online Lobby"
  },
  {
    "id": "online_lobby_026",
    "category": "online_lobby",
    "ru": "Войти через Google и открыть рейтинг",
    "en": "Sign in with Google to view Rankings"
  },
  {
    "id": "online_lobby_027",
    "category": "online_lobby",
    "ru": "Все ваши онлайн-данные (профиль, рекорды, заявки) удалены по GDPR.",
    "en": "All your online data (profile, scores, slots) has been erased per GDPR."
  },
  {
    "id": "online_lobby_028",
    "category": "online_lobby",
    "ru": "Вход в список игроков: GDPR и Антиспам",
    "en": "Lobby Entry: GDPR & Anti-Spam"
  },
  {
    "id": "online_lobby_029",
    "category": "online_lobby",
    "ru": "Вы вышли из аккаунта. Войдите через Google, чтобы открыть общий рейтинг игроков, балансы токенов и таблицу побед.",
    "en": "You are signed out. Sign in with Google to view the global leaderboard, token balances, and win records."
  },
  {
    "id": "online_lobby_030",
    "category": "online_lobby",
    "ru": "Выберите сумму ставки — мы проведём живую симуляцию онлайн-дуэли 1 на 1 против соперника, покажем списание токенов при проигрыше и проверим механику пополнения",
    "en": "Pick a stake — we will run a live 1v1 online duel loss simulation, show token deduction, and preview top-up flow"
  },
  {
    "id": "online_lobby_031",
    "category": "online_lobby",
    "ru": "Вызов отправлен игроку! Как только он нажмёт «Принять», матч сразу начнётся.",
    "en": "Challenge sent! As soon as they click Accept, the match starts immediately."
  },
  {
    "id": "online_lobby_032",
    "category": "online_lobby",
    "ru": "ВЫЗОВ ПРИНЯТ! В БОЙ!",
    "en": "CHALLENGE ACCEPTED! FIGHT!"
  },
  {
    "id": "online_lobby_033",
    "category": "online_lobby",
    "ru": "ВЫЗОВ ПРИНЯТ! МАТЧ НАЧИНАЕТСЯ!",
    "en": "CHALLENGE ACCEPTED! MATCH STARTING!"
  },
  {
    "id": "online_lobby_034",
    "category": "online_lobby",
    "ru": "Добавлена вкладка «Рейтинг 🪙» с подиумом Топ-3, сортировкой по баблу (токенам), рейтингу и победам над И-И-горем, а также живым пересчётом ранга.",
    "en": "Added Rich List 🪙 tab with Top-3 podium, sorting by tokens, rating, and I-I-Gor wins, plus live rank recalculation."
  },
  {
    "id": "online_lobby_035",
    "category": "online_lobby",
    "ru": "Дружеский матч",
    "en": "Friendly Match"
  },
  {
    "id": "online_lobby_036",
    "category": "online_lobby",
    "ru": "Дуэль на двоих: Игрок 1 (WASD) против Игрока 2 (Стрелки). Подрезайте соперника! С каждым яблоком скорость растёт!",
    "en": "2P Duel: Player 1 (WASD) vs Player 2 (Arrows). Cut off your rival! Speed climbs with every apple!"
  },
  {
    "id": "online_lobby_037",
    "category": "online_lobby",
    "ru": "Ждёт соперника",
    "en": "Waiting for Rival"
  },
  {
    "id": "online_lobby_038",
    "category": "online_lobby",
    "ru": "Запустить онлайн-симуляцию проигрыша (−",
    "en": "Start Online Loss Simulation (−"
  },
  {
    "id": "online_lobby_039",
    "category": "online_lobby",
    "ru": "Запущен онлайн-мультиплеер на Firebase Firestore с приглашениями, ставками в токенах и анти-спам защитой.",
    "en": "Launched Firebase Firestore online multiplayer with instant challenges, token wagers, and anti-spam protection."
  },
  {
    "id": "online_lobby_040",
    "category": "online_lobby",
    "ru": "И-И-горь Originals · Рейтинг, Аватарки и Документация",
    "en": "I-I-Gor Originals · Rich List, Avatars & Docs"
  },
  {
    "id": "online_lobby_041",
    "category": "online_lobby",
    "ru": "ИГРОК 1 ПОДРЕЗАЛ СОПЕРНИКА!",
    "en": "PLAYER 1 CUT OFF RIVAL!"
  },
  {
    "id": "online_lobby_042",
    "category": "online_lobby",
    "ru": "ИГРОК 2 ПОДРЕЗАЛ СОПЕРНИКА!",
    "en": "PLAYER 2 CUT OFF RIVAL!"
  },
  {
    "id": "online_lobby_043",
    "category": "online_lobby",
    "ru": "Игрок уже начал другой матч или снял заявку. Выберите другого соперника!",
    "en": "That player already started another match or canceled. Pick another rival!"
  },
  {
    "id": "online_lobby_044",
    "category": "online_lobby",
    "ru": "Игроков в рейтинге:",
    "en": "Ranked Players:"
  },
  {
    "id": "online_lobby_045",
    "category": "online_lobby",
    "ru": "Классика + Онлайн",
    "en": "Classic + Online"
  },
  {
    "id": "online_lobby_046",
    "category": "online_lobby",
    "ru": "Кручёная подача от соперника — 1 : 2!",
    "en": "Curved serve from rival — 1 : 2!"
  },
  {
    "id": "online_lobby_047",
    "category": "online_lobby",
    "ru": "кто онлайн",
    "en": "who is online"
  },
  {
    "id": "online_lobby_048",
    "category": "online_lobby",
    "ru": "ЛАСТИК СТЁР ПОЛОВИНУ СТЕН СОПЕРНИКА! +150",
    "en": "ERASER WIPED HALF OF RIVAL WALLS! +150"
  },
  {
    "id": "online_lobby_049",
    "category": "online_lobby",
    "ru": "Легенда 1972 + Онлайн",
    "en": "1972 Legend + Online"
  },
  {
    "id": "online_lobby_050",
    "category": "online_lobby",
    "ru": "МАТЧ-ПОИНТ соперника — 2 : 4!",
    "en": "Opponent MATCH POINT — 2 : 4!"
  },
  {
    "id": "online_lobby_051",
    "category": "online_lobby",
    "ru": "Миниатюры аватарок видны в HUD всех 14 игр (включая Fullscreen), в онлайн-лобби, таблице рейтинга и шапке.",
    "en": "Avatar thumbnails appear in the HUD of all 14 games (including Fullscreen), Online Lobby, Rich List, and header."
  },
  {
    "id": "online_lobby_052",
    "category": "online_lobby",
    "ru": "Не удалось сохранить позывной. Проверьте соединение с сетью.",
    "en": "Could not save callsign. Check your network connection."
  },
  {
    "id": "online_lobby_053",
    "category": "online_lobby",
    "ru": "Неоновая гонка на выживание от И-И-горя! Оставляй лазерный след, загоняй соперника в ловушку и жми Пробел, чтобы перепрыгивать через стены!",
    "en": "I-I-Gor's neon survival race! Leave a laser trail, box in your rival, and press Space to jump over walls!"
  },
  {
    "id": "online_lobby_054",
    "category": "online_lobby",
    "ru": "ОГНЕННЫЙ УДАР! 2 : 5 — ПОРАЖЕНИЕ В ОНЛАЙНЕ!",
    "en": "FIRE SHOT! 2 : 5 — ONLINE DEFEAT!"
  },
  {
    "id": "online_lobby_055",
    "category": "online_lobby",
    "ru": "Онлайн",
    "en": "Online"
  },
  {
    "id": "online_lobby_056",
    "category": "online_lobby",
    "ru": "Онлайн 1 на 1",
    "en": "Online 1v1"
  },
  {
    "id": "online_lobby_057",
    "category": "online_lobby",
    "ru": "ОНЛАЙН 1 НА 1",
    "en": "ONLINE 1V1"
  },
  {
    "id": "online_lobby_058",
    "category": "online_lobby",
    "ru": "Онлайн 1 на 1, жетоны 🪙, спецэффекты И-И-горя и 3 визуальные темы",
    "en": "Online 1v1, Tokens 🪙, I-I-Gor FX Shop & 3 Visual Themes"
  },
  {
    "id": "online_lobby_059",
    "category": "online_lobby",
    "ru": "Онлайн-дуэль началась! Идёт синхронизация ракеток...",
    "en": "Online duel started! Syncing paddles..."
  },
  {
    "id": "online_lobby_060",
    "category": "online_lobby",
    "ru": "Онлайн-симуляция проигрыша на ставку",
    "en": "Online Wager Loss Simulation"
  },
  {
    "id": "online_lobby_061",
    "category": "online_lobby",
    "ru": "Онлайн-список игроков · Без кодов",
    "en": "Live Online Player List · Zero Codes"
  },
  {
    "id": "online_lobby_062",
    "category": "online_lobby",
    "ru": "Операций пока нет — сыграйте на ставку или пополните баланс.",
    "en": "No transactions yet — play a wager match or top up your balance."
  },
  {
    "id": "online_lobby_063",
    "category": "online_lobby",
    "ru": "По рейтингу",
    "en": "By Rating"
  },
  {
    "id": "online_lobby_064",
    "category": "online_lobby",
    "ru": "Подключение к онлайн-залу...",
    "en": "Connecting to online hall..."
  },
  {
    "id": "online_lobby_065",
    "category": "online_lobby",
    "ru": "Подтвердите GDPR и антиспам, чтобы войти в живой список игроков",
    "en": "Confirm GDPR & anti-spam to join the live player lobby"
  },
  {
    "id": "online_lobby_066",
    "category": "online_lobby",
    "ru": "ПОРАЖЕНИЕ В ОНЛАЙНЕ (2 : 5)",
    "en": "ONLINE DEFEAT (2 : 5)"
  },
  {
    "id": "online_lobby_067",
    "category": "online_lobby",
    "ru": "Посмотрите, как списывается ставка при проигрыше в онлайн-дуэли 1 на 1.",
    "en": "Preview how a token stake is deducted when losing an online 1v1 duel."
  },
  {
    "id": "online_lobby_068",
    "category": "online_lobby",
    "ru": "при принятии вызова сработает громкий звук, голос, вспышка экрана и автопереход на арену.",
    "en": "when accepted, plays loud arcade alarm, radio voice, screen flash & switches to the arena."
  },
  {
    "id": "online_lobby_069",
    "category": "online_lobby",
    "ru": "Размер ставки на кон:",
    "en": "Wager Stake:"
  },
  {
    "id": "online_lobby_070",
    "category": "online_lobby",
    "ru": "разрешаю показывать в списке игроков только мой позывной, выбранную игру, размер ставки и статистику побед. Мой email не виден другим игрокам; я могу удалить все данные в 1 клик.",
    "en": "I allow showing only my callsign, chosen game, stake, and win stats in the lobby. My email stays private; I can erase all data in 1 click."
  },
  {
    "id": "online_lobby_071",
    "category": "online_lobby",
    "ru": "Рейтинг",
    "en": "Rankings"
  },
  {
    "id": "online_lobby_072",
    "category": "online_lobby",
    "ru": "Рейтинг 🪙",
    "en": "Rich List 🪙"
  },
  {
    "id": "online_lobby_073",
    "category": "online_lobby",
    "ru": "Рейтинг богачей 🪙 и система аватарок во всех 14 играх",
    "en": "Rich List Leaderboard 🪙 & Custom Avatars Across All 14 Games"
  },
  {
    "id": "online_lobby_074",
    "category": "online_lobby",
    "ru": "Рейтинг игроков скрыт",
    "en": "Leaderboard Hidden"
  },
  {
    "id": "online_lobby_075",
    "category": "online_lobby",
    "ru": "Своя ставка",
    "en": "Custom Stake"
  },
  {
    "id": "online_lobby_076",
    "category": "online_lobby",
    "ru": "Сигнал вызова наготове:",
    "en": "Match Signal Armed:"
  },
  {
    "id": "online_lobby_077",
    "category": "online_lobby",
    "ru": "Симуляция проигрыша на ставку",
    "en": "Online Wager Loss Simulator"
  },
  {
    "id": "online_lobby_078",
    "category": "online_lobby",
    "ru": "сколько поставил токенов",
    "en": "how many tokens they wagered"
  },
  {
    "id": "online_lobby_079",
    "category": "online_lobby",
    "ru": "Собирайте зелёные и золотые яблоки, подрезайте змею-соперника! Голубая сфера замедляет темп, а каждое яблоко ускоряет игру.",
    "en": "Eat green & golden apples, cut off the rival snake! Blue orb slows pace while each apple speeds up play."
  },
  {
    "id": "online_lobby_080",
    "category": "online_lobby",
    "ru": "Согласие GDPR:",
    "en": "GDPR Consent:"
  },
  {
    "id": "online_lobby_081",
    "category": "online_lobby",
    "ru": "Соперник",
    "en": "Opponent"
  },
  {
    "id": "online_lobby_082",
    "category": "online_lobby",
    "ru": "СОПЕРНИК ЗАКРУТИЛ ТОРПЕДУ В ТЕБЯ!",
    "en": "RIVAL CURVED A TORPEDO INTO YOU!"
  },
  {
    "id": "online_lobby_083",
    "category": "online_lobby",
    "ru": "Соперник открыл счёт мощным ударом в угол!",
    "en": "Opponent opens the score with a corner blast!"
  },
  {
    "id": "online_lobby_084",
    "category": "online_lobby",
    "ru": "СОПЕРНИК ПЕРЕХВАТИЛ ВАС!",
    "en": "RIVAL INTERCEPTED YOU!"
  },
  {
    "id": "online_lobby_085",
    "category": "online_lobby",
    "ru": "Соперник перехватывает инициативу — 2 : 3!",
    "en": "Opponent takes the lead — 2 : 3!"
  },
  {
    "id": "online_lobby_086",
    "category": "online_lobby",
    "ru": "Соперник принял вашу ставку!",
    "en": "Opponent accepted your wager!"
  },
  {
    "id": "online_lobby_087",
    "category": "online_lobby",
    "ru": "СОПЕРНИК-72",
    "en": "RIVAL-72"
  },
  {
    "id": "online_lobby_088",
    "category": "online_lobby",
    "ru": "Ставка",
    "en": "Stake"
  },
  {
    "id": "online_lobby_089",
    "category": "online_lobby",
    "ru": "Ставка на кон",
    "en": "Wager Stake"
  },
  {
    "id": "online_lobby_090",
    "category": "online_lobby",
    "ru": "Ставка на кон (🪙)",
    "en": "Match Stake (🪙)"
  },
  {
    "id": "online_lobby_091",
    "category": "online_lobby",
    "ru": "Ставьте бомбы Пробелом, собирайте бонусы из ящиков (+Бомба, +Пламя, +Скорость) и взорвите соперников!",
    "en": "Drop bombs with Space, grab crate powerups (+Bomb, +Flame, +Speed), and blast rivals!"
  },
  {
    "id": "online_lobby_092",
    "category": "online_lobby",
    "ru": "Стартовый бонус: 10 000 🪙. Пополните пакет, сыграйте на ставку или купите спецэффект И-И-горя!",
    "en": "Starting bonus: 10,000 🪙. Top up, play a wager match, or unlock Boss I-I-Gor FX!"
  },
  {
    "id": "online_lobby_093",
    "category": "online_lobby",
    "ru": "Стол",
    "en": "Table"
  },
  {
    "id": "online_lobby_094",
    "category": "online_lobby",
    "ru": "Таблица рейтинга · У кого сколько бабла",
    "en": "Rich List Leaderboard · Top Token Holders"
  },
  {
    "id": "online_lobby_095",
    "category": "online_lobby",
    "ru": "Танк 1: W A S D + Пробел (выстрел) · Танк 2: Стрелки + Enter. Разрушайте кирпичные стены и победите соперника!",
    "en": "Tank 1: WASD + Space (fire) · Tank 2: Arrows + Enter. Smash brick walls and defeat your rival!"
  },
  {
    "id": "online_lobby_096",
    "category": "online_lobby",
    "ru": "ТЕСТ СИГНАЛА — ВЫЗОВ ПРИНЯТ!",
    "en": "SIGNAL TEST — CHALLENGE ACCEPTED!"
  },
  {
    "id": "online_lobby_097",
    "category": "online_lobby",
    "ru": "ТЕСТ СИГНАЛА: ВЫЗОВ ПРИНЯТ!",
    "en": "SIGNAL TEST: CHALLENGE ACCEPTED!"
  },
  {
    "id": "online_lobby_098",
    "category": "online_lobby",
    "ru": "ТОЛЧОК СТОЛА!",
    "en": "TABLE NUDGE!"
  },
  {
    "id": "online_lobby_099",
    "category": "online_lobby",
    "ru": "Удалить все мои данные (GDPR)",
    "en": "Erase All My Data (GDPR)"
  },
  {
    "id": "online_lobby_100",
    "category": "online_lobby",
    "ru": "Удалить мои данные (GDPR)",
    "en": "Erase My Data (GDPR)"
  },
  {
    "id": "online_lobby_101",
    "category": "online_lobby",
    "ru": "Укажите игру и ставку — вы появитесь в списке ниже. Любой игрок сможет нажать на вас и сразу начать игру без кодов!",
    "en": "Pick a game and stake — you appear in the list below. Any player can click you to start a match instantly with zero codes!"
  },
  {
    "id": "online_lobby_102",
    "category": "online_lobby",
    "ru": "Фоновые уведомления включены — вы точно не пропустите принятый вызов!",
    "en": "Desktop alerts enabled — you will never miss an accepted challenge!"
  },
  {
    "id": "online_lobby_103",
    "category": "online_lobby",
    "ru": "Я согласен на публикацию только моего ника, аватарки, выбранной игры и ставки (без почты и IP).",
    "en": "I agree to publish only my callsign, avatar, game choice, and stake (no email or IP)."
  },
  {
    "id": "online_lobby_104",
    "category": "online_lobby",
    "ru": "A / ← и D / → (или тап по левой/правой половине стола) — флипперы · Пробел — толчок",
    "en": "A / ← & D / → (or tap left/right half) — flippers · Space — table nudge"
  },
  {
    "id": "online_lobby_105",
    "category": "online_lobby",
    "ru": "GDPR и антиспам подтверждены — вы в списке игроков!",
    "en": "GDPR & anti-spam confirmed — you are live in the lobby!"
  },
  {
    "id": "online_lobby_106",
    "category": "online_lobby",
    "ru": "GDPR и защита от спама",
    "en": "GDPR & Anti-Spam Protection"
  },
  {
    "id": "online_lobby_107",
    "category": "online_lobby",
    "ru": "GDPR-защита активна (email скрыт) · Антиспам-фильтр включён",
    "en": "GDPR active (email hidden) · Anti-spam filter enabled"
  },
  {
    "id": "online_lobby_108",
    "category": "online_lobby",
    "ru": "P1 (низ): A / D · P2 (верх): ← / → · Пробел — толчок стола",
    "en": "P1 (bottom): A / D · P2 (top): ← / → · Space — nudge table"
  },
  {
    "id": "online_lobby_109",
    "category": "online_lobby",
    "ru": "P1: W A S D + Пробел (прыжок) · P2: Стрелки + Enter (прыжок). Подрежь соперника своим лазерным следом и перепрыгивай чужие стены!",
    "en": "P1: WASD + Space (jump) · P2: Arrows + Enter (jump). Cut off your rival with your laser trail and jump walls!"
  },
  {
    "id": "online_lobby_110",
    "category": "online_lobby",
    "ru": "P1: WASD · P2: Стрелки — вырезайте куски поля быстрее соперника!",
    "en": "P1: WASD · P2: Arrows — slice territory faster than your rival!"
  },
  {
    "id": "token_shop_001",
    "category": "token_shop",
    "ru": "1. Выберите пакет токенов",
    "en": "1. Choose a Token Pack"
  },
  {
    "id": "token_shop_002",
    "category": "token_shop",
    "ru": "2. Способ оплаты",
    "en": "2. Payment Method"
  },
  {
    "id": "token_shop_003",
    "category": "token_shop",
    "ru": "20 игр бесплатно, затем оплата жетона по QR-коду",
    "en": "20 free games, then QR token paywall prank"
  },
  {
    "id": "token_shop_004",
    "category": "token_shop",
    "ru": "АКТИВНЫЕ СПЕЦЭФФЕКТЫ И-И-ГОРЯ:",
    "en": "ACTIVE I-I-GOR FX:"
  },
  {
    "id": "token_shop_005",
    "category": "token_shop",
    "ru": "Аркадный демо-чекаут: виртуальные токены зачисляются сразу без реального списания с карты.",
    "en": "Arcade demo checkout: virtual tokens are credited instantly with zero real card charge."
  },
  {
    "id": "token_shop_006",
    "category": "token_shop",
    "ru": "Бабло (Токены)",
    "en": "Tokens (Bank)"
  },
  {
    "id": "token_shop_007",
    "category": "token_shop",
    "ru": "Базовый курс: $10 = 10к токенов",
    "en": "Base rate: $10 = 10k tokens"
  },
  {
    "id": "token_shop_008",
    "category": "token_shop",
    "ru": "Баланс после пополнения",
    "en": "Balance after top-up"
  },
  {
    "id": "token_shop_009",
    "category": "token_shop",
    "ru": "Ваш баланс токенов",
    "en": "Your Token Balance"
  },
  {
    "id": "token_shop_010",
    "category": "token_shop",
    "ru": "Ваш банк токенов (старт 10 000 🪙, докупка $10 = 10к)",
    "en": "Your token bank (10,000 🪙 start, top-up $10 = 10k)"
  },
  {
    "id": "token_shop_011",
    "category": "token_shop",
    "ru": "Все токены проиграны (0 🪙)! Чтобы снова ставить на кон, докупите пакет $10 = 10 000 токенов.",
    "en": "Out of tokens (0 🪙)! Top up a $10 = 10,000 token pack to wager again."
  },
  {
    "id": "token_shop_012",
    "category": "token_shop",
    "ru": "Вы попались на аркадный пранк босса И-И-горя! Никакой оплаты по QR-коду нет — все 8 игр Atari и все 5 дизайнов Nano Banana 3 полностью бесплатны!",
    "en": "You fell for Boss I-I-Gor arcade prank! There is zero QR payment — all 14 Atari games and all 5 Nano Banana 3 themes are 100% free!"
  },
  {
    "id": "token_shop_013",
    "category": "token_shop",
    "ru": "Демо-пополнение баланса для ставок 1 на 1 и покупки спецэффектов.",
    "en": "Demo token top-up for 1v1 wagers and Boss I-I-Gor visual FX."
  },
  {
    "id": "token_shop_014",
    "category": "token_shop",
    "ru": "Добавлены темы «Atari 1972», «Супер Модерн» и «Nano Banana 3», плюс магазин спецэффектов для режима Босса И-И-горя.",
    "en": "Added Atari 1972, Super Modern, and Nano Banana 3 visual themes plus the Boss I-I-Gor FX Shop."
  },
  {
    "id": "token_shop_015",
    "category": "token_shop",
    "ru": "Докупить 10 000 токенов ($10)",
    "en": "Top Up 10,000 Tokens ($10)"
  },
  {
    "id": "token_shop_016",
    "category": "token_shop",
    "ru": "Докупить спецэффекты (",
    "en": "Unlock Boss FX ("
  },
  {
    "id": "token_shop_017",
    "category": "token_shop",
    "ru": "Закрыть симуляцию",
    "en": "Close Simulation"
  },
  {
    "id": "token_shop_018",
    "category": "token_shop",
    "ru": "Запустить симуляцию",
    "en": "Run Simulation"
  },
  {
    "id": "token_shop_019",
    "category": "token_shop",
    "ru": "К оплате (",
    "en": "Due ("
  },
  {
    "id": "token_shop_020",
    "category": "token_shop",
    "ru": "Красная плазменная пульсация, турбо-сигнал при запуске боя и спецэффект перегрузки энергии.",
    "en": "Red plasma pulse, turbo battle alert, and energy overload visual effect."
  },
  {
    "id": "token_shop_021",
    "category": "token_shop",
    "ru": "Купить токены ($10 = 10к)",
    "en": "Buy Tokens ($10 = 10k)"
  },
  {
    "id": "token_shop_022",
    "category": "token_shop",
    "ru": "Магазин токенов и спецэффектов",
    "en": "Token Bank & Boss FX Shop"
  },
  {
    "id": "token_shop_023",
    "category": "token_shop",
    "ru": "Никаких реальных оплат нет — все 14 игр абсолютно бесплатны и открыты безлимитно!",
    "en": "Zero real payments — all 14 arcade games are 100% free with unlimited play!"
  },
  {
    "id": "token_shop_024",
    "category": "token_shop",
    "ru": "ОПЛАТА НЕ ПРОШЛА :)",
    "en": "PAYMENT DECLINED :)"
  },
  {
    "id": "token_shop_025",
    "category": "token_shop",
    "ru": "Перейти по QR-коду (Оплатить)",
    "en": "Pay via QR Code"
  },
  {
    "id": "token_shop_026",
    "category": "token_shop",
    "ru": "Повторить симуляцию",
    "en": "Run Again"
  },
  {
    "id": "token_shop_027",
    "category": "token_shop",
    "ru": "Покупайте спецэффекты за свои игровые токены — они украшают и усиливают ваши бои в режиме",
    "en": "Unlock visual FX with your tokens — customize & supercharge your battles in"
  },
  {
    "id": "token_shop_028",
    "category": "token_shop",
    "ru": "Покупка токенов ($10 = 10к)",
    "en": "Buy Tokens ($10 = 10k)"
  },
  {
    "id": "token_shop_029",
    "category": "token_shop",
    "ru": "Покупка токенов и спецэффекты И-И-горя",
    "en": "Token Shop & I-I-Gor Visual FX"
  },
  {
    "id": "token_shop_030",
    "category": "token_shop",
    "ru": "Пополнение токенов",
    "en": "Top Up Tokens"
  },
  {
    "id": "token_shop_031",
    "category": "token_shop",
    "ru": "Пополнить на $10",
    "en": "Pay $10 Now"
  },
  {
    "id": "token_shop_032",
    "category": "token_shop",
    "ru": "Симуляция завершена",
    "en": "Simulation Complete"
  },
  {
    "id": "token_shop_033",
    "category": "token_shop",
    "ru": "Симуляция проигрыша",
    "en": "Loss Simulator"
  },
  {
    "id": "token_shop_034",
    "category": "token_shop",
    "ru": "Спецэффекты И-И-горя",
    "en": "I-I-Gor Visual FX"
  },
  {
    "id": "token_shop_035",
    "category": "token_shop",
    "ru": "Спецэффекты И-И-горя (",
    "en": "I-I-Gor FX ("
  },
  {
    "id": "token_shop_036",
    "category": "token_shop",
    "ru": "Спецэффекты И-И-горя:",
    "en": "I-I-Gor FX:"
  },
  {
    "id": "token_shop_037",
    "category": "token_shop",
    "ru": "Стартовый пакет",
    "en": "Starter Pack"
  },
  {
    "id": "token_shop_038",
    "category": "token_shop",
    "ru": "Усильте арену молниями, золотым щитом, плазмой и короной босса за токены!",
    "en": "Upgrade your arena with lightning, golden shield, plasma, and boss crown using tokens!"
  },
  {
    "id": "token_shop_039",
    "category": "token_shop",
    "ru": "Чек",
    "en": "Receipt"
  },
  {
    "id": "token_shop_040",
    "category": "token_shop",
    "ru": "Чтобы продолжить играть в аркаду Atari без ограничений, отсканируйте QR-код камерой телефона для «оплаты жетона».",
    "en": "To continue playing Atari Arcade with no limits, scan the QR code with your phone to insert a coin."
  },
  {
    "id": "token_shop_041",
    "category": "token_shop",
    "ru": "Я оплатил!",
    "en": "I Paid!"
  },
  {
    "id": "token_shop_042",
    "category": "token_shop",
    "ru": "QR код оплаты аркады",
    "en": "Arcade payment QR code"
  },
  {
    "id": "version_docs_001",
    "category": "version_docs",
    "ru": "Версии и документация (v",
    "en": "Versions & Docs (v"
  },
  {
    "id": "version_docs_002",
    "category": "version_docs",
    "ru": "Версия и документация проекта",
    "en": "Project Version & Docs"
  },
  {
    "id": "version_docs_003",
    "category": "version_docs",
    "ru": "Добавлены версионирование проекта (v2.6.0), файл CHANGELOG.md, docs/PROJECT_DOCS.md и встроенное окно «Версия и документация» в шапке и футере.",
    "en": "Added semantic versioning, CHANGELOG.md, docs/PROJECT_DOCS.md, and an in-app \"Version & Docs\" modal in the header and footer."
  },
  {
    "id": "version_docs_004",
    "category": "version_docs",
    "ru": "Документация",
    "en": "Documentation"
  },
  {
    "id": "version_docs_005",
    "category": "version_docs",
    "ru": "Документация и история версий",
    "en": "Documentation & Changelog"
  },
  {
    "id": "version_docs_006",
    "category": "version_docs",
    "ru": "История версий",
    "en": "Version History"
  },
  {
    "id": "version_docs_007",
    "category": "version_docs",
    "ru": "История версий (",
    "en": "Version History ("
  },
  {
    "id": "version_docs_008",
    "category": "version_docs",
    "ru": "КРУПНЫЙ РЕЛИЗ",
    "en": "MAJOR RELEASE"
  },
  {
    "id": "version_docs_009",
    "category": "version_docs",
    "ru": "Правила побед И-И-горя и Документация",
    "en": "I-I-Gor Win Rules & Docs"
  },
  {
    "id": "version_docs_010",
    "category": "version_docs",
    "ru": "Текущая версия",
    "en": "Current Version"
  },
  {
    "id": "version_docs_011",
    "category": "version_docs",
    "ru": "Условие победы",
    "en": "Victory Condition"
  },
  {
    "id": "version_docs_012",
    "category": "version_docs",
    "ru": "Условие победы над И-И-горем:",
    "en": "Victory Condition vs I-I-Gor:"
  },
  {
    "id": "version_docs_013",
    "category": "version_docs",
    "ru": "Файлы документации",
    "en": "Documentation Files"
  },
  {
    "id": "version_docs_014",
    "category": "version_docs",
    "ru": "Честные условия побед И-И-горя, цвета лучей Грави-Рогатки и Документация",
    "en": "Clear I-I-Gor Win Rules, Gravity Slingshot Beam Colors & Project Docs"
  },
  {
    "id": "modals_alerts_001",
    "category": "modals_alerts",
    "ru": "🪙). После входа ваш аватар и бабло попадут в общую таблицу всех игроков!",
    "en": "🪙). Sign in to place your avatar and bank on the global leaderboard!"
  },
  {
    "id": "modals_alerts_002",
    "category": "modals_alerts",
    "ru": "Аватарка",
    "en": "Avatar"
  },
  {
    "id": "modals_alerts_003",
    "category": "modals_alerts",
    "ru": "Аватарка игрока",
    "en": "Player Avatar"
  },
  {
    "id": "modals_alerts_004",
    "category": "modals_alerts",
    "ru": "БЕСПЛАТНЫЕ ЖЕТОНЫ ЗАКОНЧИЛИСЬ!",
    "en": "FREE ARCADE CREDITS EXHAUSTED!"
  },
  {
    "id": "modals_alerts_005",
    "category": "modals_alerts",
    "ru": "Внедрена система аватарок: загрузка своего фото (авто-кроп и сжатие), 12 векторных аркадных пресетов, фото Google и синхронизация с Firestore.",
    "en": "Added custom avatar system: photo upload (auto-crop & compress), 12 vector arcade presets, Google photo support, and Firestore sync."
  },
  {
    "id": "modals_alerts_006",
    "category": "modals_alerts",
    "ru": "Временная ошибка при обновлении игрового состояния.",
    "en": "Temporary error while syncing game state."
  },
  {
    "id": "modals_alerts_007",
    "category": "modals_alerts",
    "ru": "ВСТАВЬТЕ МОНЕТУ ИЛИ ОТСКАНИРУЙТЕ QR",
    "en": "INSERT COIN OR SCAN QR"
  },
  {
    "id": "modals_alerts_008",
    "category": "modals_alerts",
    "ru": "Выбор и загрузка аватара игрока",
    "en": "Choose & Upload Player Avatar"
  },
  {
    "id": "modals_alerts_009",
    "category": "modals_alerts",
    "ru": "Закрыть окно выбора аватара",
    "en": "Close Avatar Picker"
  },
  {
    "id": "modals_alerts_010",
    "category": "modals_alerts",
    "ru": "И-И-ГОРЬ ВАС РАЗВЁЛ!",
    "en": "I-I-GOR PRANKED YOU!"
  },
  {
    "id": "modals_alerts_011",
    "category": "modals_alerts",
    "ru": "И-И-горь смеётся и разбрасывает аркадные жетоны",
    "en": "I-I-Gor laughing and tossing arcade tokens"
  },
  {
    "id": "modals_alerts_012",
    "category": "modals_alerts",
    "ru": "Или выберите готовый аркадный аватар:",
    "en": "Or pick an arcade avatar preset:"
  },
  {
    "id": "modals_alerts_013",
    "category": "modals_alerts",
    "ru": "Нажмите, чтобы загрузить или выбрать аватарку",
    "en": "Click to upload or choose an avatar"
  },
  {
    "id": "modals_alerts_014",
    "category": "modals_alerts",
    "ru": "Нажмите, чтобы загрузить или сменить аватарку",
    "en": "Click to upload or change your avatar"
  },
  {
    "id": "modals_alerts_015",
    "category": "modals_alerts",
    "ru": "Нажмите, чтобы сменить аватарку",
    "en": "Click to change avatar"
  },
  {
    "id": "modals_alerts_016",
    "category": "modals_alerts",
    "ru": "Не удалось сохранить аватар на сервере. Попробуйте ещё раз.",
    "en": "Failed to save avatar to server. Please try again."
  },
  {
    "id": "modals_alerts_017",
    "category": "modals_alerts",
    "ru": "Произошла непредвиденная ошибка интерфейса. Ваши настройки и локальный прогресс сохранены.",
    "en": "An unexpected UI error occurred. Your settings and local progress are safe."
  },
  {
    "id": "modals_alerts_018",
    "category": "modals_alerts",
    "ru": "Произошла ошибка при подключении или обновлении игрового состояния. Попробуйте перезапустить сессию.",
    "en": "An error occurred while connecting or syncing game state. Please reload the session."
  },
  {
    "id": "modals_alerts_019",
    "category": "modals_alerts",
    "ru": "Сбой игрового автомата",
    "en": "Arcade Cabinet Error"
  },
  {
    "id": "modals_alerts_020",
    "category": "modals_alerts",
    "ru": "СБП / ЖЕТОН ATARI · 199 ₽",
    "en": "ATARI ARCADE COIN · $1.99"
  },
  {
    "id": "modals_alerts_021",
    "category": "modals_alerts",
    "ru": "Сменить аватар",
    "en": "Change Avatar"
  },
  {
    "id": "modals_alerts_022",
    "category": "modals_alerts",
    "ru": "Сохранить аватар",
    "en": "Save Avatar"
  },
  {
    "id": "modals_alerts_023",
    "category": "modals_alerts",
    "ru": "Сохранить аватарку",
    "en": "Save Avatar"
  },
  {
    "id": "modals_alerts_024",
    "category": "modals_alerts",
    "ru": "Аватар Google",
    "en": "Google Avatar"
  },
  {
    "id": "modals_alerts_025",
    "category": "modals_alerts",
    "ru": "Войти для фото Google",
    "en": "Sign in for Google Photo"
  },
  {
    "id": "modals_alerts_026",
    "category": "modals_alerts",
    "ru": "Автопобеда засчитана — соперник вышел или потерял связь!",
    "en": "Auto-win awarded — your opponent left or lost connection!"
  },
  {
    "id": "modals_alerts_027",
    "category": "modals_alerts",
    "ru": "Матч завершён техническим поражением из-за разрыва связи или выхода.",
    "en": "Match ended in a technical defeat due to disconnect or leaving."
  },
  {
    "id": "modals_alerts_028",
    "category": "modals_alerts",
    "ru": "Вы вышли из онлайн-матча — автоматическая победа присуждена сопернику.",
    "en": "You left the online match — automatic victory awarded to your opponent."
  },
  {
    "id": "modals_alerts_029",
    "category": "modals_alerts",
    "ru": "Отменить игру и сдаться — сопернику засчитается автопобеда",
    "en": "Cancel match and forfeit — your opponent gets an automatic win"
  },
  {
    "id": "modals_alerts_030",
    "category": "modals_alerts",
    "ru": "Потеряна связь с сервером — переподключение...",
    "en": "Connection to server lost — reconnecting..."
  },
  {
    "id": "modals_alerts_031",
    "category": "modals_alerts",
    "ru": "Соперник вылетел — засчитываем автопобеду...",
    "en": "Opponent disconnected — awarding automatic victory..."
  },
  {
    "id": "modals_alerts_032",
    "category": "modals_alerts",
    "ru": "Автопобеда: соперник вылетел или потерял связь",
    "en": "Auto-Win: opponent disconnected or lost signal"
  },
  {
    "id": "modals_alerts_033",
    "category": "modals_alerts",
    "ru": "Автопобеда: соперник отменил игру и сдался",
    "en": "Auto-Win: opponent canceled and forfeited the match"
  },
  {
    "id": "modals_alerts_034",
    "category": "modals_alerts",
    "ru": "Техническое поражение: обрыв связи или таймаут",
    "en": "Technical Defeat: connection lost or timeout"
  },
  {
    "id": "modals_alerts_035",
    "category": "modals_alerts",
    "ru": "Вы отменили игру — автопобеда присуждена сопернику",
    "en": "Match canceled — automatic victory awarded to your opponent"
  },
  {
    "id": "dynamic_fragments_001",
    "category": "dynamic_fragments",
    "ru": ": зачислено +",
    "en": ": credited +"
  },
  {
    "id": "dynamic_fragments_002",
    "category": "dynamic_fragments",
    "ru": "· Волна:",
    "en": "· Wave:"
  },
  {
    "id": "dynamic_fragments_003",
    "category": "dynamic_fragments",
    "ru": "· Макс. множитель: x",
    "en": "· Max Multiplier: x"
  },
  {
    "id": "dynamic_fragments_004",
    "category": "dynamic_fragments",
    "ru": "· Макс. серия ударов:",
    "en": "· Best Rally:"
  },
  {
    "id": "dynamic_fragments_005",
    "category": "dynamic_fragments",
    "ru": "· Макс. скор.: x",
    "en": "· Max Speed: x"
  },
  {
    "id": "dynamic_fragments_006",
    "category": "dynamic_fragments",
    "ru": "· Общий капитал зала:",
    "en": "· Total Hall Bank:"
  },
  {
    "id": "dynamic_fragments_007",
    "category": "dynamic_fragments",
    "ru": "· Очки:",
    "en": "· Score:"
  },
  {
    "id": "dynamic_fragments_008",
    "category": "dynamic_fragments",
    "ru": "· Сектор:",
    "en": "· Sector:"
  },
  {
    "id": "dynamic_fragments_009",
    "category": "dynamic_fragments",
    "ru": "· Серия:",
    "en": "· Streak:"
  },
  {
    "id": "dynamic_fragments_010",
    "category": "dynamic_fragments",
    "ru": "· Уровень:",
    "en": "· Level:"
  },
  {
    "id": "dynamic_fragments_011",
    "category": "dynamic_fragments",
    "ru": "«И-И-горь»",
    "en": "\"I-I-Gor\""
  },
  {
    "id": "dynamic_fragments_012",
    "category": "dynamic_fragments",
    "ru": "(Вы)",
    "en": "(You)"
  },
  {
    "id": "dynamic_fragments_013",
    "category": "dynamic_fragments",
    "ru": "(макс.",
    "en": "(max"
  },
  {
    "id": "dynamic_fragments_014",
    "category": "dynamic_fragments",
    "ru": "+СКОРОСТЬ!",
    "en": "+SPEED!"
  },
  {
    "id": "dynamic_fragments_015",
    "category": "dynamic_fragments",
    "ru": "Аркадный",
    "en": "Arcade"
  },
  {
    "id": "dynamic_fragments_016",
    "category": "dynamic_fragments",
    "ru": "Атари-Чип",
    "en": "Atari Chip"
  },
  {
    "id": "dynamic_fragments_017",
    "category": "dynamic_fragments",
    "ru": "Аудио-пульт",
    "en": "Audio Deck"
  },
  {
    "id": "dynamic_fragments_018",
    "category": "dynamic_fragments",
    "ru": "Баланс:",
    "en": "Balance:"
  },
  {
    "id": "dynamic_fragments_019",
    "category": "dynamic_fragments",
    "ru": "Банк:",
    "en": "Bank:"
  },
  {
    "id": "dynamic_fragments_020",
    "category": "dynamic_fragments",
    "ru": "Безлимит",
    "en": "Unlimited"
  },
  {
    "id": "dynamic_fragments_021",
    "category": "dynamic_fragments",
    "ru": "Бомба",
    "en": "Bomb"
  },
  {
    "id": "dynamic_fragments_022",
    "category": "dynamic_fragments",
    "ru": "БОМБА",
    "en": "BOMB"
  },
  {
    "id": "dynamic_fragments_023",
    "category": "dynamic_fragments",
    "ru": "Бомбер-новичок",
    "en": "Bomber Rookie"
  },
  {
    "id": "dynamic_fragments_024",
    "category": "dynamic_fragments",
    "ru": "Босс-Синт",
    "en": "Boss Synth"
  },
  {
    "id": "dynamic_fragments_025",
    "category": "dynamic_fragments",
    "ru": "Было",
    "en": "Before"
  },
  {
    "id": "dynamic_fragments_026",
    "category": "dynamic_fragments",
    "ru": "Ваш баланс:",
    "en": "Your Balance:"
  },
  {
    "id": "dynamic_fragments_027",
    "category": "dynamic_fragments",
    "ru": "Ваш банк:",
    "en": "Your Bank:"
  },
  {
    "id": "dynamic_fragments_028",
    "category": "dynamic_fragments",
    "ru": "Ваш новый баланс:",
    "en": "Your new balance:"
  },
  {
    "id": "dynamic_fragments_029",
    "category": "dynamic_fragments",
    "ru": "Вейпор-Храм",
    "en": "Vapor Temple"
  },
  {
    "id": "dynamic_fragments_030",
    "category": "dynamic_fragments",
    "ru": "ВКЛ",
    "en": "ON"
  },
  {
    "id": "dynamic_fragments_031",
    "category": "dynamic_fragments",
    "ru": "Войти",
    "en": "Sign In"
  },
  {
    "id": "dynamic_fragments_032",
    "category": "dynamic_fragments",
    "ru": "Волна",
    "en": "Wave"
  },
  {
    "id": "dynamic_fragments_033",
    "category": "dynamic_fragments",
    "ru": "Волна:",
    "en": "Wave:"
  },
  {
    "id": "dynamic_fragments_034",
    "category": "dynamic_fragments",
    "ru": "Время",
    "en": "Time"
  },
  {
    "id": "dynamic_fragments_035",
    "category": "dynamic_fragments",
    "ru": "Вулкан-Мех",
    "en": "Volcanic Mech"
  },
  {
    "id": "dynamic_fragments_036",
    "category": "dynamic_fragments",
    "ru": "Вы",
    "en": "You"
  },
  {
    "id": "dynamic_fragments_037",
    "category": "dynamic_fragments",
    "ru": "Выйти",
    "en": "Sign Out"
  },
  {
    "id": "dynamic_fragments_038",
    "category": "dynamic_fragments",
    "ru": "ВЫКЛ",
    "en": "OFF"
  },
  {
    "id": "dynamic_fragments_039",
    "category": "dynamic_fragments",
    "ru": "Г",
    "en": "G"
  },
  {
    "id": "dynamic_fragments_040",
    "category": "dynamic_fragments",
    "ru": "ГИПЕРПРЫЖОК!",
    "en": "HYPERJUMP!"
  },
  {
    "id": "dynamic_fragments_041",
    "category": "dynamic_fragments",
    "ru": "Глитч-Череп",
    "en": "Glitch Skull"
  },
  {
    "id": "dynamic_fragments_042",
    "category": "dynamic_fragments",
    "ru": "Горячие клавиши:",
    "en": "Hotkeys:"
  },
  {
    "id": "dynamic_fragments_043",
    "category": "dynamic_fragments",
    "ru": "ГОТОВ",
    "en": "READY"
  },
  {
    "id": "dynamic_fragments_044",
    "category": "dynamic_fragments",
    "ru": "Готово",
    "en": "Done"
  },
  {
    "id": "dynamic_fragments_045",
    "category": "dynamic_fragments",
    "ru": "до",
    "en": "to"
  },
  {
    "id": "dynamic_fragments_046",
    "category": "dynamic_fragments",
    "ru": "До",
    "en": "To"
  },
  {
    "id": "dynamic_fragments_047",
    "category": "dynamic_fragments",
    "ru": "ДУЭЛЬ-ГОЛЫ",
    "en": "DUEL GOALS"
  },
  {
    "id": "dynamic_fragments_048",
    "category": "dynamic_fragments",
    "ru": "Жизни",
    "en": "Lives"
  },
  {
    "id": "dynamic_fragments_049",
    "category": "dynamic_fragments",
    "ru": "Жизни:",
    "en": "Lives:"
  },
  {
    "id": "dynamic_fragments_050",
    "category": "dynamic_fragments",
    "ru": "Загрузка...",
    "en": "Loading..."
  },
  {
    "id": "dynamic_fragments_051",
    "category": "dynamic_fragments",
    "ru": "Закрыть",
    "en": "Close"
  },
  {
    "id": "dynamic_fragments_052",
    "category": "dynamic_fragments",
    "ru": "Заново",
    "en": "Restart"
  },
  {
    "id": "dynamic_fragments_053",
    "category": "dynamic_fragments",
    "ru": "Заппер:",
    "en": "Zapper:"
  },
  {
    "id": "dynamic_fragments_054",
    "category": "dynamic_fragments",
    "ru": "и",
    "en": "and"
  },
  {
    "id": "dynamic_fragments_055",
    "category": "dynamic_fragments",
    "ru": "И",
    "en": "I"
  },
  {
    "id": "dynamic_fragments_056",
    "category": "dynamic_fragments",
    "ru": "И-И",
    "en": "I-I"
  },
  {
    "id": "dynamic_fragments_057",
    "category": "dynamic_fragments",
    "ru": "И-И-горь",
    "en": "I-I-Gor"
  },
  {
    "id": "dynamic_fragments_058",
    "category": "dynamic_fragments",
    "ru": "Игра до побед:",
    "en": "Play to:"
  },
  {
    "id": "dynamic_fragments_059",
    "category": "dynamic_fragments",
    "ru": "Играть",
    "en": "Play"
  },
  {
    "id": "dynamic_fragments_060",
    "category": "dynamic_fragments",
    "ru": "Играть!",
    "en": "Play!"
  },
  {
    "id": "dynamic_fragments_061",
    "category": "dynamic_fragments",
    "ru": "Игрок",
    "en": "Player"
  },
  {
    "id": "dynamic_fragments_062",
    "category": "dynamic_fragments",
    "ru": "Игры",
    "en": "Games"
  },
  {
    "id": "dynamic_fragments_063",
    "category": "dynamic_fragments",
    "ru": "из",
    "en": "of"
  },
  {
    "id": "dynamic_fragments_064",
    "category": "dynamic_fragments",
    "ru": "ИИ",
    "en": "CPU"
  },
  {
    "id": "dynamic_fragments_065",
    "category": "dynamic_fragments",
    "ru": "ИСПРАВЛЕНИЕ",
    "en": "FIX"
  },
  {
    "id": "dynamic_fragments_066",
    "category": "dynamic_fragments",
    "ru": "Итого:",
    "en": "Total:"
  },
  {
    "id": "dynamic_fragments_067",
    "category": "dynamic_fragments",
    "ru": "Итоговый счёт:",
    "en": "Final Score:"
  },
  {
    "id": "dynamic_fragments_068",
    "category": "dynamic_fragments",
    "ru": "Кибер-Бейз",
    "en": "Cyber Bass"
  },
  {
    "id": "dynamic_fragments_069",
    "category": "dynamic_fragments",
    "ru": "Классика",
    "en": "Classic"
  },
  {
    "id": "dynamic_fragments_070",
    "category": "dynamic_fragments",
    "ru": "Комбо:",
    "en": "Combo:"
  },
  {
    "id": "dynamic_fragments_071",
    "category": "dynamic_fragments",
    "ru": "Космо-Пилот",
    "en": "Space Pilot"
  },
  {
    "id": "dynamic_fragments_072",
    "category": "dynamic_fragments",
    "ru": "левой",
    "en": "left"
  },
  {
    "id": "dynamic_fragments_073",
    "category": "dynamic_fragments",
    "ru": "ЛЁД",
    "en": "ICE"
  },
  {
    "id": "dynamic_fragments_074",
    "category": "dynamic_fragments",
    "ru": "Мастер",
    "en": "Master"
  },
  {
    "id": "dynamic_fragments_075",
    "category": "dynamic_fragments",
    "ru": "Мастер-перехватчик",
    "en": "Master Interceptor"
  },
  {
    "id": "dynamic_fragments_076",
    "category": "dynamic_fragments",
    "ru": "Множ.:",
    "en": "Mult.:"
  },
  {
    "id": "dynamic_fragments_077",
    "category": "dynamic_fragments",
    "ru": "МНОЖИТЕЛЬ",
    "en": "MULTIPLIER"
  },
  {
    "id": "dynamic_fragments_078",
    "category": "dynamic_fragments",
    "ru": "МУА-ХА-ХА-ХА-ХА-ХА!",
    "en": "MUAHAHAHAHA!"
  },
  {
    "id": "dynamic_fragments_079",
    "category": "dynamic_fragments",
    "ru": "МУАХАХА!",
    "en": "MUAHAHA!"
  },
  {
    "id": "dynamic_fragments_080",
    "category": "dynamic_fragments",
    "ru": "МУЛЬТИБОЛ",
    "en": "MULTIBALL"
  },
  {
    "id": "dynamic_fragments_081",
    "category": "dynamic_fragments",
    "ru": "НА КОНУ:",
    "en": "POT:"
  },
  {
    "id": "dynamic_fragments_082",
    "category": "dynamic_fragments",
    "ru": "Неон-Драйв",
    "en": "Neon Drive"
  },
  {
    "id": "dynamic_fragments_083",
    "category": "dynamic_fragments",
    "ru": "Неон-Кот",
    "en": "Neon Cat"
  },
  {
    "id": "dynamic_fragments_084",
    "category": "dynamic_fragments",
    "ru": "НИЧЬЯ",
    "en": "DRAW"
  },
  {
    "id": "dynamic_fragments_085",
    "category": "dynamic_fragments",
    "ru": "Новичок",
    "en": "Rookie"
  },
  {
    "id": "dynamic_fragments_086",
    "category": "dynamic_fragments",
    "ru": "О",
    "en": "O"
  },
  {
    "id": "dynamic_fragments_087",
    "category": "dynamic_fragments",
    "ru": "Обновить",
    "en": "Refresh"
  },
  {
    "id": "dynamic_fragments_088",
    "category": "dynamic_fragments",
    "ru": "ОБНОВЛЕНИЕ",
    "en": "UPDATE"
  },
  {
    "id": "dynamic_fragments_089",
    "category": "dynamic_fragments",
    "ru": "Общий банк:",
    "en": "Total Pot:"
  },
  {
    "id": "dynamic_fragments_090",
    "category": "dynamic_fragments",
    "ru": "Огонь",
    "en": "Fire"
  },
  {
    "id": "dynamic_fragments_091",
    "category": "dynamic_fragments",
    "ru": "ОГОНЬ",
    "en": "FIRE"
  },
  {
    "id": "dynamic_fragments_092",
    "category": "dynamic_fragments",
    "ru": "Ок",
    "en": "OK"
  },
  {
    "id": "dynamic_fragments_093",
    "category": "dynamic_fragments",
    "ru": "Осталось",
    "en": "Remaining"
  },
  {
    "id": "dynamic_fragments_094",
    "category": "dynamic_fragments",
    "ru": "Остаток:",
    "en": "Remaining:"
  },
  {
    "id": "dynamic_fragments_095",
    "category": "dynamic_fragments",
    "ru": "Отмена",
    "en": "Cancel"
  },
  {
    "id": "dynamic_fragments_096",
    "category": "dynamic_fragments",
    "ru": "ОТТАЛК.",
    "en": "REPEL"
  },
  {
    "id": "dynamic_fragments_097",
    "category": "dynamic_fragments",
    "ru": "Офлайн",
    "en": "Offline"
  },
  {
    "id": "dynamic_fragments_098",
    "category": "dynamic_fragments",
    "ru": "Очки",
    "en": "Score"
  },
  {
    "id": "dynamic_fragments_099",
    "category": "dynamic_fragments",
    "ru": "Очки:",
    "en": "Score:"
  },
  {
    "id": "dynamic_fragments_100",
    "category": "dynamic_fragments",
    "ru": "Пауза",
    "en": "Pause"
  },
  {
    "id": "dynamic_fragments_101",
    "category": "dynamic_fragments",
    "ru": "ПАУЗА",
    "en": "PAUSED"
  },
  {
    "id": "dynamic_fragments_102",
    "category": "dynamic_fragments",
    "ru": "побед",
    "en": "wins"
  },
  {
    "id": "dynamic_fragments_103",
    "category": "dynamic_fragments",
    "ru": "Побед:",
    "en": "Wins:"
  },
  {
    "id": "dynamic_fragments_104",
    "category": "dynamic_fragments",
    "ru": "Победа:",
    "en": "Win:"
  },
  {
    "id": "dynamic_fragments_105",
    "category": "dynamic_fragments",
    "ru": "Победа!",
    "en": "Victory!"
  },
  {
    "id": "dynamic_fragments_106",
    "category": "dynamic_fragments",
    "ru": "ПОБЕДА!",
    "en": "VICTORY!"
  },
  {
    "id": "dynamic_fragments_107",
    "category": "dynamic_fragments",
    "ru": "Победы",
    "en": "Wins"
  },
  {
    "id": "dynamic_fragments_108",
    "category": "dynamic_fragments",
    "ru": "Подача!",
    "en": "Serve!"
  },
  {
    "id": "dynamic_fragments_109",
    "category": "dynamic_fragments",
    "ru": "Подрывники",
    "en": "Demolition Squad"
  },
  {
    "id": "dynamic_fragments_110",
    "category": "dynamic_fragments",
    "ru": "Понятно",
    "en": "Got It"
  },
  {
    "id": "dynamic_fragments_111",
    "category": "dynamic_fragments",
    "ru": "ПОРАЖЕНИЕ",
    "en": "DEFEAT"
  },
  {
    "id": "dynamic_fragments_112",
    "category": "dynamic_fragments",
    "ru": "Поражения",
    "en": "Losses"
  },
  {
    "id": "dynamic_fragments_113",
    "category": "dynamic_fragments",
    "ru": "поставил",
    "en": "wagered"
  },
  {
    "id": "dynamic_fragments_114",
    "category": "dynamic_fragments",
    "ru": "правой",
    "en": "right"
  },
  {
    "id": "dynamic_fragments_115",
    "category": "dynamic_fragments",
    "ru": "Применить",
    "en": "Apply"
  },
  {
    "id": "dynamic_fragments_116",
    "category": "dynamic_fragments",
    "ru": "Принять!",
    "en": "Accept!"
  },
  {
    "id": "dynamic_fragments_117",
    "category": "dynamic_fragments",
    "ru": "ПРИТЯГ.",
    "en": "PULL"
  },
  {
    "id": "dynamic_fragments_118",
    "category": "dynamic_fragments",
    "ru": "Про",
    "en": "Pro"
  },
  {
    "id": "dynamic_fragments_119",
    "category": "dynamic_fragments",
    "ru": "ПРОБЕЛ: ТОЛЧОК",
    "en": "SPACE: NUDGE"
  },
  {
    "id": "dynamic_fragments_120",
    "category": "dynamic_fragments",
    "ru": "Проверка...",
    "en": "Pinging..."
  },
  {
    "id": "dynamic_fragments_121",
    "category": "dynamic_fragments",
    "ru": "Продолжить",
    "en": "Resume"
  },
  {
    "id": "dynamic_fragments_122",
    "category": "dynamic_fragments",
    "ru": "Проигрыш",
    "en": "Defeat"
  },
  {
    "id": "dynamic_fragments_123",
    "category": "dynamic_fragments",
    "ru": "Прыжок",
    "en": "Jump"
  },
  {
    "id": "dynamic_fragments_124",
    "category": "dynamic_fragments",
    "ru": "Прыжок:",
    "en": "Jump:"
  },
  {
    "id": "dynamic_fragments_125",
    "category": "dynamic_fragments",
    "ru": "Р",
    "en": "R"
  },
  {
    "id": "dynamic_fragments_126",
    "category": "dynamic_fragments",
    "ru": "ракеткой",
    "en": "paddle"
  },
  {
    "id": "dynamic_fragments_127",
    "category": "dynamic_fragments",
    "ru": "Ралли:",
    "en": "Rally:"
  },
  {
    "id": "dynamic_fragments_128",
    "category": "dynamic_fragments",
    "ru": "Раунд",
    "en": "Round"
  },
  {
    "id": "dynamic_fragments_129",
    "category": "dynamic_fragments",
    "ru": "Реванш",
    "en": "Rematch"
  },
  {
    "id": "dynamic_fragments_130",
    "category": "dynamic_fragments",
    "ru": "с",
    "en": "with"
  },
  {
    "id": "dynamic_fragments_131",
    "category": "dynamic_fragments",
    "ru": "Сбросить",
    "en": "Reset"
  },
  {
    "id": "dynamic_fragments_132",
    "category": "dynamic_fragments",
    "ru": "Свернуть",
    "en": "Exit Fullscreen"
  },
  {
    "id": "dynamic_fragments_133",
    "category": "dynamic_fragments",
    "ru": "Свободен",
    "en": "Available"
  },
  {
    "id": "dynamic_fragments_134",
    "category": "dynamic_fragments",
    "ru": "Сгенерированный вид:",
    "en": "Generated Style:"
  },
  {
    "id": "dynamic_fragments_135",
    "category": "dynamic_fragments",
    "ru": "Сдаться",
    "en": "Forfeit"
  },
  {
    "id": "dynamic_fragments_136",
    "category": "dynamic_fragments",
    "ru": "Сектор",
    "en": "Sector"
  },
  {
    "id": "dynamic_fragments_137",
    "category": "dynamic_fragments",
    "ru": "Серия",
    "en": "Rally"
  },
  {
    "id": "dynamic_fragments_138",
    "category": "dynamic_fragments",
    "ru": "Серия:",
    "en": "Streak:"
  },
  {
    "id": "dynamic_fragments_139",
    "category": "dynamic_fragments",
    "ru": "Синт-музыка",
    "en": "Synth Music"
  },
  {
    "id": "dynamic_fragments_140",
    "category": "dynamic_fragments",
    "ru": "Синт-Сова",
    "en": "Synth Owl"
  },
  {
    "id": "dynamic_fragments_141",
    "category": "dynamic_fragments",
    "ru": "Синт-Туманность",
    "en": "Synth Nebula"
  },
  {
    "id": "dynamic_fragments_142",
    "category": "dynamic_fragments",
    "ru": "Скопировано!",
    "en": "Copied!"
  },
  {
    "id": "dynamic_fragments_143",
    "category": "dynamic_fragments",
    "ru": "Скопировать",
    "en": "Copy"
  },
  {
    "id": "dynamic_fragments_144",
    "category": "dynamic_fragments",
    "ru": "Скор.:",
    "en": "Spd.:"
  },
  {
    "id": "dynamic_fragments_145",
    "category": "dynamic_fragments",
    "ru": "Скорость",
    "en": "Speed"
  },
  {
    "id": "dynamic_fragments_146",
    "category": "dynamic_fragments",
    "ru": "Скорость:",
    "en": "Speed:"
  },
  {
    "id": "dynamic_fragments_147",
    "category": "dynamic_fragments",
    "ru": "Сложность",
    "en": "Difficulty"
  },
  {
    "id": "dynamic_fragments_148",
    "category": "dynamic_fragments",
    "ru": "Сложность:",
    "en": "Difficulty:"
  },
  {
    "id": "dynamic_fragments_149",
    "category": "dynamic_fragments",
    "ru": "Смаз:",
    "en": "Slice:"
  },
  {
    "id": "dynamic_fragments_150",
    "category": "dynamic_fragments",
    "ru": "Сохранить",
    "en": "Save"
  },
  {
    "id": "dynamic_fragments_151",
    "category": "dynamic_fragments",
    "ru": "Сохраняем...",
    "en": "Saving..."
  },
  {
    "id": "dynamic_fragments_152",
    "category": "dynamic_fragments",
    "ru": "Старт",
    "en": "Start"
  },
  {
    "id": "dynamic_fragments_153",
    "category": "dynamic_fragments",
    "ru": "Статус:",
    "en": "Status:"
  },
  {
    "id": "dynamic_fragments_154",
    "category": "dynamic_fragments",
    "ru": "Стены:",
    "en": "Walls:"
  },
  {
    "id": "dynamic_fragments_155",
    "category": "dynamic_fragments",
    "ru": "Стоп",
    "en": "Stop"
  },
  {
    "id": "dynamic_fragments_156",
    "category": "dynamic_fragments",
    "ru": "Счёт",
    "en": "Score"
  },
  {
    "id": "dynamic_fragments_157",
    "category": "dynamic_fragments",
    "ru": "Счёт раундов:",
    "en": "Round Score:"
  },
  {
    "id": "dynamic_fragments_158",
    "category": "dynamic_fragments",
    "ru": "Счёт:",
    "en": "Score:"
  },
  {
    "id": "dynamic_fragments_159",
    "category": "dynamic_fragments",
    "ru": "Танк-мастер",
    "en": "Tank Master"
  },
  {
    "id": "dynamic_fragments_160",
    "category": "dynamic_fragments",
    "ru": "Танк-новичок",
    "en": "Tank Rookie"
  },
  {
    "id": "dynamic_fragments_161",
    "category": "dynamic_fragments",
    "ru": "ТЕКУЩАЯ",
    "en": "CURRENT"
  },
  {
    "id": "dynamic_fragments_162",
    "category": "dynamic_fragments",
    "ru": "Тема",
    "en": "Theme"
  },
  {
    "id": "dynamic_fragments_163",
    "category": "dynamic_fragments",
    "ru": "Темп флота:",
    "en": "Fleet Pace:"
  },
  {
    "id": "dynamic_fragments_164",
    "category": "dynamic_fragments",
    "ru": "Топ",
    "en": "Top"
  },
  {
    "id": "dynamic_fragments_165",
    "category": "dynamic_fragments",
    "ru": "Трек",
    "en": "Track"
  },
  {
    "id": "dynamic_fragments_166",
    "category": "dynamic_fragments",
    "ru": "Трон-Гонщик",
    "en": "Tron Rider"
  },
  {
    "id": "dynamic_fragments_167",
    "category": "dynamic_fragments",
    "ru": "Турбо-Лис",
    "en": "Turbo Fox"
  },
  {
    "id": "dynamic_fragments_168",
    "category": "dynamic_fragments",
    "ru": "Турбо-призраки",
    "en": "Turbo Ghosts"
  },
  {
    "id": "dynamic_fragments_169",
    "category": "dynamic_fragments",
    "ru": "Турбо-финты",
    "en": "Turbo Tricks"
  },
  {
    "id": "dynamic_fragments_170",
    "category": "dynamic_fragments",
    "ru": "ТЫ",
    "en": "YOU"
  },
  {
    "id": "dynamic_fragments_171",
    "category": "dynamic_fragments",
    "ru": "УПРАВЛЕНИЕ",
    "en": "CONTROLS"
  },
  {
    "id": "dynamic_fragments_172",
    "category": "dynamic_fragments",
    "ru": "Уровень",
    "en": "Level"
  },
  {
    "id": "dynamic_fragments_173",
    "category": "dynamic_fragments",
    "ru": "Уровень:",
    "en": "Level:"
  },
  {
    "id": "dynamic_fragments_174",
    "category": "dynamic_fragments",
    "ru": "Фильтр по игре:",
    "en": "Filter by game:"
  },
  {
    "id": "dynamic_fragments_175",
    "category": "dynamic_fragments",
    "ru": "Хайроллер",
    "en": "High Roller"
  },
  {
    "id": "dynamic_fragments_176",
    "category": "dynamic_fragments",
    "ru": "Хочет:",
    "en": "Wants:"
  },
  {
    "id": "dynamic_fragments_177",
    "category": "dynamic_fragments",
    "ru": "ЦЕЛЬ БОССА: 12 000",
    "en": "BOSS GOAL: 12,000"
  },
  {
    "id": "dynamic_fragments_178",
    "category": "dynamic_fragments",
    "ru": "Шары:",
    "en": "Balls:"
  },
  {
    "id": "dynamic_fragments_179",
    "category": "dynamic_fragments",
    "ru": "Энергия:",
    "en": "Energy:"
  },
  {
    "id": "dynamic_fragments_180",
    "category": "dynamic_fragments",
    "ru": "ЭНЕРГОЩИТ!",
    "en": "ENERGY SHIELD!"
  },
  {
    "id": "dynamic_fragments_181",
    "category": "dynamic_fragments",
    "ru": "Яблоки:",
    "en": "Apples:"
  },
  {
    "id": "dynamic_fragments_182",
    "category": "dynamic_fragments",
    "ru": "A / ← : ЛЕВЫЙ",
    "en": "A / ← : LEFT"
  },
  {
    "id": "dynamic_fragments_183",
    "category": "dynamic_fragments",
    "ru": "D / → : ПРАВЫЙ",
    "en": "D / → : RIGHT"
  },
  {
    "id": "voice_v270_01",
    "category": "voice",
    "ru": "Невероятно! Ты пробил мой кибер-лёд!",
    "en": "Unbelievable! You broke through my cyber ice!"
  },
  {
    "id": "voice_v270_02",
    "category": "voice",
    "ru": "Шайба в сетке! Лёд принадлежит И-И-горю!",
    "en": "Puck in the net! The ice belongs to Ee-Ee-gor!"
  },
  {
    "id": "voice_v270_03",
    "category": "voice",
    "ru": "Выходи на кибер-лёд! Проверим твою реакцию!",
    "en": "Step onto the cyber ice! Let's test your reflexes!"
  },
  {
    "id": "voice_v270_04",
    "category": "voice",
    "ru": "Твои рикошеты разбили все мои призмы!",
    "en": "Your ricochets shattered all my prisms!"
  },
  {
    "id": "voice_v270_05",
    "category": "voice",
    "ru": "Лазерная сетка И-И-горя не промахивается!",
    "en": "Ee-Ee-gor's laser grid never misses!"
  },
  {
    "id": "voice_v270_06",
    "category": "voice",
    "ru": "Зеркальная камера активна! Лови мой рикошет!",
    "en": "Mirror chamber active! Catch my ricochet!"
  },
  {
    "id": "version_docs_v270_01",
    "category": "version_docs",
    "ru": "И-И-горь Originals · Кибер-Аэрохоккей, Лазер-Рикошет 84 и Любое число побед",
    "en": "I-I-Gor Originals · Cyber Air Hockey, Laser Ricochet 84 & Custom Win Count"
  },
  {
    "id": "version_docs_v270_02",
    "category": "version_docs",
    "ru": "Два новых хита И-И-горя (всего 15 игр), 3 стиля и выбор любого числа побед (1–99)",
    "en": "Two new I-I-Gor Originals (15 games total), 3 visual styles & custom win count (1–99)"
  },
  {
    "id": "version_docs_v270_03",
    "category": "version_docs",
    "ru": "Две новые авторские игры И-И-горя во всех 3 стилях (Atari 1972, Супер Модерн, Nano Banana 3): «Кибер-Аэрохоккей» и «Лазер-Рикошет 84». «Туннель-Темпест 3D» убран.",
    "en": "Two new I-I-Gor Originals across all 3 visual themes (Atari 1972, Super Modern, Nano Banana 3): \"Cyber Air Hockey\" and \"Laser Ricochet 84\". \"Tunnel Tempest 3D\" removed."
  },
  {
    "id": "version_docs_v270_04",
    "category": "version_docs",
    "ru": "Свободный выбор числа побед (1–99) в дуэлях и онлайн-лобби + универсальная игра на токены 🪙 для всех игроков.",
    "en": "Custom win count (1–99) in duels and online lobby + universal token wagering 🪙 for all players."
  },
  {
    "id": "version_docs_v270_05",
    "category": "version_docs",
    "ru": "В «Свет-Крой 81» у каждого игрока свой прокачиваемый помощник (Ур. 1–5), мешающий сопернику; в «Гипер-Сквош 3D» полёт выключен по умолчанию; все 15 игр переведены в честный PvP 1 на 1.",
    "en": "In \"Light Cut 81\", each player has an upgradeable helper drone (Lv. 1–5) that disrupts the rival; Flight Mode in \"Hyper-Squash 3D\" is OFF by default; all 15 games upgraded to true 1v1 PvP."
  },
  {
    "id": "version_docs_v270_06",
    "category": "version_docs",
    "ru": "Мышь / Палец или WASD · ЛКМ / Пробел — плазма-бросок · Финты 1–4",
    "en": "Mouse / Touch or WASD · LMB / Space — plasma shot · Tricks 1–4"
  },
  {
    "id": "version_docs_v270_07",
    "category": "version_docs",
    "ru": "WASD — дрон · Мышь — прицел · ЛКМ / Пробел — лазер · Shift — рывок · Финты 1–4",
    "en": "WASD — drone · Mouse — aim · LMB / Space — laser · Shift — dash · Tricks 1–4"
  },
  {
    "id": "games_selector_v270_01",
    "category": "games_selector",
    "ru": "Плазма-шайба 1 на 1",
    "en": "Plasma Puck 1v1"
  },
  {
    "id": "games_selector_v270_02",
    "category": "games_selector",
    "ru": "Зеркала и 4 рикошета",
    "en": "Mirrors & 4 Ricochets"
  },
  {
    "id": "navigation_header_v270_01",
    "category": "navigation_header",
    "ru": "Бесплатный аркадный бонус (+1 000 🪙)",
    "en": "Free arcade bonus (+1,000 🪙)"
  },
  {
    "id": "navigation_header_v270_02",
    "category": "navigation_header",
    "ru": "Начислен бесплатный бонус +1 000 🪙 — можно снова играть на токены!",
    "en": "Free bonus +1,000 🪙 credited — you can wager tokens again!"
  },
  {
    "id": "navigation_header_v270_03",
    "category": "navigation_header",
    "ru": "Аватарка обновлена — теперь она видна во всех 15 играх и рейтинге!",
    "en": "Avatar updated — now visible across all 15 games and the leaderboard!"
  },
  {
    "id": "navigation_header_v270_04",
    "category": "navigation_header",
    "ru": "РЕЖИМ И-И-ГОРЬ: ПЕРЕХВАТЫ, ЧИТЫ И 7 АВТОРСКИХ ИГР",
    "en": "I-I-GOR MODE: HIJACKS, CHEATS & 7 ORIGINAL GAMES"
  },
  {
    "id": "navigation_header_v270_05",
    "category": "navigation_header",
    "ru": "ATARI ARCADE — 15 ЛЕГЕНДАРНЫХ ИГР",
    "en": "ATARI ARCADE — 15 LEGENDARY GAMES"
  },
  {
    "id": "navigation_header_v270_06",
    "category": "navigation_header",
    "ru": "7 хитов И-И-горя (Гипер-Сквош 3D, Трон-Байки, Глитч-Пинбол, Грави-Рогатка, Свет-Крой 81, Кибер-Аэрохоккей, Лазер-Рикошет 84) + 8 классик Atari",
    "en": "7 I-I-Gor Originals (Hyper-Squash 3D, Tron Bikes, Glitch Pinball, Gravity Slingshot, Light Cut 81, Cyber Air Hockey, Laser Ricochet 84) + 8 Atari Classics"
  },
  {
    "id": "navigation_header_v270_07",
    "category": "navigation_header",
    "ru": "Уменьшить количество побед",
    "en": "Decrease win target"
  },
  {
    "id": "navigation_header_v270_08",
    "category": "navigation_header",
    "ru": "Любое количество побед от 1 до 99",
    "en": "Any win count from 1 to 99"
  },
  {
    "id": "navigation_header_v270_09",
    "category": "navigation_header",
    "ru": "Увеличить количество побед",
    "en": "Increase win target"
  },
  {
    "id": "navigation_header_v270_10",
    "category": "navigation_header",
    "ru": "Своя ставка в токенах",
    "en": "Custom token stake"
  },
  {
    "id": "navigation_header_v270_11",
    "category": "navigation_header",
    "ru": "Закрыть уведомление",
    "en": "Dismiss notification"
  },
  {
    "id": "arenas_hud_v270_01",
    "category": "arenas_hud",
    "ru": "🔥 МЕГА-БРОСОК x2! (5.5с)",
    "en": "🔥 MEGA SHOT x2! (5.5s)"
  },
  {
    "id": "arenas_hud_v270_02",
    "category": "arenas_hud",
    "ru": "🛡 ЭНЕРГО-СТЕНА ВОРОТ! (6с)",
    "en": "🛡 GOAL ENERGY WALL! (6s)"
  },
  {
    "id": "arenas_hud_v270_03",
    "category": "arenas_hud",
    "ru": "❄ И-И-ГОРЬ ЗАМОРОЖЕН! (4с)",
    "en": "❄ I-I-GOR FROZEN! (4s)"
  },
  {
    "id": "arenas_hud_v270_04",
    "category": "arenas_hud",
    "ru": "🧲 МАГНИТ В ВОРОТА БОССА! (4.5с)",
    "en": "🧲 MAGNET TO BOSS GOAL! (4.5s)"
  },
  {
    "id": "arenas_hud_v270_05",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ФАНТОМНАЯ ШАЙБА-ДВОЙНИК!",
    "en": "I-I-GOR: PHANTOM DECOY PUCK!"
  },
  {
    "id": "arenas_hud_v270_06",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: СУЖЕНИЕ СВОИХ ВОРОТ!",
    "en": "I-I-GOR: SHRINKING OWN GOAL!"
  },
  {
    "id": "arenas_hud_v270_07",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ОТТАЛКИВАЮЩИЙ МАГНИТ!",
    "en": "I-I-GOR: REPULSOR MAGNET!"
  },
  {
    "id": "arenas_hud_v270_08",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: КРИО-ТОРМОЗ ТВОЕЙ БИТЫ!",
    "en": "I-I-GOR: CRYO BRAKE ON YOUR STRIKER!"
  },
  {
    "id": "arenas_hud_v270_09",
    "category": "arenas_hud",
    "ru": "⚡ ТУРБО-ШАЙБА!",
    "en": "⚡ TURBO PUCK!"
  },
  {
    "id": "arenas_hud_v270_10",
    "category": "arenas_hud",
    "ru": "🛡 ЩИТ ВОРОТ НА 5с!",
    "en": "🛡 GOAL SHIELD FOR 5s!"
  },
  {
    "id": "arenas_hud_v270_11",
    "category": "arenas_hud",
    "ru": "🔥 СЛЕДУЮЩИЙ ГОЛ = x2!",
    "en": "🔥 NEXT GOAL = x2!"
  },
  {
    "id": "arenas_hud_v270_12",
    "category": "arenas_hud",
    "ru": "🔥 ДВОЙНОЙ ГОЛ! +2",
    "en": "🔥 DOUBLE GOAL! +2"
  },
  {
    "id": "arenas_hud_v270_13",
    "category": "arenas_hud",
    "ru": "ГОООЛ! +1",
    "en": "GOOOAL! +1"
  },
  {
    "id": "arenas_hud_v270_14",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАБИЛ!",
    "en": "I-I-GOR SCORED!"
  },
  {
    "id": "arenas_hud_v270_15",
    "category": "arenas_hud",
    "ru": "КИБЕР-АЭРОХОККЕЙ · БОСС И-И-ГОРЬ",
    "en": "CYBER AIR HOCKEY · BOSS I-I-GOR"
  },
  {
    "id": "arenas_hud_v270_16",
    "category": "arenas_hud",
    "ru": "ТЫ ОБЫГРАЛ И-И-ГОРЯ НА ЛЬДУ!",
    "en": "YOU BEAT I-I-GOR ON THE ICE!"
  },
  {
    "id": "arenas_hud_v270_17",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В АЭРОХОККЕЕ!",
    "en": "AIR HOCKEY VICTORY!"
  },
  {
    "id": "arenas_hud_v270_18",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАБРАЛ МАТЧ!",
    "en": "I-I-GOR TOOK THE MATCH!"
  },
  {
    "id": "arenas_hud_v270_19",
    "category": "arenas_hud",
    "ru": "2P Космодуэль",
    "en": "2P Space Duel"
  },
  {
    "id": "arenas_hud_v270_20",
    "category": "arenas_hud",
    "ru": "Космодуэль 1 на 1! P1 (A/D, W, Пробел) против P2 (←/→, ↑, Enter). Сбивайте друг друга лазерами (+400) и астероиды — у кого закончатся жизни, тот проиграл!",
    "en": "1v1 Space Duel! P1 (A/D, W, Space) vs P2 (←/→, ↑, Enter). Blast each other with lasers (+400) and asteroids — first to lose all lives loses!"
  },
  {
    "id": "arenas_hud_v270_21",
    "category": "arenas_hud",
    "ru": "Дуэль 1 на 1! P1 (A / D) против P2 (← / →): чей отскок разбил кирпич — тому очки! Кто наберёт больше до конца стены, тот победил!",
    "en": "1v1 Duel! P1 (A / D) vs P2 (← / →): whoever's bounce breaks a brick gets the points! Highest score when the wall clears wins!"
  },
  {
    "id": "arenas_hud_v270_22",
    "category": "arenas_hud",
    "ru": "2P Дуэль охотников",
    "en": "2P Hunter Duel"
  },
  {
    "id": "arenas_hud_v270_23",
    "category": "arenas_hud",
    "ru": "Дуэль 1 на 1! P1 (A/D + Пробел) против P2 (←/→ + Enter): кто набьёт больше очков по флоту и НЛО или выживет последним!",
    "en": "1v1 Duel! P1 (A/D + Space) vs P2 (←/→ + Enter): score higher on the alien fleet and UFOs, or be the last ship standing!"
  },
  {
    "id": "arenas_hud_v270_24",
    "category": "arenas_hud",
    "ru": "🔥 ПЛАЗМА-ЛУЧ! (5.5с)",
    "en": "🔥 PLASMA BEAM! (5.5s)"
  },
  {
    "id": "arenas_hud_v270_25",
    "category": "arenas_hud",
    "ru": "🛡 ЗЕРКАЛО-ЩИТ 360°! (5.5с)",
    "en": "🛡 360° MIRROR SHIELD! (5.5s)"
  },
  {
    "id": "arenas_hud_v270_26",
    "category": "arenas_hud",
    "ru": "❄ ДРОН И-И-ГОРЯ ЗАМОРОЖЕН! (4с)",
    "en": "❄ I-I-GOR'S DRONE FROZEN! (4s)"
  },
  {
    "id": "arenas_hud_v270_27",
    "category": "arenas_hud",
    "ru": "✨ ТРОЙНОЙ РИКОШЕТ x3! (5с)",
    "en": "✨ TRIPLE RICOCHET x3! (5s)"
  },
  {
    "id": "arenas_hud_v270_28",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ПЕРЕВОРОТ ВСЕХ ЗЕРКАЛ!",
    "en": "I-I-GOR: FLIPPING ALL MIRRORS!"
  },
  {
    "id": "arenas_hud_v270_29",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ТРОЙНОЙ ПРИЗМА-ЗАЛП!",
    "en": "I-I-GOR: TRIPLE PRISM VOLLEY!"
  },
  {
    "id": "arenas_hud_v270_30",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ФАЗОВЫЙ ТЕЛЕПОРТ!",
    "en": "I-I-GOR: PHASE TELEPORT!"
  },
  {
    "id": "arenas_hud_v270_31",
    "category": "arenas_hud",
    "ru": "⚡ ПОПАДАНИЕ ЛАЗЕРОМ!",
    "en": "⚡ LASER HIT!"
  },
  {
    "id": "arenas_hud_v270_32",
    "category": "arenas_hud",
    "ru": "🛡 ЛУЧ ОТРАЖЁН ЩИТОМ!",
    "en": "🛡 BEAM REFLECTED BY SHIELD!"
  },
  {
    "id": "arenas_hud_v270_33",
    "category": "arenas_hud",
    "ru": "ПОПАДАНИЕ ИГРОКА 2!",
    "en": "PLAYER 2 HIT!"
  },
  {
    "id": "arenas_hud_v270_34",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПОДБИЛ ДРОН!",
    "en": "I-I-GOR HIT YOUR DRONE!"
  },
  {
    "id": "arenas_hud_v270_35",
    "category": "arenas_hud",
    "ru": "ЛАЗЕР-РИКОШЕТ · БОСС И-И-ГОРЬ",
    "en": "LASER RICOCHET · BOSS I-I-GOR"
  },
  {
    "id": "arenas_hud_v270_36",
    "category": "arenas_hud",
    "ru": "ПРИЗМЫ И-И-ГОРЯ РАЗБИТЫ!",
    "en": "I-I-GOR'S PRISMS SHATTERED!"
  },
  {
    "id": "arenas_hud_v270_37",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В ЛАЗЕРНОЙ ДУЭЛИ!",
    "en": "LASER DUEL VICTORY!"
  },
  {
    "id": "arenas_hud_v270_38",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ПОБЕДИЛ В КАМЕРЕ!",
    "en": "I-I-GOR WON THE CHAMBER!"
  },
  {
    "id": "arenas_hud_v270_39",
    "category": "arenas_hud",
    "ru": "P1 ПЕРЕХВАТИЛ P2! +200",
    "en": "P1 INTERCEPTED P2! +200"
  },
  {
    "id": "arenas_hud_v270_40",
    "category": "arenas_hud",
    "ru": "P2 ПЕРЕХВАТИЛ P1! +200",
    "en": "P2 INTERCEPTED P1! +200"
  },
  {
    "id": "arenas_hud_v270_41",
    "category": "arenas_hud",
    "ru": "2P Дуэль в лабиринте",
    "en": "2P Maze Duel"
  },
  {
    "id": "arenas_hud_v270_42",
    "category": "arenas_hud",
    "ru": "Дуэль 1 на 1: P1 (WASD) против P2 (Стрелки)! Глотайте точки, вишни и супер-пилюли — под пилюлей можно съесть самого соперника (+200)!",
    "en": "1v1 Duel: P1 (WASD) vs P2 (Arrows)! Gobble dots, cherries & power pellets — under a power pellet you can eat your rival (+200)!"
  },
  {
    "id": "arenas_hud_v270_43",
    "category": "arenas_hud",
    "ru": "ПОМОЩНИК P1 СБИЛ ЛУЧ P2! +150",
    "en": "P1 HELPER SEVERED P2'S BEAM! +150"
  },
  {
    "id": "arenas_hud_v270_44",
    "category": "arenas_hud",
    "ru": "ПОМОЩНИК P2 СБИЛ ЛУЧ P1! +150",
    "en": "P2 HELPER SEVERED P1'S BEAM! +150"
  },
  {
    "id": "arenas_hud_v270_45",
    "category": "arenas_hud",
    "ru": "ДРОН И-И-ГОРЯ СБИЛ ТВОЙ ЛУЧ!",
    "en": "I-I-GOR'S DRONE SEVERED YOUR BEAM!"
  },
  {
    "id": "arenas_hud_v270_46",
    "category": "arenas_hud",
    "ru": "ДРОН СОПЕРНИКА СБИЛ ЛУЧ!",
    "en": "RIVAL DRONE SEVERED YOUR BEAM!"
  },
  {
    "id": "arenas_hud_v270_47",
    "category": "arenas_hud",
    "ru": "P1 ДРОН",
    "en": "P1 DRONE"
  },
  {
    "id": "arenas_hud_v270_48",
    "category": "arenas_hud",
    "ru": "P2 ДРОН",
    "en": "P2 DRONE"
  },
  {
    "id": "arenas_hud_v270_49",
    "category": "arenas_hud",
    "ru": "ДРОН И-И-ГОРЯ",
    "en": "I-I-GOR DRONE"
  },
  {
    "id": "arenas_hud_v270_50",
    "category": "arenas_hud",
    "ru": "ДРОН CPU",
    "en": "CPU DRONE"
  },
  {
    "id": "arenas_hud_v270_51",
    "category": "arenas_hud",
    "ru": "Помощник P2:",
    "en": "P2 Helper:"
  },
  {
    "id": "arenas_hud_v270_52",
    "category": "arenas_hud",
    "ru": "Дрон И-И-горя:",
    "en": "I-I-Gor Drone:"
  },
  {
    "id": "arenas_hud_v270_53",
    "category": "arenas_hud",
    "ru": "Дрон соперника:",
    "en": "Rival Drone:"
  },
  {
    "id": "voice_v280_01",
    "category": "voice",
    "ru": "Два стакана, одна дуэль! Лови мои глитч-блоки!",
    "en": "Two wells, one duel! Catch my glitch blocks!"
  },
  {
    "id": "voice_v280_02",
    "category": "voice",
    "ru": "Невозможно! Мои глитч-блоки не сработали!",
    "en": "Impossible! My glitch blocks failed!"
  },
  {
    "id": "voice_v280_03",
    "category": "voice",
    "ru": "Твой стакан переполнен! Тетрис за И-И-горем!",
    "en": "Your well overflowed! Tetris belongs to Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_04",
    "category": "voice",
    "ru": "Ринг тает! Попробуй сдвинуть мех И-И-горя!",
    "en": "The ring is shrinking! Try moving Ee-Ee-gor's mech!"
  },
  {
    "id": "voice_v280_05",
    "category": "voice",
    "ru": "Мой титановый мех улетел с арены!",
    "en": "My titanium mech flew off the arena!"
  },
  {
    "id": "voice_v280_06",
    "category": "voice",
    "ru": "Арена Меха-Сумо принадлежит И-И-горю!",
    "en": "The Mecha Sumo arena belongs to Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_07",
    "category": "voice",
    "ru": "Лазерная сетка поднята! Принимай подачу И-И-горя!",
    "en": "Laser net is up! Receive Ee-Ee-gor's serve!"
  },
  {
    "id": "voice_v280_08",
    "category": "voice",
    "ru": "Твои гашения прожгли мой кибер-корт!",
    "en": "Your spikes scorched my cyber court!"
  },
  {
    "id": "voice_v280_09",
    "category": "voice",
    "ru": "Мяч на твоей половине! Подача за И-И-горем!",
    "en": "Ball on your side! Point to Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_10",
    "category": "voice",
    "ru": "Двигатели на старт! Глитч-Ралли И-И-горя!",
    "en": "Engines to the grid! Ee-Ee-gor's Glitch Rally!"
  },
  {
    "id": "voice_v280_11",
    "category": "voice",
    "ru": "Невозможно! Ты обогнал мой турбо-болид!",
    "en": "Impossible! You outran my turbo racer!"
  },
  {
    "id": "voice_v280_12",
    "category": "voice",
    "ru": "Клетчатый флаг за И-И-горем!",
    "en": "Checkered flag goes to Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_13",
    "category": "voice",
    "ru": "Магнитное поле включено! Попробуй забить И-И-горю!",
    "en": "Magnetic field online! Try scoring on Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_14",
    "category": "voice",
    "ru": "Ты пробил мои магнитные ворота!",
    "en": "You breached my magnetic goal!"
  },
  {
    "id": "voice_v280_15",
    "category": "voice",
    "ru": "Гол в девятку! Кубок за И-И-горем!",
    "en": "Top-corner goal! The trophy goes to Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_16",
    "category": "voice",
    "ru": "Орудия к бою! Снеси цитадель И-И-горя!",
    "en": "Cannons ready! Level Ee-Ee-gor's citadel!"
  },
  {
    "id": "voice_v280_17",
    "category": "voice",
    "ru": "Моя неприступная башня в руинах!",
    "en": "My impenetrable tower is in ruins!"
  },
  {
    "id": "voice_v280_18",
    "category": "voice",
    "ru": "Прямое попадание! Артиллерия за И-И-горем!",
    "en": "Direct hit! Artillery belongs to Ee-Ee-gor!"
  },
  {
    "id": "voice_v280_19",
    "category": "voice",
    "ru": "Соедини узлы быстрее И-И-горя! Вирус на взводе!",
    "en": "Connect the nodes faster than Ee-Ee-gor! Virus armed!"
  },
  {
    "id": "voice_v280_20",
    "category": "voice",
    "ru": "Мой фаервол пал! Ты хакер высшего ранга!",
    "en": "My firewall fell! You are an elite hacker!"
  },
  {
    "id": "voice_v280_21",
    "category": "voice",
    "ru": "Цепь замкнута! Сеть принадлежит И-И-горю!",
    "en": "Circuit closed! The grid belongs to Ee-Ee-gor!"
  },
  {
    "id": "games_selector_v280_01",
    "category": "games_selector",
    "ru": "Тетрис-Дуэль 84",
    "en": "Tetris Duel 84"
  },
  {
    "id": "games_selector_v280_02",
    "category": "games_selector",
    "ru": "Меха-Сумо",
    "en": "Mecha Sumo"
  },
  {
    "id": "games_selector_v280_03",
    "category": "games_selector",
    "ru": "Кибер-Волейбол",
    "en": "Cyber Volley"
  },
  {
    "id": "games_selector_v280_04",
    "category": "games_selector",
    "ru": "Глитч-Ралли",
    "en": "Glitch Rally"
  },
  {
    "id": "games_selector_v280_05",
    "category": "games_selector",
    "ru": "Магнит-Футбол",
    "en": "Magnet Soccer"
  },
  {
    "id": "games_selector_v280_06",
    "category": "games_selector",
    "ru": "Кибер-Башни",
    "en": "Cyber Towers"
  },
  {
    "id": "games_selector_v280_07",
    "category": "games_selector",
    "ru": "Гонка Хакер-Сетка",
    "en": "Circuit Duel"
  },
  {
    "id": "games_selector_v280_08",
    "category": "games_selector",
    "ru": "2 стакана и мусор-линии",
    "en": "Twin wells & garbage lines"
  },
  {
    "id": "games_selector_v280_09",
    "category": "games_selector",
    "ru": "Ринг сжимается 1 на 1",
    "en": "Shrinking ring 1v1"
  },
  {
    "id": "games_selector_v280_10",
    "category": "games_selector",
    "ru": "Смэши и кольцо x2",
    "en": "Spikes & x2 bonus ring"
  },
  {
    "id": "games_selector_v280_11",
    "category": "games_selector",
    "ru": "Дрифт, нитро и масло",
    "en": "Drift, nitro & oil traps"
  },
  {
    "id": "games_selector_v280_12",
    "category": "games_selector",
    "ru": "Притяжение и порталы",
    "en": "Magnet pull & portals"
  },
  {
    "id": "games_selector_v280_13",
    "category": "games_selector",
    "ru": "Артиллерия и кратеры",
    "en": "Artillery & crater terrain"
  },
  {
    "id": "games_selector_v280_14",
    "category": "games_selector",
    "ru": "Собери ток и вирус",
    "en": "Route power & virus pulse"
  },
  {
    "id": "version_docs_v280_01",
    "category": "version_docs",
    "ru": "И-И-горь Originals · 7 новых игр (всего 22 игры)",
    "en": "I-I-Gor Originals · 7 New Games (22 Total)"
  },
  {
    "id": "version_docs_v280_02",
    "category": "version_docs",
    "ru": "7 новых авторских игр И-И-горя (всего 22 игры) во всех 3 стилях",
    "en": "7 new I-I-Gor Originals (22 games total) across all 3 visual themes"
  },
  {
    "id": "version_docs_v280_03",
    "category": "version_docs",
    "ru": "Добавлены «Тетрис-Дуэль 84» (два соседних стакана с мусорными атаками) и «Гонка Хакер-Сетка» (два поля 6×6 с вирус-импульсами).",
    "en": "Added Tetris Duel 84 (twin side-by-side wells with garbage attacks) and Circuit Duel (twin 6×6 boards with virus pulses)."
  },
  {
    "id": "version_docs_v280_04",
    "category": "version_docs",
    "ru": "Добавлены «Меха-Сумо», «Кибер-Волейбол», «Глитч-Ралли», «Магнит-Футбол» и «Кибер-Башни» с разрушаемым рельефом.",
    "en": "Added Mecha Sumo, Cyber Volley, Glitch Rally, Magnet Soccer, and Cyber Towers with destructible terrain."
  },
  {
    "id": "version_docs_v280_05",
    "category": "version_docs",
    "ru": "Все 7 новинок поддерживают 3 стиля (Atari 1972 по умолчанию, Супер Модерн, Nano Banana 3), PvP 1 на 1, Босса И-И-горя и выбор побед 1–99.",
    "en": "All 7 new titles support all 3 styles (Atari 1972 default, Super Modern, Nano Banana 3), 1v1 PvP, Boss I-I-Gor, and custom win targets 1–99."
  },
  {
    "id": "version_docs_v280_06",
    "category": "version_docs",
    "ru": "22 игры в зале",
    "en": "22 Games in Hall"
  },
  {
    "id": "version_docs_v280_07",
    "category": "version_docs",
    "ru": "14 авторских хитов И-И-горя + 8 классических хитов Atari с поддержкой 1P, И-И-горь, 2P и Онлайн 1 на 1.",
    "en": "14 I-I-Gor Originals + 8 Atari Classics supporting 1P, Boss I-I-Gor, 2P Local, and Online 1v1."
  },
  {
    "id": "version_docs_v280_08",
    "category": "version_docs",
    "ru": "Точные условия победы над боссом «И-И-горь» (все 22 игры)",
    "en": "Exact Victory Conditions vs Boss I-I-Gor (All 22 Games)"
  },
  {
    "id": "version_docs_v280_09",
    "category": "version_docs",
    "ru": "Все 22 правила и финты",
    "en": "All 22 Rules & Tricks"
  },
  {
    "id": "version_docs_v280_10",
    "category": "version_docs",
    "ru": "WASD / Стрелки — фигуры · Пробел — сброс · C — запас · Финты 1–4",
    "en": "WASD / Arrows — pieces · Space — drop · C — hold · Tricks 1–4"
  },
  {
    "id": "version_docs_v280_11",
    "category": "version_docs",
    "ru": "WASD / Стрелки — тяга · Пробел — таран · Shift — волна · Финты 1–4",
    "en": "WASD / Arrows — thrust · Space — ram · Shift — shockwave · Tricks 1–4"
  },
  {
    "id": "version_docs_v280_12",
    "category": "version_docs",
    "ru": "A/D — шаг · W — прыжок · Пробел — огненный гвоздь · Финты 1–4",
    "en": "A/D — move · W — jump · Space — flame spike · Tricks 1–4"
  },
  {
    "id": "version_docs_v280_13",
    "category": "version_docs",
    "ru": "WASD / Стрелки — дрифт · Пробел — нитро · Shift — масло · Финты 1–4",
    "en": "WASD / Arrows — drift · Space — nitro · Shift — oil · Tricks 1–4"
  },
  {
    "id": "version_docs_v280_14",
    "category": "version_docs",
    "ru": "WASD — бег · Пробел — пушечный удар · Shift — магнит · Финты 1–4",
    "en": "WASD — run · Space — cannon kick · Shift — magnet · Tricks 1–4"
  },
  {
    "id": "version_docs_v280_15",
    "category": "version_docs",
    "ru": "W/S — угол · A/D — сила · Пробел — залп · Shift — рикошет · Финты 1–4",
    "en": "W/S — angle · A/D — power · Space — fire · Shift — ricochet · Tricks 1–4"
  },
  {
    "id": "version_docs_v280_16",
    "category": "version_docs",
    "ru": "Клик / WASD + Пробел — поворот узла · Shift — вирус · Финты 1–4",
    "en": "Click / WASD + Space — rotate node · Shift — virus · Tricks 1–4"
  },
  {
    "id": "navigation_header_v280_01",
    "category": "navigation_header",
    "ru": "РЕЖИМ И-И-ГОРЬ: ПЕРЕХВАТЫ, ЧИТЫ И 14 АВТОРСКИХ ИГР",
    "en": "I-I-GOR MODE: INTERCEPTS, CHEATS & 14 ORIGINAL GAMES"
  },
  {
    "id": "navigation_header_v280_02",
    "category": "navigation_header",
    "ru": "ATARI ARCADE — 22 ЛЕГЕНДАРНЫЕ ИГРЫ",
    "en": "ATARI ARCADE — 22 LEGENDARY GAMES"
  },
  {
    "id": "navigation_header_v280_03",
    "category": "navigation_header",
    "ru": "14 хитов И-И-горя (Сквош 3D, Трон, Пинбол, Рогатка, Свет-Крой, Хоккей, Лазер, Тетрис-Дуэль, Сумо, Волейбол, Ралли, Магнит-Футбол, Башни, Хакер-Сетка) + 8 классик Atari",
    "en": "14 I-I-Gor Originals (Squash 3D, Tron, Pinball, Slingshot, Light Cut, Air Hockey, Laser, Tetris Duel, Sumo, Volley, Rally, Magnet Soccer, Towers, Circuit Duel) + 8 Atari Classics"
  },
  {
    "id": "navigation_header_v280_04",
    "category": "navigation_header",
    "ru": "· 22 игры (14 авторских хитов И-И-горя + 8 классик) · Atari 1972 / Супер Модерн / Nano Banana 3",
    "en": "· 22 Games (14 I-I-Gor Originals + 8 Classics) · Atari 1972 / Super Modern / Nano Banana 3"
  },
  {
    "id": "navigation_header_v280_05",
    "category": "navigation_header",
    "ru": "Аватарка обновлена — теперь она видна во всех 22 играх и рейтинге!",
    "en": "Avatar updated — now visible across all 22 games and the leaderboard!"
  },
  {
    "id": "navigation_header_v280_06",
    "category": "navigation_header",
    "ru": "Ваша миниатюра автоматически отображается в рейтинге бабла, в онлайне и во всех 22 играх!",
    "en": "Your thumbnail automatically appears on the Token Rich List, online lobby, and all 22 games!"
  },
  {
    "id": "navigation_header_v280_07",
    "category": "navigation_header",
    "ru": "Ставка на матч:",
    "en": "Match Wager:"
  },
  {
    "id": "navigation_header_v280_08",
    "category": "navigation_header",
    "ru": "До побед:",
    "en": "First to:"
  },
  {
    "id": "arenas_hud_v280_01",
    "category": "arenas_hud",
    "ru": "Начать",
    "en": "Start"
  },
  {
    "id": "arenas_hud_v280_02",
    "category": "arenas_hud",
    "ru": "Старт дуэли",
    "en": "Start Duel"
  },
  {
    "id": "arenas_hud_v280_03",
    "category": "arenas_hud",
    "ru": "Выйти на ринг",
    "en": "Enter Ring"
  },
  {
    "id": "arenas_hud_v280_04",
    "category": "arenas_hud",
    "ru": "На старт!",
    "en": "Start Race!"
  },
  {
    "id": "arenas_hud_v280_05",
    "category": "arenas_hud",
    "ru": "Начать взлом",
    "en": "Start Hack"
  },
  {
    "id": "arenas_hud_v280_06",
    "category": "arenas_hud",
    "ru": "Газ",
    "en": "Gas"
  },
  {
    "id": "arenas_hud_v280_07",
    "category": "arenas_hud",
    "ru": "⚡ Таран",
    "en": "⚡ Ram"
  },
  {
    "id": "arenas_hud_v280_08",
    "category": "arenas_hud",
    "ru": "🔥 Гвоздь",
    "en": "🔥 Spike"
  },
  {
    "id": "arenas_hud_v280_09",
    "category": "arenas_hud",
    "ru": "🔥 Нитро",
    "en": "🔥 Nitro"
  },
  {
    "id": "arenas_hud_v280_10",
    "category": "arenas_hud",
    "ru": "⚽ Удар",
    "en": "⚽ Kick"
  },
  {
    "id": "arenas_hud_v280_11",
    "category": "arenas_hud",
    "ru": "💥 Залп",
    "en": "💥 Fire"
  },
  {
    "id": "arenas_hud_v280_12",
    "category": "arenas_hud",
    "ru": "⚡ Вирус-импульс",
    "en": "⚡ Virus Pulse"
  },
  {
    "id": "arenas_hud_v280_13",
    "category": "arenas_hud",
    "ru": "Финты Тетриса И-И-горя (1–4)",
    "en": "Tetris Duel Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_14",
    "category": "arenas_hud",
    "ru": "Финты Меха-Сумо (1–4)",
    "en": "Mecha Sumo Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_15",
    "category": "arenas_hud",
    "ru": "Финты Кибер-Волейбола (1–4)",
    "en": "Cyber Volley Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_16",
    "category": "arenas_hud",
    "ru": "Финты Глитч-Ралли (1–4)",
    "en": "Glitch Rally Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_17",
    "category": "arenas_hud",
    "ru": "Финты Магнит-Футбола (1–4)",
    "en": "Magnet Soccer Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_18",
    "category": "arenas_hud",
    "ru": "Финты Кибер-Башен (1–4)",
    "en": "Cyber Towers Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_19",
    "category": "arenas_hud",
    "ru": "Финты Хакер-Сетки (1–4)",
    "en": "Circuit Duel Tricks (1–4)"
  },
  {
    "id": "arenas_hud_v280_20",
    "category": "arenas_hud",
    "ru": "1 · Срез −2 (35%)",
    "en": "1 · Slice −2 (35%)"
  },
  {
    "id": "arenas_hud_v280_21",
    "category": "arenas_hud",
    "ru": "2 · Слой-Мо (30%)",
    "en": "2 · Slow-Mo (30%)"
  },
  {
    "id": "arenas_hud_v280_22",
    "category": "arenas_hud",
    "ru": "3 · Мороз (45%)",
    "en": "3 · Freeze (45%)"
  },
  {
    "id": "arenas_hud_v280_23",
    "category": "arenas_hud",
    "ru": "4 · Бомба +3 (40%)",
    "en": "4 · Garbage +3 (40%)"
  },
  {
    "id": "arenas_hud_v280_24",
    "category": "arenas_hud",
    "ru": "1 · Титан x2 (35%)",
    "en": "1 · Titan x2 (35%)"
  },
  {
    "id": "arenas_hud_v280_25",
    "category": "arenas_hud",
    "ru": "2 · Нова (35%)",
    "en": "2 · Nova (35%)"
  },
  {
    "id": "arenas_hud_v280_26",
    "category": "arenas_hud",
    "ru": "4 · Якорь (30%)",
    "en": "4 · Anchor (30%)"
  },
  {
    "id": "arenas_hud_v280_27",
    "category": "arenas_hud",
    "ru": "1 · Метеор (30%)",
    "en": "1 · Meteor (30%)"
  },
  {
    "id": "arenas_hud_v280_28",
    "category": "arenas_hud",
    "ru": "2 · Купол x2 (35%)",
    "en": "2 · Dome x2 (35%)"
  },
  {
    "id": "arenas_hud_v280_29",
    "category": "arenas_hud",
    "ru": "4 · Грави-сброс (40%)",
    "en": "4 · Grav-Drop (40%)"
  },
  {
    "id": "arenas_hud_v280_30",
    "category": "arenas_hud",
    "ru": "1 · Нитро x2 (30%)",
    "en": "1 · Nitro x2 (30%)"
  },
  {
    "id": "arenas_hud_v280_31",
    "category": "arenas_hud",
    "ru": "2 · Масло (25%)",
    "en": "2 · Oil Slick (25%)"
  },
  {
    "id": "arenas_hud_v280_32",
    "category": "arenas_hud",
    "ru": "4 · Таран-Щит (35%)",
    "en": "4 · Ram Shield (35%)"
  },
  {
    "id": "arenas_hud_v280_33",
    "category": "arenas_hud",
    "ru": "1 · Пушка x1.5 (30%)",
    "en": "1 · Cannon x1.5 (30%)"
  },
  {
    "id": "arenas_hud_v280_34",
    "category": "arenas_hud",
    "ru": "2 · Щит ворот (35%)",
    "en": "2 · Goal Shield (35%)"
  },
  {
    "id": "arenas_hud_v280_35",
    "category": "arenas_hud",
    "ru": "4 · Вихрь (40%)",
    "en": "4 · Vortex (40%)"
  },
  {
    "id": "arenas_hud_v280_36",
    "category": "arenas_hud",
    "ru": "1 · Мега x2 (30%)",
    "en": "1 · Mega x2 (30%)"
  },
  {
    "id": "arenas_hud_v280_37",
    "category": "arenas_hud",
    "ru": "2 · Купол (35%)",
    "en": "2 · Dome (35%)"
  },
  {
    "id": "arenas_hud_v280_38",
    "category": "arenas_hud",
    "ru": "4 · Залп x3 (40%)",
    "en": "4 · Salvo x3 (40%)"
  },
  {
    "id": "arenas_hud_v280_39",
    "category": "arenas_hud",
    "ru": "1 · Авто +2 (35%)",
    "en": "1 · Auto +2 (35%)"
  },
  {
    "id": "arenas_hud_v280_40",
    "category": "arenas_hud",
    "ru": "2 · Фаервол (30%)",
    "en": "2 · Firewall (30%)"
  },
  {
    "id": "arenas_hud_v280_41",
    "category": "arenas_hud",
    "ru": "4 · Вирус x4 (40%)",
    "en": "4 · Virus x4 (40%)"
  },
  {
    "id": "arenas_hud_v280_42",
    "category": "arenas_hud",
    "ru": "СТАКАН И-И-ГОРЯ РАЗГРОМЛЕН!",
    "en": "I-I-GOR'S WELL CRUSHED!"
  },
  {
    "id": "arenas_hud_v280_43",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В ТЕТРИС-ДУЭЛИ!",
    "en": "TETRIS DUEL VICTORY!"
  },
  {
    "id": "arenas_hud_v280_44",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАВАЛИЛ ТВОЙ СТАКАН!",
    "en": "I-I-GOR TOPPED OUT YOUR WELL!"
  },
  {
    "id": "arenas_hud_v280_45",
    "category": "arenas_hud",
    "ru": "ПОРАЖЕНИЕ В ДУЭЛИ!",
    "en": "DUEL DEFEAT!"
  },
  {
    "id": "arenas_hud_v280_46",
    "category": "arenas_hud",
    "ru": "ИГРОК 1 ЗАВАЛИЛ СОПЕРНИКА! +1",
    "en": "PLAYER 1 TOPPED OUT RIVAL! +1"
  },
  {
    "id": "arenas_hud_v280_47",
    "category": "arenas_hud",
    "ru": "РАУНД ЗА ТОБОЙ! +1",
    "en": "ROUND WON! +1"
  },
  {
    "id": "arenas_hud_v280_48",
    "category": "arenas_hud",
    "ru": "ИГРОК 2 ЗАВАЛИЛ СОПЕРНИКА! +1",
    "en": "PLAYER 2 TOPPED OUT RIVAL! +1"
  },
  {
    "id": "arenas_hud_v280_49",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАБРАЛ РАУНД!",
    "en": "I-I-GOR TOOK THE ROUND!"
  },
  {
    "id": "arenas_hud_v280_50",
    "category": "arenas_hud",
    "ru": "СОПЕРНИК ЗАБРАЛ РАУНД!",
    "en": "RIVAL TOOK THE ROUND!"
  },
  {
    "id": "arenas_hud_v280_51",
    "category": "arenas_hud",
    "ru": "⚡ ТЕТРИС x4! +4 МУСОРНЫХ РЯДА!",
    "en": "⚡ TETRIS x4! +4 GARBAGE LINES!"
  },
  {
    "id": "arenas_hud_v280_52",
    "category": "arenas_hud",
    "ru": "💥 СОПЕРНИК ПРОБИЛ ТЕТРИС x4!",
    "en": "💥 RIVAL LANDED TETRIS x4!"
  },
  {
    "id": "arenas_hud_v280_53",
    "category": "arenas_hud",
    "ru": "⚡ ЛАЗЕР-СРЕЗ! −2 НИЖНИХ РЯДА!",
    "en": "⚡ LASER SLICE! −2 BOTTOM ROWS!"
  },
  {
    "id": "arenas_hud_v280_54",
    "category": "arenas_hud",
    "ru": "🛡 ЗАМЕДЛЕНИЕ ГРАВИТАЦИИ! (5.5с)",
    "en": "🛡 GRAVITY SLOW-MO! (5.5s)"
  },
  {
    "id": "arenas_hud_v280_55",
    "category": "arenas_hud",
    "ru": "❄ СТАКАН И-И-ГОРЯ ЗАМОРОЖЕН! (4.2с)",
    "en": "❄ I-I-GOR'S WELL FROZEN! (4.2s)"
  },
  {
    "id": "arenas_hud_v280_56",
    "category": "arenas_hud",
    "ru": "💣 МУСОРНАЯ БОМБА И-И-ГОРЮ! +3 РЯДА!",
    "en": "💣 GARBAGE BOMB ON I-I-GOR! +3 ROWS!"
  },
  {
    "id": "arenas_hud_v280_57",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ГЛИТЧ-ФИГУРА В СЛЕДУЮЩЕМ ХОДЕ!",
    "en": "I-I-GOR: GLITCH PIECE NEXT!"
  },
  {
    "id": "arenas_hud_v280_58",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: СБРОС МУСОРНЫХ БЛОКОВ (+2)!",
    "en": "I-I-GOR: GARBAGE BLOCK DROP (+2)!"
  },
  {
    "id": "arenas_hud_v280_59",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ПОМЕХИ ЭКРАНА!",
    "en": "I-I-GOR: SCREEN INTERFERENCE!"
  },
  {
    "id": "arenas_hud_v280_60",
    "category": "arenas_hud",
    "ru": "🔥 ТИТАН-МАССА x2! (5.2с)",
    "en": "🔥 TITAN MASS x2! (5.2s)"
  },
  {
    "id": "arenas_hud_v280_61",
    "category": "arenas_hud",
    "ru": "💥 МЕГА-УДАРНАЯ ВОЛНА!",
    "en": "💥 MEGA SHOCKWAVE!"
  },
  {
    "id": "arenas_hud_v280_62",
    "category": "arenas_hud",
    "ru": "❄ МЕХ И-И-ГОРЯ ЗАМОРОЖЕН! (4с)",
    "en": "❄ I-I-GOR'S MECH FROZEN! (4s)"
  },
  {
    "id": "arenas_hud_v280_63",
    "category": "arenas_hud",
    "ru": "🛡 МАГНИТНЫЙ ЯКОРЬ! НЕТ ОТБРОСА! (4.8с)",
    "en": "🛡 MAGNETIC ANCHOR! ZERO KNOCKBACK! (4.8s)"
  },
  {
    "id": "arenas_hud_v280_64",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СБРОШЕН В ПРОПАСТЬ!",
    "en": "I-I-GOR THROWN INTO THE ABYSS!"
  },
  {
    "id": "arenas_hud_v280_65",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В МЕХА-СУМО!",
    "en": "MECHA SUMO VICTORY!"
  },
  {
    "id": "arenas_hud_v280_66",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ВЫТОЛКНУЛ ТЕБЯ!",
    "en": "I-I-GOR RINGED YOU OUT!"
  },
  {
    "id": "arenas_hud_v280_67",
    "category": "arenas_hud",
    "ru": "ПОРАЖЕНИЕ НА РИНГЕ!",
    "en": "RING DEFEAT!"
  },
  {
    "id": "arenas_hud_v280_68",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: СУПЕР-ТЯЖЁЛАЯ БРОНЯ x2!",
    "en": "I-I-GOR: SUPER-HEAVY ARMOR x2!"
  },
  {
    "id": "arenas_hud_v280_69",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: КОЛЬЦО МАГНИТНЫХ МИН!",
    "en": "I-I-GOR: RING OF MAGNETIC MINES!"
  },
  {
    "id": "arenas_hud_v280_70",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ТЯГА К КРАЮ ПРОПАСТИ!",
    "en": "I-I-GOR: GRAVITY PULL TO THE EDGE!"
  },
  {
    "id": "arenas_hud_v280_71",
    "category": "arenas_hud",
    "ru": "ИГРОК 1 ВЫТОЛКНУЛ P2! +1",
    "en": "PLAYER 1 RINGED OUT P2! +1"
  },
  {
    "id": "arenas_hud_v280_72",
    "category": "arenas_hud",
    "ru": "НОКАУТ ЗА КРАЙ! +1",
    "en": "RING-OUT KNOCKOUT! +1"
  },
  {
    "id": "arenas_hud_v280_73",
    "category": "arenas_hud",
    "ru": "ИГРОК 2 ВЫТОЛКНУЛ P1! +1",
    "en": "PLAYER 2 RINGED OUT P1! +1"
  },
  {
    "id": "arenas_hud_v280_74",
    "category": "arenas_hud",
    "ru": "ВЫЛЕТ ЗА КРАЙ РИНГА!",
    "en": "KNOCKED OFF THE RING!"
  },
  {
    "id": "arenas_hud_v280_75",
    "category": "arenas_hud",
    "ru": "🔥 СУПЕР-ГВОЗДЬ!",
    "en": "🔥 SUPER SPIKE!"
  },
  {
    "id": "arenas_hud_v280_76",
    "category": "arenas_hud",
    "ru": "⚡ МОЩНОЕ ГАШЕНИЕ!",
    "en": "⚡ POWER SPIKE!"
  },
  {
    "id": "arenas_hud_v280_77",
    "category": "arenas_hud",
    "ru": "🔥 МЕТЕОР-ГВОЗДЬ x2! (6с)",
    "en": "🔥 METEOR SPIKE x2! (6s)"
  },
  {
    "id": "arenas_hud_v280_78",
    "category": "arenas_hud",
    "ru": "🛡 ГИГАНТСКИЙ КУПОЛ! (6с)",
    "en": "🛡 GIANT DOME! (6s)"
  },
  {
    "id": "arenas_hud_v280_79",
    "category": "arenas_hud",
    "ru": "⚡ СБРОС ГРАВИТАЦИИ НА ПОЛЕ БОССА!",
    "en": "⚡ GRAVITY DROP ON BOSS COURT!"
  },
  {
    "id": "arenas_hud_v280_80",
    "category": "arenas_hud",
    "ru": "СЕТКА И-И-ГОРЯ ПРОБИТА!",
    "en": "I-I-GOR'S COURT SMASHED!"
  },
  {
    "id": "arenas_hud_v280_81",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В КИБЕР-ВОЛЕЙБОЛЕ!",
    "en": "CYBER VOLLEY VICTORY!"
  },
  {
    "id": "arenas_hud_v280_82",
    "category": "arenas_hud",
    "ru": "ПОРАЖЕНИЕ НА КОРТЕ!",
    "en": "COURT DEFEAT!"
  },
  {
    "id": "arenas_hud_v280_83",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: СДВИГ ЛАЗЕРНОЙ СЕТКИ!",
    "en": "I-I-GOR: LASER NET SHIFT!"
  },
  {
    "id": "arenas_hud_v280_84",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ЛУННАЯ ГРАВИТАЦИЯ!",
    "en": "I-I-GOR: LUNAR GRAVITY!"
  },
  {
    "id": "arenas_hud_v280_85",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: КРУЧЁНАЯ ПЛАЗМА-ПОДАЧА!",
    "en": "I-I-GOR: CURVED PLASMA SERVE!"
  },
  {
    "id": "arenas_hud_v280_86",
    "category": "arenas_hud",
    "ru": "✨ КОЛЬЦО ЭНЕРГИИ! РОЗЫГРЫШ = x2 ОЧКА!",
    "en": "✨ POWER RING! RALLY = x2 POINTS!"
  },
  {
    "id": "arenas_hud_v280_87",
    "category": "arenas_hud",
    "ru": "🔥 ДВОЙНОЕ ОЧКО! +2",
    "en": "🔥 DOUBLE POINT! +2"
  },
  {
    "id": "arenas_hud_v280_88",
    "category": "arenas_hud",
    "ru": "ОЧКО ИГРОКУ 1! +1",
    "en": "POINT PLAYER 1! +1"
  },
  {
    "id": "arenas_hud_v280_89",
    "category": "arenas_hud",
    "ru": "🔥 ДВОЙНОЕ ОЧКО P2! +2",
    "en": "🔥 DOUBLE POINT P2! +2"
  },
  {
    "id": "arenas_hud_v280_90",
    "category": "arenas_hud",
    "ru": "ОЧКО ИГРОКУ 2! +1",
    "en": "POINT PLAYER 2! +1"
  },
  {
    "id": "arenas_hud_v280_91",
    "category": "arenas_hud",
    "ru": "МЯЧ НА ТВОЕЙ ПОЛОВИНЕ!",
    "en": "BALL DOWN ON YOUR COURT!"
  },
  {
    "id": "arenas_hud_v280_92",
    "category": "arenas_hud",
    "ru": "НЕОНОВЫЙ ОВАЛ",
    "en": "NEON OVAL"
  },
  {
    "id": "arenas_hud_v280_93",
    "category": "arenas_hud",
    "ru": "КИБЕР-ШПИЛЬКА",
    "en": "CYBER HAIRPIN"
  },
  {
    "id": "arenas_hud_v280_94",
    "category": "arenas_hud",
    "ru": "ТУРБО-СЕРПАНТИН",
    "en": "TURBO SERPENTINE"
  },
  {
    "id": "arenas_hud_v280_95",
    "category": "arenas_hud",
    "ru": "🔥 СУПЕР-НИТРО x2! (4.5с)",
    "en": "🔥 SUPER NITRO x2! (4.5s)"
  },
  {
    "id": "arenas_hud_v280_96",
    "category": "arenas_hud",
    "ru": "🛢 МАСЛЯНАЯ ЛОВУШКА НА ТРАССЕ!",
    "en": "🛢 OIL SLICK DROPPED ON TRACK!"
  },
  {
    "id": "arenas_hud_v280_97",
    "category": "arenas_hud",
    "ru": "❄ ЭМИ-ЗАМОРОЗКА БОЛИДА И-И-ГОРЯ! (3.8с)",
    "en": "❄ EMP-FROZE I-I-GOR'S RACER! (3.8s)"
  },
  {
    "id": "arenas_hud_v280_98",
    "category": "arenas_hud",
    "ru": "🛡 ТАРАН-ЩИТ + АНТИ-ЗАНОС! (5с)",
    "en": "🛡 RAM SHIELD + ANTI-DRIFT! (5s)"
  },
  {
    "id": "arenas_hud_v280_99",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ОСТАЛСЯ В ПЫЛИ!",
    "en": "I-I-GOR LEFT IN THE DUST!"
  },
  {
    "id": "arenas_hud_v280_100",
    "category": "arenas_hud",
    "ru": "ЧЕМПИОН ГЛИТЧ-РАЛЛИ!",
    "en": "GLITCH RALLY CHAMPION!"
  },
  {
    "id": "arenas_hud_v280_101",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ФИНИШИРОВАЛ ПЕРВЫМ!",
    "en": "I-I-GOR FINISHED FIRST!"
  },
  {
    "id": "arenas_hud_v280_102",
    "category": "arenas_hud",
    "ru": "ПОРАЖЕНИЕ НА ТРАССЕ!",
    "en": "TRACK DEFEAT!"
  },
  {
    "id": "arenas_hud_v280_103",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: СБРОС МАСЛЯНОГО ПЯТНА!",
    "en": "I-I-GOR: OIL SLICK DROP!"
  },
  {
    "id": "arenas_hud_v280_104",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ЭМИ-ТОРМОЗ ТВОЕГО МОТОРА!",
    "en": "I-I-GOR: EMP ENGINE BRAKE!"
  },
  {
    "id": "arenas_hud_v280_105",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ТУРБО-ФОРСАЖ БОССА!",
    "en": "I-I-GOR: BOSS TURBO OVERDRIVE!"
  },
  {
    "id": "arenas_hud_v280_106",
    "category": "arenas_hud",
    "ru": "🏁 ИГРОК 1 ВЗЯЛ КРУГ! +1",
    "en": "🏁 PLAYER 1 WON THE LAP! +1"
  },
  {
    "id": "arenas_hud_v280_107",
    "category": "arenas_hud",
    "ru": "🏁 ФИНИШ! КРУГ ТВОЙ! +1",
    "en": "🏁 FINISH! LAP WON! +1"
  },
  {
    "id": "arenas_hud_v280_108",
    "category": "arenas_hud",
    "ru": "🏁 ИГРОК 2 ВЗЯЛ КРУГ! +1",
    "en": "🏁 PLAYER 2 WON THE LAP! +1"
  },
  {
    "id": "arenas_hud_v280_109",
    "category": "arenas_hud",
    "ru": "🏁 СОПЕРНИК ВЗЯЛ КРУГ!",
    "en": "🏁 RIVAL WON THE LAP!"
  },
  {
    "id": "arenas_hud_v280_110",
    "category": "arenas_hud",
    "ru": "🔥 ПУШЕЧНЫЙ УДАР x1.5! (5.5с)",
    "en": "🔥 CANNON KICK x1.5! (5.5s)"
  },
  {
    "id": "arenas_hud_v280_111",
    "category": "arenas_hud",
    "ru": "🛡 СИЛОВОЙ ЩИТ ВОРОТ! (5.5с)",
    "en": "🛡 GOAL FORCE SHIELD! (5.5s)"
  },
  {
    "id": "arenas_hud_v280_112",
    "category": "arenas_hud",
    "ru": "🧲 МАГНИТНЫЙ ВИХРЬ В ВОРОТА БОССА! (4.5с)",
    "en": "🧲 MAGNET VORTEX INTO BOSS GOAL! (4.5s)"
  },
  {
    "id": "arenas_hud_v280_113",
    "category": "arenas_hud",
    "ru": "ВОРОТА И-И-ГОРЯ РАЗГРОМЛЕНЫ!",
    "en": "I-I-GOR'S GOAL DEMOLISHED!"
  },
  {
    "id": "arenas_hud_v280_114",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В МАГНИТ-ФУТБОЛЕ!",
    "en": "MAGNET SOCCER VICTORY!"
  },
  {
    "id": "arenas_hud_v280_115",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАБРАЛ КУБОК!",
    "en": "I-I-GOR CLAIMED THE CUP!"
  },
  {
    "id": "arenas_hud_v280_116",
    "category": "arenas_hud",
    "ru": "ПОРАЖЕНИЕ НА СТАДИОНЕ!",
    "en": "STADIUM DEFEAT!"
  },
  {
    "id": "arenas_hud_v280_117",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: БЕТОННЫЙ БАРЬЕР ВОРОТ!",
    "en": "I-I-GOR: CONCRETE GOAL BARRIER!"
  },
  {
    "id": "arenas_hud_v280_118",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: МАГНИТНЫЙ ОТБРОС МЯЧА!",
    "en": "I-I-GOR: MAGNETIC BALL REPEL!"
  },
  {
    "id": "arenas_hud_v280_119",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: БЛОКИРОВКА ТЕЛЕПОРТОВ!",
    "en": "I-I-GOR: WARP PORTALS LOCKED!"
  },
  {
    "id": "arenas_hud_v280_120",
    "category": "arenas_hud",
    "ru": "⚽ ГОООЛ ИГРОКА 2! +1",
    "en": "⚽ PLAYER 2 GOOOAL! +1"
  },
  {
    "id": "arenas_hud_v280_121",
    "category": "arenas_hud",
    "ru": "⚽ ГОЛ В ТВОИ ВОРОТА!",
    "en": "⚽ GOAL CONCEDED!"
  },
  {
    "id": "arenas_hud_v280_122",
    "category": "arenas_hud",
    "ru": "⚽ ГОООЛ! +1",
    "en": "⚽ GOOOAL! +1"
  },
  {
    "id": "arenas_hud_v280_123",
    "category": "arenas_hud",
    "ru": "🔥 МЕГА-СНАРЯД x2 ЗАРЯЖЕН!",
    "en": "🔥 MEGA SHELL x2 LOADED!"
  },
  {
    "id": "arenas_hud_v280_124",
    "category": "arenas_hud",
    "ru": "🛡 ЭНЕРГОКУПОЛ БАШНИ (+2 ХИТА)!",
    "en": "🛡 TOWER ENERGY DOME (+2 HITS)!"
  },
  {
    "id": "arenas_hud_v280_125",
    "category": "arenas_hud",
    "ru": "❄ ПУШКА И-И-ГОРЯ ЗАМОРОЖЕНА! (4.2с)",
    "en": "❄ I-I-GOR'S CANNON FROZEN! (4.2s)"
  },
  {
    "id": "arenas_hud_v280_126",
    "category": "arenas_hud",
    "ru": "✨ ТРОЙНОЙ РИКОШЕТ-ЗАЛП!",
    "en": "✨ TRIPLE RICOCHET SALVO!"
  },
  {
    "id": "arenas_hud_v280_127",
    "category": "arenas_hud",
    "ru": "ЦИТАДЕЛЬ И-И-ГОРЯ ПОВЕРЖЕНА!",
    "en": "I-I-GOR'S CITADEL TOPPLED!"
  },
  {
    "id": "arenas_hud_v280_128",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В КИБЕР-БАШНЯХ!",
    "en": "CYBER TOWERS VICTORY!"
  },
  {
    "id": "arenas_hud_v280_129",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ СНЁС ТВОЮ БАШНЮ!",
    "en": "I-I-GOR LEVELLED YOUR TOWER!"
  },
  {
    "id": "arenas_hud_v280_130",
    "category": "arenas_hud",
    "ru": "БАШНЯ РАЗРУШЕНА!",
    "en": "TOWER DESTROYED!"
  },
  {
    "id": "arenas_hud_v280_131",
    "category": "arenas_hud",
    "ru": "⚡ РИКОШЕТ-СНАРЯД P1 ГОТОВ!",
    "en": "⚡ P1 RICOCHET SHELL ARMED!"
  },
  {
    "id": "arenas_hud_v280_132",
    "category": "arenas_hud",
    "ru": "⚡ РИКОШЕТ-СНАРЯД P2 ГОТОВ!",
    "en": "⚡ P2 RICOCHET SHELL ARMED!"
  },
  {
    "id": "arenas_hud_v280_133",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: УРАГАННЫЙ СДВИГ ВЕТРА!",
    "en": "I-I-GOR: HURRICANE WIND SHIFT!"
  },
  {
    "id": "arenas_hud_v280_134",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: ЭНЕРГОЩИТ ЦИТАДЕЛИ!",
    "en": "I-I-GOR: CITADEL ENERGY SHIELD!"
  },
  {
    "id": "arenas_hud_v280_135",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: КАССЕТНЫЙ ЗАЛП x3!",
    "en": "I-I-GOR: CLUSTER SALVO x3!"
  },
  {
    "id": "arenas_hud_v280_136",
    "category": "arenas_hud",
    "ru": "🛡 ЭНЕРГОЩИТ ПОГЛОТИЛ УДАР!",
    "en": "🛡 ENERGY SHIELD ABSORBED HIT!"
  },
  {
    "id": "arenas_hud_v280_137",
    "category": "arenas_hud",
    "ru": "СЕТЬ И-И-ГОРЯ ВЗЛОМАНА!",
    "en": "I-I-GOR'S GRID HACKED!"
  },
  {
    "id": "arenas_hud_v280_138",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В ХАКЕР-СЕТКЕ!",
    "en": "CIRCUIT DUEL VICTORY!"
  },
  {
    "id": "arenas_hud_v280_139",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАМКНУЛ ЯДРО ПЕРВЫМ!",
    "en": "I-I-GOR CLOSED THE CORE FIRST!"
  },
  {
    "id": "arenas_hud_v280_140",
    "category": "arenas_hud",
    "ru": "СОПЕРНИК ВЗЛОМАЛ СЕТЬ!",
    "en": "RIVAL HACKED THE GRID!"
  },
  {
    "id": "arenas_hud_v280_141",
    "category": "arenas_hud",
    "ru": "⚡ ИГРОК 1 ЗАМКНУЛ ЦЕПЬ! +1",
    "en": "⚡ PLAYER 1 CLOSED CIRCUIT! +1"
  },
  {
    "id": "arenas_hud_v280_142",
    "category": "arenas_hud",
    "ru": "⚡ ЦЕПЬ ЗАМКНУТА! +1",
    "en": "⚡ CIRCUIT COMPLETE! +1"
  },
  {
    "id": "arenas_hud_v280_143",
    "category": "arenas_hud",
    "ru": "⚡ ИГРОК 2 ЗАМКНУЛ ЦЕПЬ! +1",
    "en": "⚡ PLAYER 2 CLOSED CIRCUIT! +1"
  },
  {
    "id": "arenas_hud_v280_144",
    "category": "arenas_hud",
    "ru": "⚡ СОПЕРНИК ЗАМКНУЛ ЦЕПЬ!",
    "en": "⚡ RIVAL CLOSED THE CIRCUIT!"
  },
  {
    "id": "arenas_hud_v280_145",
    "category": "arenas_hud",
    "ru": "ЗАРЯДИ ВИРУС-ИМПУЛЬС ДО 100%!",
    "en": "CHARGE VIRUS PULSE TO 100%!"
  },
  {
    "id": "arenas_hud_v280_146",
    "category": "arenas_hud",
    "ru": "🛡 ФАЕРВОЛ ЗАБЛОКИРОВАЛ ВИРУС!",
    "en": "🛡 FIREWALL BLOCKED VIRUS!"
  },
  {
    "id": "arenas_hud_v280_147",
    "category": "arenas_hud",
    "ru": "⚡ ВИРУС-ИМПУЛЬС СБИЛ УЗЛЫ СОПЕРНИКА!",
    "en": "⚡ VIRUS PULSE SCRAMBLED RIVAL NODES!"
  },
  {
    "id": "arenas_hud_v280_148",
    "category": "arenas_hud",
    "ru": "💥 ВИРУС-АТАКА ПО ТВОЕЙ СЕТИ!",
    "en": "💥 VIRUS ATTACK HIT YOUR GRID!"
  },
  {
    "id": "arenas_hud_v280_149",
    "category": "arenas_hud",
    "ru": "⚡ АВТО-СБОРКА +2 УЗЛА!",
    "en": "⚡ AUTO-SOLVE +2 NODES!"
  },
  {
    "id": "arenas_hud_v280_150",
    "category": "arenas_hud",
    "ru": "🛡 ФАЕРВОЛ ОТ ВИРУСОВ! (6с)",
    "en": "🛡 ANTI-VIRUS FIREWALL! (6s)"
  },
  {
    "id": "arenas_hud_v280_151",
    "category": "arenas_hud",
    "ru": "❄ СЕТЬ И-И-ГОРЯ ЗАМОРОЖЕНА! (4.2с)",
    "en": "❄ I-I-GOR'S GRID FROZEN! (4.2s)"
  },
  {
    "id": "arenas_hud_v280_152",
    "category": "arenas_hud",
    "ru": "💥 ВИРУС-ШТОРМ! СБИТО 4 УЗЛА БОССА!",
    "en": "💥 VIRUS STORM! 4 BOSS NODES SCRAMBLED!"
  },
  {
    "id": "games_selector_v290_001",
    "category": "games_selector",
    "ru": "Обыграй босса И-И-горя до",
    "en": "Beat Boss Ee-Ee-gor to"
  },
  {
    "id": "games_selector_v290_002",
    "category": "games_selector",
    "ru": "Раз в день · 00:05 UTC",
    "en": "Daily · 00:05 UTC"
  },
  {
    "id": "games_selector_v290_003",
    "category": "games_selector",
    "ru": "Готов к выпуску дня",
    "en": "Ready for today's drop"
  },
  {
    "id": "games_selector_v290_004",
    "category": "games_selector",
    "ru": "Ежедневный ИИ-Агент игр",
    "en": "Daily Arcade Scout Agent"
  },
  {
    "id": "games_selector_v290_005",
    "category": "games_selector",
    "ru": "Игра дня:",
    "en": "Today's forged hit:"
  },
  {
    "id": "games_selector_v290_006",
    "category": "games_selector",
    "ru": "вдохновлена",
    "en": "inspired by"
  },
  {
    "id": "games_selector_v290_007",
    "category": "games_selector",
    "ru": "Ищем необычный хит дня в сети и собираем игру в нашем стиле...",
    "en": "Searching trending unusual arcade games and forging today's playable hit..."
  },
  {
    "id": "games_selector_v290_008",
    "category": "games_selector",
    "ru": "Раз в день ищет необычную популярную аркаду и собирает игру в нашем стиле.",
    "en": "Scouts one unusual hit arcade game daily via web search and builds it in our style."
  },
  {
    "id": "games_selector_v290_009",
    "category": "games_selector",
    "ru": "Идея для агента (напр. диски)",
    "en": "Optional genre hint (e.g. disc duel)"
  },
  {
    "id": "games_selector_v290_010",
    "category": "games_selector",
    "ru": "Подсказка темы для ИИ-агента",
    "en": "Optional theme hint for daily agent"
  },
  {
    "id": "games_selector_v290_011",
    "category": "games_selector",
    "ru": "Создаю игру...",
    "en": "Forging..."
  },
  {
    "id": "games_selector_v290_012",
    "category": "games_selector",
    "ru": "Найти новую игру",
    "en": "Scout New Game"
  },
  {
    "id": "games_selector_v290_013",
    "category": "games_selector",
    "ru": "Создать игру дня",
    "en": "Forge Today's Game"
  },
  {
    "id": "games_selector_v290_014",
    "category": "games_selector",
    "ru": "Классика Atari (8)",
    "en": "Atari Classics (8)"
  },
  {
    "id": "games_selector_v290_015",
    "category": "games_selector",
    "ru": "Нажмите ❤️ на карточке, чтобы добавить игру в избранное",
    "en": "Click ❤️ on any card to pin your favorites"
  },
  {
    "id": "games_selector_v290_016",
    "category": "games_selector",
    "ru": "В избранном пока пусто — нажмите на сердечко ❤️ прямо на карточке любой игры.",
    "en": "No favorite games yet — tap the heart icon on any game card to save it here."
  },
  {
    "id": "games_selector_v290_017",
    "category": "games_selector",
    "ru": "Пока нет игр от ежедневного агента — нажмите «Создать игру дня» выше!",
    "en": "No daily agent games yet — click 'Forge Today's Game' above to scout and build one!"
  },
  {
    "id": "games_selector_v290_018",
    "category": "games_selector",
    "ru": "В избранном",
    "en": "In favorites"
  },
  {
    "id": "games_selector_v290_019",
    "category": "games_selector",
    "ru": "В избранное",
    "en": "Add to favorites"
  },
  {
    "id": "games_selector_v290_020",
    "category": "games_selector",
    "ru": "Лайк",
    "en": "Like"
  },
  {
    "id": "games_selector_v290_021",
    "category": "games_selector",
    "ru": "И-И-горь (14)",
    "en": "I-I-Gor (14)"
  },
  {
    "id": "arenas_hud_v290_001",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ ЗАБРАЛ ИГРУ ДНЯ!",
    "en": "I-I-GOR CLAIMED THE DAILY GAME!"
  },
  {
    "id": "arenas_hud_v290_002",
    "category": "arenas_hud",
    "ru": "ПОРАЖЕНИЕ НА АРЕНЕ!",
    "en": "DEFEAT ON THE ARENA!"
  },
  {
    "id": "arenas_hud_v290_003",
    "category": "arenas_hud",
    "ru": "⚡ СЕТКА P1 СОБРАНА! +1",
    "en": "⚡ P1 GRID COMPLETE! +1"
  },
  {
    "id": "arenas_hud_v290_004",
    "category": "arenas_hud",
    "ru": "⚡ СЕТКА P2 СОБРАНА! +1",
    "en": "⚡ P2 GRID COMPLETE! +1"
  },
  {
    "id": "arenas_hud_v290_005",
    "category": "arenas_hud",
    "ru": "🔥 ОЧКО СОПЕРНИКУ!",
    "en": "🔥 POINT TO RIVAL!"
  },
  {
    "id": "arenas_hud_v290_006",
    "category": "arenas_hud",
    "ru": "🏁 ПОДРЕЗ! РАУНД ЗА P1!",
    "en": "🏁 CUT OFF! P1 TAKES ROUND!"
  },
  {
    "id": "arenas_hud_v290_007",
    "category": "arenas_hud",
    "ru": "💥 СТОЛКНОВЕНИЕ!",
    "en": "💥 CRASH!"
  },
  {
    "id": "arenas_hud_v290_008",
    "category": "arenas_hud",
    "ru": "💥 СЛЕД ПЕРЕРЕЗАН!",
    "en": "💥 TRAIL CUT!"
  },
  {
    "id": "arenas_hud_v290_009",
    "category": "arenas_hud",
    "ru": "⚡ ИДЕАЛЬНЫЙ ПОДРЕЗ! +1",
    "en": "⚡ CLEAN CUT-OFF! +1"
  },
  {
    "id": "arenas_hud_v290_010",
    "category": "arenas_hud",
    "ru": "🔥 СОПЕРНИК ЗА РИНГОМ! +1",
    "en": "🔥 RIVAL RING-OUT! +1"
  },
  {
    "id": "arenas_hud_v290_011",
    "category": "arenas_hud",
    "ru": "💥 ВЫЛЕТ ЗА РИНГ!",
    "en": "💥 RING OUT!"
  },
  {
    "id": "arenas_hud_v290_012",
    "category": "arenas_hud",
    "ru": "💥 НОКАУТ! +1",
    "en": "💥 KNOCKOUT! +1"
  },
  {
    "id": "arenas_hud_v290_013",
    "category": "arenas_hud",
    "ru": "💥 ТЕБЯ ПОДБИЛИ!",
    "en": "💥 DIRECT HIT!"
  },
  {
    "id": "arenas_hud_v290_014",
    "category": "arenas_hud",
    "ru": "💥 МИНА НАКРЫЛА СОПЕРНИКА! +1",
    "en": "💥 MINE HIT RIVAL! +1"
  },
  {
    "id": "arenas_hud_v290_015",
    "category": "arenas_hud",
    "ru": "💥 ПОДРЫВ НА МИНЕ!",
    "en": "💥 HIT A MINE!"
  },
  {
    "id": "arenas_hud_v290_016",
    "category": "arenas_hud",
    "ru": "Запустить игру дня",
    "en": "Launch Daily Game"
  },
  {
    "id": "arenas_hud_v290_017",
    "category": "arenas_hud",
    "ru": "Энергия",
    "en": "Energy"
  },
  {
    "id": "arenas_hud_v290_018",
    "category": "arenas_hud",
    "ru": "Находка ежедневного агента",
    "en": "Daily Agent Discovery"
  },
  {
    "id": "arenas_hud_v290_019",
    "category": "arenas_hud",
    "ru": "Источники поиска:",
    "en": "Discovery sources:"
  },
  {
    "id": "arenas_hud_v290_020",
    "category": "arenas_hud",
    "ru": "Гипер-Импульс",
    "en": "Hyper Impulse"
  },
  {
    "id": "arenas_hud_v290_021",
    "category": "arenas_hud",
    "ru": "Кибер-Щит",
    "en": "Cyber Shield"
  },
  {
    "id": "arenas_hud_v290_022",
    "category": "arenas_hud",
    "ru": "Мороз Босса",
    "en": "Boss Freeze"
  },
  {
    "id": "arenas_hud_v290_023",
    "category": "arenas_hud",
    "ru": "Удар И-И-горя",
    "en": "Overdrive Burst"
  },
  {
    "id": "arenas_hud_v290_024",
    "category": "arenas_hud",
    "ru": "Неон-Дуэль Дня",
    "en": "Neon Duel Daily"
  },
  {
    "id": "arenas_hud_v290_025",
    "category": "arenas_hud",
    "ru": "Игра дня от ИИ-агента",
    "en": "Daily AI-scouted hit"
  },
  {
    "id": "arenas_hud_v290_026",
    "category": "arenas_hud",
    "ru": "Уникальная аркадная механика 1 на 1.",
    "en": "Unique 1v1 arcade twist."
  },
  {
    "id": "arenas_hud_v290_027",
    "category": "arenas_hud",
    "ru": "Агент проанализировал популярные инди-аркады и адаптировал лучшую механику в стиль Atari Arcade.",
    "en": "The daily scout analyzed trending indie arcades and adapted the best mechanic into Atari Arcade style."
  },
  {
    "id": "arenas_hud_v290_028",
    "category": "arenas_hud",
    "ru": "Обыграй соперника до нужного счёта, используя арену и спецспособность!",
    "en": "Outscore your rival using the arena hazards and your signature special ability!"
  },
  {
    "id": "arenas_hud_v290_029",
    "category": "arenas_hud",
    "ru": "WASD — движение · Пробел — действие · Shift — спецспособность · 1–4 — финты",
    "en": "WASD — move · Space — action · Shift — special · 1–4 — tricks"
  },
  {
    "id": "arenas_hud_v290_030",
    "category": "arenas_hud",
    "ru": "Турбо-Импульс",
    "en": "Turbo Pulse"
  },
  {
    "id": "arenas_hud_v290_031",
    "category": "arenas_hud",
    "ru": "ПЕРЕГРУЗКА АРЕНЫ И-И-ГОРЯ!",
    "en": "I-I-GOR ARENA OVERLOAD!"
  },
  {
    "id": "arenas_hud_v290_032",
    "category": "arenas_hud",
    "ru": "Новая игра дня уже взломана И-И-горем!",
    "en": "Today's forged game belongs to Ee-Ee-gor!"
  },
  {
    "id": "arenas_hud_v290_033",
    "category": "arenas_hud",
    "ru": "Невероятно! Ты победил меня в новой игре дня!",
    "en": "Impossible! You beat me in today's forged game!"
  },
  {
    "id": "arenas_hud_v290_034",
    "category": "arenas_hud",
    "ru": "И-И-горь забрал новинку дня себе!",
    "en": "Ee-Ee-gor claims today's forged arcade crown!"
  },
  {
    "id": "games_selector_v290_022",
    "category": "games_selector",
    "ru": "Диск-Блиц 85",
    "en": "Disc Blitz 85"
  },
  {
    "id": "arenas_hud_v300_001",
    "category": "arenas_hud",
    "ru": "Белла Чао",
    "en": "Bella Ciao"
  },
  {
    "id": "arenas_hud_v300_002",
    "category": "arenas_hud",
    "ru": "ЗАХВАТ ЦЕЛИ!",
    "en": "TARGET LOCKED!"
  },
  {
    "id": "arenas_hud_v300_003",
    "category": "arenas_hud",
    "ru": "НАВЕДИТЕ НОС →",
    "en": "AIM NOSE →"
  },
  {
    "id": "arenas_hud_v300_004",
    "category": "arenas_hud",
    "ru": "ЦЕЛЬ",
    "en": "TARGET"
  },
  {
    "id": "arenas_hud_v300_005",
    "category": "arenas_hud",
    "ru": "Наведите нос 3D-модели точно на зелёный маяк!",
    "en": "Align the 3D craft nose with the green beacon!"
  },
  {
    "id": "arenas_hud_v300_006",
    "category": "arenas_hud",
    "ru": "Проверка не пройдена. Попробуйте ещё раз.",
    "en": "Verification failed. Please try again."
  },
  {
    "id": "arenas_hud_v300_007",
    "category": "arenas_hud",
    "ru": "Ошибка связи при проверке. Попробуйте обновить 3D-капчу.",
    "en": "Connection error while verifying. Try refreshing the 3D CAPTCHA."
  },
  {
    "id": "arenas_hud_v300_008",
    "category": "arenas_hud",
    "ru": "Я не бот",
    "en": "I'm Human"
  },
  {
    "id": "arenas_hud_v300_009",
    "category": "arenas_hud",
    "ru": "Новая 3D-задача",
    "en": "New 3D Challenge"
  },
  {
    "id": "arenas_hud_v300_010",
    "category": "arenas_hud",
    "ru": "Псевдо-3D Atari Капча",
    "en": "Pseudo-3D Atari CAPTCHA"
  },
  {
    "id": "arenas_hud_v300_011",
    "category": "arenas_hud",
    "ru": "Повернуть влево",
    "en": "Rotate Left"
  },
  {
    "id": "arenas_hud_v300_012",
    "category": "arenas_hud",
    "ru": "Угол поворота 3D-модели",
    "en": "3D Model Rotation Angle"
  },
  {
    "id": "arenas_hud_v300_013",
    "category": "arenas_hud",
    "ru": "Повернуть вправо",
    "en": "Rotate Right"
  },
  {
    "id": "arenas_hud_v300_014",
    "category": "arenas_hud",
    "ru": "Личность подтверждена (Atari 3D Капча)",
    "en": "Human Verified (Atari 3D CAPTCHA)"
  },
  {
    "id": "arenas_hud_v300_015",
    "category": "arenas_hud",
    "ru": "Псевдо-3D Atari Проверка личности",
    "en": "Pseudo-3D Atari Human Verification"
  },
  {
    "id": "arenas_hud_v300_016",
    "category": "arenas_hud",
    "ru": "Поверните 3D-модель мышью или ползунком так, чтобы её нос указывал на зелёный маяк «ЦЕЛЬ».",
    "en": "Drag the 3D craft or use the slider so its nose points directly at the green TARGET beacon."
  },
  {
    "id": "arenas_hud_v300_017",
    "category": "arenas_hud",
    "ru": "Некорректные данные проверки.",
    "en": "Invalid verification data."
  },
  {
    "id": "arenas_hud_v300_018",
    "category": "arenas_hud",
    "ru": "Код проверки истёк. Обновите 3D-сцену.",
    "en": "Challenge expired. Refresh the 3D scene."
  },
  {
    "id": "arenas_hud_v300_019",
    "category": "arenas_hud",
    "ru": "Слишком быстро! Поверните 3D-модель вручную.",
    "en": "Too fast! Rotate the 3D craft manually."
  },
  {
    "id": "arenas_hud_v300_020",
    "category": "arenas_hud",
    "ru": "🚀 РЕЖИМ РАНЦА: АВТО-ПОЛЁТ ВКЛ!",
    "en": "🚀 JETPACK MODE: AUTO-HOVER ON!"
  },
  {
    "id": "arenas_hud_v300_021",
    "category": "arenas_hud",
    "ru": "🚀 РЕЖИМ РАНЦА: РУЧНОЙ (УДЕРЖ. W)",
    "en": "🚀 JETPACK MODE: MANUAL (HOLD W)"
  },
  {
    "id": "arenas_hud_v300_022",
    "category": "arenas_hud",
    "ru": "🚀 ВЕЕРНЫЙ ЗАЛП x3 РАКЕТ!",
    "en": "🚀 TRIPLE HOMING ROCKET SALVO!"
  },
  {
    "id": "arenas_hud_v300_023",
    "category": "arenas_hud",
    "ru": "🛡 ЭНЕРГОБРОНЯ МЕХА (+3 ХИТА)!",
    "en": "🛡 MECH ENERGY ARMOR (+3 HITS)!"
  },
  {
    "id": "arenas_hud_v300_024",
    "category": "arenas_hud",
    "ru": "❄ ЭМИ-УДАР: МЕХ И-И-ГОРЯ ОБЕЗДВИЖЕН!",
    "en": "❄ EMP STRIKE: I-I-GOR MECH STUNNED!"
  },
  {
    "id": "arenas_hud_v300_025",
    "category": "arenas_hud",
    "ru": "⚡ ФОРСАЖ РАНЦА + ГИПЕР-ЛАЗЕР (4.5с)!",
    "en": "⚡ JETPACK OVERDRIVE + HYPER-LASER (4.5s)!"
  },
  {
    "id": "arenas_hud_v300_026",
    "category": "arenas_hud",
    "ru": "ПОБЕДИЛ МЕХ ИГРОКА 1!",
    "en": "PLAYER 1 MECH WINS!"
  },
  {
    "id": "arenas_hud_v300_027",
    "category": "arenas_hud",
    "ru": "ПОБЕДИЛ МЕХ ИГРОКА 2!",
    "en": "PLAYER 2 MECH WINS!"
  },
  {
    "id": "arenas_hud_v300_028",
    "category": "arenas_hud",
    "ru": "ТИТАН-МЕХ И-И-ГОРЯ ПОВЕРЖЕН!",
    "en": "I-I-GOR TITAN MECH DESTROYED!"
  },
  {
    "id": "arenas_hud_v300_029",
    "category": "arenas_hud",
    "ru": "ПОБЕДА В БИТВЕ МЕХОВ!",
    "en": "MECH BATTLE VICTORY!"
  },
  {
    "id": "arenas_hud_v300_030",
    "category": "arenas_hud",
    "ru": "МЕХ И-И-ГОРЯ РАЗГРОМИЛ ТЕБЯ!",
    "en": "I-I-GOR MECH CRUSHED YOU!"
  },
  {
    "id": "arenas_hud_v300_031",
    "category": "arenas_hud",
    "ru": "ВАШ МЕХ УНИЧТОЖЕН!",
    "en": "YOUR MECH WAS DESTROYED!"
  },
  {
    "id": "arenas_hud_v300_032",
    "category": "voice",
    "ru": "Мой боевой мех горит! Это невозможно!",
    "en": "My battle mech is burning! That is impossible!"
  },
  {
    "id": "arenas_hud_v300_033",
    "category": "voice",
    "ru": "Ракеты и ранец И-И-горя непобедимы!",
    "en": "Ee-Ee-gor's rockets and jetpack are unstoppable!"
  },
  {
    "id": "arenas_hud_v300_034",
    "category": "voice",
    "ru": "Боевые мехи на взлёт! Ракеты и лазеры к бою!",
    "en": "Battle mechs launch! Rockets and lasers ready!"
  },
  {
    "id": "arenas_hud_v300_035",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: РОЙ МИКРО-РАКЕТ x3!",
    "en": "I-I-GOR: MICRO-ROCKET SWARM x3!"
  },
  {
    "id": "arenas_hud_v300_036",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: РЕАКТИВНЫЙ ЩИТ ТИТАНА!",
    "en": "I-I-GOR: TITAN REACTIVE SHIELD!"
  },
  {
    "id": "arenas_hud_v300_037",
    "category": "arenas_hud",
    "ru": "И-И-ГОРЬ: НЕБЕСНЫЙ ГИПЕР-ЛАЗЕР!",
    "en": "I-I-GOR: SKY HYPER-LASER!"
  },
  {
    "id": "arenas_hud_v300_038",
    "category": "arenas_hud",
    "ru": "💚 РЕМКОМПЛЕКТ: +25 HP И ПОЛНЫЙ РАНЕЦ!",
    "en": "💚 REPAIR CRATE: +25 HP & FULL JETPACK!"
  },
  {
    "id": "arenas_hud_v300_039",
    "category": "arenas_hud",
    "ru": "🚀 БОЕКОМПЛЕКТ: 4 РАКЕТЫ + ТОПЛИВО!",
    "en": "🚀 AMMO CRATE: 4 ROCKETS + FUEL!"
  },
  {
    "id": "arenas_hud_v300_040",
    "category": "arenas_hud",
    "ru": "🛡 ЭНЕРГОБРОНЯ ОТРАЗИЛА УДАР!",
    "en": "🛡 ENERGY ARMOR DEFLECTED HIT!"
  },
  {
    "id": "arenas_hud_v300_041",
    "category": "arenas_hud",
    "ru": "МЕХ И-И-ГОРЯ",
    "en": "I-I-GOR MECH"
  },
  {
    "id": "arenas_hud_v300_042",
    "category": "arenas_hud",
    "ru": "[ХОВЕР]",
    "en": "[HOVER]"
  },
  {
    "id": "arenas_hud_v300_043",
    "category": "arenas_hud",
    "ru": "КИБЕР-БАШНИ: МЕХИ · БОСС И-И-ГОРЬ",
    "en": "CYBER TOWERS: MECHS · BOSS I-I-GOR"
  },
  {
    "id": "arenas_hud_v300_044",
    "category": "arenas_hud",
    "ru": "КИБЕР-БАШНИ: МЕХ-АРЕНА",
    "en": "CYBER TOWERS: MECH ARENA"
  },
  {
    "id": "arenas_hud_v300_045",
    "category": "arenas_hud",
    "ru": "Ранец: Полёт (Q)",
    "en": "Jetpack: Hover (Q)"
  },
  {
    "id": "arenas_hud_v300_046",
    "category": "arenas_hud",
    "ru": "Ранец: Ручной (Q)",
    "en": "Jetpack: Manual (Q)"
  },
  {
    "id": "arenas_hud_v300_047",
    "category": "arenas_hud",
    "ru": "МЕХ-АРЕНА И-И-ГОРЯ",
    "en": "I-I-GOR MECH ARENA"
  },
  {
    "id": "arenas_hud_v300_048",
    "category": "arenas_hud",
    "ru": "КИБЕР-БАШНИ: БИТВА МЕХОВ",
    "en": "CYBER TOWERS: MECH BATTLE"
  },
  {
    "id": "arenas_hud_v300_049",
    "category": "arenas_hud",
    "ru": "Переключить режим летающего ранца (клавиша Q)",
    "en": "Toggle jetpack auto-hover flight mode (Key Q)"
  },
  {
    "id": "arenas_hud_v300_050",
    "category": "arenas_hud",
    "ru": "Кибер-Башни: Мех-Арена",
    "en": "Cyber Towers: Mech Arena"
  },
  {
    "id": "games_selector_v300_001",
    "category": "games_selector",
    "ru": "Мехи, ракеты, лазеры и ранец",
    "en": "Mechs, rockets, lasers & jetpack"
  },
  {
    "id": "arenas_hud_v300_051",
    "category": "arenas_hud",
    "ru": "только что",
    "en": "just now"
  },
  {
    "id": "arenas_hud_v300_052",
    "category": "arenas_hud",
    "ru": "Сначала пройдите псевдо-3D Atari проверку личности выше.",
    "en": "Complete the pseudo-3D Atari human check above first."
  },
  {
    "id": "arenas_hud_v300_053",
    "category": "arenas_hud",
    "ru": "Напишите хотя бы пару символов.",
    "en": "Please write at least a couple of characters."
  },
  {
    "id": "arenas_hud_v300_054",
    "category": "arenas_hud",
    "ru": "Не удалось отправить комментарий.",
    "en": "Failed to post comment."
  },
  {
    "id": "arenas_hud_v300_055",
    "category": "arenas_hud",
    "ru": "Не удалось сохранить ответ.",
    "en": "Failed to save reply."
  },
  {
    "id": "arenas_hud_v300_056",
    "category": "arenas_hud",
    "ru": "Не удалось удалить комментарий.",
    "en": "Failed to delete comment."
  },
  {
    "id": "arenas_hud_v300_057",
    "category": "arenas_hud",
    "ru": "Напишите сообщение игрокам от имени Босса И-И-горя...",
    "en": "Write a message to players as Boss I-I-Gor..."
  },
  {
    "id": "arenas_hud_v300_058",
    "category": "arenas_hud",
    "ru": "Поделитесь впечатлением, рекордом или идеей для Босса И-И-горя...",
    "en": "Share your feedback, high score, or idea for Boss I-I-Gor..."
  },
  {
    "id": "arenas_hud_v300_059",
    "category": "arenas_hud",
    "ru": "Сначала поверните 3D-модель выше и нажмите «Я не бот»...",
    "en": "Rotate the 3D craft above and click 'I'm Human' first..."
  },
  {
    "id": "arenas_hud_v300_060",
    "category": "arenas_hud",
    "ru": "Отправка...",
    "en": "Sending..."
  },
  {
    "id": "arenas_hud_v300_061",
    "category": "arenas_hud",
    "ru": "Отправить",
    "en": "Send"
  },
  {
    "id": "arenas_hud_v300_062",
    "category": "arenas_hud",
    "ru": "Изменить ответ",
    "en": "Edit Reply"
  },
  {
    "id": "arenas_hud_v300_063",
    "category": "arenas_hud",
    "ru": "Ответить как И-И-горь",
    "en": "Reply as I-I-Gor"
  },
  {
    "id": "arenas_hud_v300_064",
    "category": "arenas_hud",
    "ru": "Сохраняю...",
    "en": "Saving..."
  },
  {
    "id": "arenas_hud_v300_065",
    "category": "arenas_hud",
    "ru": "Опубликовать ответ",
    "en": "Post Reply"
  },
  {
    "id": "arenas_hud_v300_066",
    "category": "arenas_hud",
    "ru": "Удалить комментарий",
    "en": "Delete comment"
  },
  {
    "id": "arenas_hud_v300_067",
    "category": "arenas_hud",
    "ru": "Напишите ответ игроку...",
    "en": "Write a reply to the player..."
  },
  {
    "id": "arenas_hud_v300_068",
    "category": "arenas_hud",
    "ru": "Комментарии к игре:",
    "en": "Game Comments:"
  },
  {
    "id": "arenas_hud_v300_069",
    "category": "arenas_hud",
    "ru": "Режим Босса И-И-горя (ответы открыты)",
    "en": "Boss I-I-Gor Mode (Replies Enabled)"
  },
  {
    "id": "arenas_hud_v300_070",
    "category": "arenas_hud",
    "ru": "Хотите оставить отзыв или написать Боссу И-И-горю?",
    "en": "Want to leave a comment or message Boss I-I-Gor?"
  },
  {
    "id": "arenas_hud_v300_071",
    "category": "arenas_hud",
    "ru": "Войдите через Google и пройдите псевдо-3D Atari проверку личности.",
    "en": "Sign in with Google and complete the pseudo-3D Atari human check."
  },
  {
    "id": "arenas_hud_v300_072",
    "category": "arenas_hud",
    "ru": "Вы авторизованы как Босс И-И-горь — можно писать и отвечать на любые комментарии игроков.",
    "en": "Signed in as Boss I-I-Gor — you can post and reply to any player comments."
  },
  {
    "id": "arenas_hud_v300_073",
    "category": "arenas_hud",
    "ru": "Пока нет комментариев к этой игре. Станьте первым!",
    "en": "No comments for this game yet. Be the first!"
  },
  {
    "id": "arenas_hud_v300_074",
    "category": "arenas_hud",
    "ru": "Ответ Босса",
    "en": "Boss Reply"
  },
  {
    "id": "arenas_hud_v300_075",
    "category": "arenas_hud",
    "ru": "Официальный ответ от Босса И-И-горя:",
    "en": "Official Boss I-I-Gor Reply:"
  },
  {
    "id": "arenas_hud_v300_076",
    "category": "arenas_hud",
    "ru": "Комментарий слишком короткий.",
    "en": "Comment is too short."
  },
  {
    "id": "arenas_hud_v300_077",
    "category": "arenas_hud",
    "ru": "Только Босс И-И-горь может публиковать официальный ответ.",
    "en": "Only Boss I-I-Gor can post an official reply."
  },
  {
    "id": "arenas_hud_v300_078",
    "category": "arenas_hud",
    "ru": "Введите текст ответа.",
    "en": "Enter reply text."
  },
  {
    "id": "arenas_hud_v300_079",
    "category": "arenas_hud",
    "ru": "Управление в игре",
    "en": "Game Controls"
  },
  {
    "id": "arenas_hud_v300_080",
    "category": "arenas_hud",
    "ru": "1–4 Финты",
    "en": "1–4 Tricks"
  },
  {
    "id": "arenas_hud_v300_081",
    "category": "arenas_hud",
    "ru": "Мышь активна",
    "en": "Mouse Active"
  },
  {
    "id": "arenas_hud_v300_082",
    "category": "arenas_hud",
    "ru": "Мышь на поле: ВКЛ",
    "en": "Canvas Mouse: ON"
  },
  {
    "id": "arenas_hud_v300_083",
    "category": "arenas_hud",
    "ru": "Мышь на поле: ВЫКЛ",
    "en": "Canvas Mouse: OFF"
  },
  {
    "id": "arenas_hud_v300_084",
    "category": "arenas_hud",
    "ru": "Включить или выключить управление мышью на игровом поле",
    "en": "Toggle mouse control on the game canvas"
  },
  {
    "id": "arenas_hud_v300_085",
    "category": "arenas_hud",
    "ru": "P — пауза · F — экран · M — звук",
    "en": "P — pause · F — fullscreen · M — sound"
  },
  {
    "id": "arenas_hud_v300_086",
    "category": "arenas_hud",
    "ru": "Клавиатура:",
    "en": "Keyboard:"
  },
  {
    "id": "arenas_hud_v300_087",
    "category": "arenas_hud",
    "ru": "Мышь:",
    "en": "Mouse:"
  },
  {
    "id": "arenas_hud_v300_088",
    "category": "arenas_hud",
    "ru": "W / S — ракетка · Пробел — суперудар",
    "en": "W / S — paddle · Space — power shot"
  },
  {
    "id": "arenas_hud_v300_089",
    "category": "arenas_hud",
    "ru": "↑ / ↓ — ракетка P2",
    "en": "↑ / ↓ — P2 paddle"
  },
  {
    "id": "arenas_hud_v300_090",
    "category": "arenas_hud",
    "ru": "Мышь вверх/вниз — ракетка · ЛКМ — суперудар",
    "en": "Mouse up/down — paddle · LMB — power shot"
  },
  {
    "id": "arenas_hud_v300_091",
    "category": "arenas_hud",
    "ru": "W/A/S/D — ракетка · Пробел — закрутка",
    "en": "W/A/S/D — paddle · Space — spin"
  },
  {
    "id": "arenas_hud_v300_092",
    "category": "arenas_hud",
    "ru": "↑/↓/←/→ — ракетка P2",
    "en": "↑/↓/←/→ — P2 paddle"
  },
  {
    "id": "arenas_hud_v300_093",
    "category": "arenas_hud",
    "ru": "Мышь — свободное движение ракетки · ЛКМ — мощный удар",
    "en": "Mouse — free paddle movement · LMB — power hit"
  },
  {
    "id": "arenas_hud_v300_094",
    "category": "arenas_hud",
    "ru": "A / D — бег меха · W — ранец (полёт) · Пробел — лазер · E / Shift — ракета · Q — ховер-ранец",
    "en": "A / D — mech run · W — jetpack · Space — laser · E / Shift — rocket · Q — hover mode"
  },
  {
    "id": "arenas_hud_v300_095",
    "category": "arenas_hud",
    "ru": "← / → — бег P2 · ↑ — ранец · Enter — лазер · Прав. Shift — ракета",
    "en": "← / → — P2 run · ↑ — jetpack · Enter — laser · Right Shift — rocket"
  },
  {
    "id": "arenas_hud_v300_096",
    "category": "arenas_hud",
    "ru": "Мышь — прицел пушек · ЛКМ — лазер · ПКМ — ракета",
    "en": "Mouse — weapon aim · LMB — laser · RMB — rocket"
  },
  {
    "id": "arenas_hud_v300_097",
    "category": "arenas_hud",
    "ru": "W / A / S / D — поворот светоцикла · Пробел — турбо",
    "en": "W / A / S / D — steer lightcycle · Space — turbo"
  },
  {
    "id": "arenas_hud_v300_098",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — светоцикл P2 · Enter — турбо",
    "en": "↑ / ↓ / ← / → — P2 lightcycle · Enter — turbo"
  },
  {
    "id": "arenas_hud_v300_099",
    "category": "arenas_hud",
    "ru": "Движение мышью — мгновенный поворот · ЛКМ — турбо",
    "en": "Mouse move — instant turn · LMB — turbo"
  },
  {
    "id": "arenas_hud_v300_100",
    "category": "arenas_hud",
    "ru": "A / ← — левый флиппер · D / → — правый флиппер · Пробел — запуск шара",
    "en": "A / ← — left flipper · D / → — right flipper · Space — launch ball"
  },
  {
    "id": "arenas_hud_v300_101",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / Enter — флипперы P2",
    "en": "↑ / ↓ / Enter — P2 flippers"
  },
  {
    "id": "arenas_hud_v300_102",
    "category": "arenas_hud",
    "ru": "ЛКМ левая/правая половина — флипперы · ПКМ — запуск",
    "en": "LMB left/right side — flippers · RMB — launch"
  },
  {
    "id": "arenas_hud_v300_103",
    "category": "arenas_hud",
    "ru": "A / D — угол по орбите · Пробел — импульс",
    "en": "A / D — orbit angle · Space — pulse"
  },
  {
    "id": "arenas_hud_v300_104",
    "category": "arenas_hud",
    "ru": "← / → — орбита P2 · Enter — импульс",
    "en": "← / → — P2 orbit · Enter — pulse"
  },
  {
    "id": "arenas_hud_v300_105",
    "category": "arenas_hud",
    "ru": "Мышь вокруг центра — орбитальный щит · ЛКМ — импульс",
    "en": "Mouse around center — orbital shield · LMB — pulse"
  },
  {
    "id": "arenas_hud_v300_106",
    "category": "arenas_hud",
    "ru": "W / A / S / D — резка поля · Shift / Пробел — быстрый срез",
    "en": "W / A / S / D — carve grid · Shift / Space — fast cut"
  },
  {
    "id": "arenas_hud_v300_107",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — резка P2",
    "en": "↑ / ↓ / ← / → — P2 carve"
  },
  {
    "id": "arenas_hud_v300_108",
    "category": "arenas_hud",
    "ru": "Движение мышью — направление линии · ЛКМ — быстрый срез",
    "en": "Mouse move — line direction · LMB — fast cut"
  },
  {
    "id": "arenas_hud_v300_109",
    "category": "arenas_hud",
    "ru": "W / A / S / D — бита · Пробел — мощный удар",
    "en": "W / A / S / D — striker · Space — power strike"
  },
  {
    "id": "arenas_hud_v300_110",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — бита P2",
    "en": "↑ / ↓ / ← / → — P2 striker"
  },
  {
    "id": "arenas_hud_v300_111",
    "category": "arenas_hud",
    "ru": "Мышь на поле — прямое управление битой",
    "en": "Mouse on rink — direct striker control"
  },
  {
    "id": "arenas_hud_v300_112",
    "category": "arenas_hud",
    "ru": "W / S — движение · A / D — наклон зеркала · Пробел — лазер",
    "en": "W / S — move · A / D — tilt mirror · Space — laser"
  },
  {
    "id": "arenas_hud_v300_113",
    "category": "arenas_hud",
    "ru": "↑ / ↓ — движение · ← / → — зеркало P2 · Enter — залп",
    "en": "↑ / ↓ — move · ← / → — P2 mirror · Enter — fire"
  },
  {
    "id": "arenas_hud_v300_114",
    "category": "arenas_hud",
    "ru": "Мышь — позиция и угол · ЛКМ — выстрел лазером",
    "en": "Mouse — position & angle · LMB — fire laser"
  },
  {
    "id": "arenas_hud_v300_115",
    "category": "arenas_hud",
    "ru": "A / D — сдвиг · W — поворот · S — ускорить · Пробел — сброс",
    "en": "A / D — shift · W — rotate · S — soft drop · Space — hard drop"
  },
  {
    "id": "arenas_hud_v300_116",
    "category": "arenas_hud",
    "ru": "← / → — сдвиг · ↑ — поворот · ↓ — ускорить · Enter — сброс",
    "en": "← / → — shift · ↑ — rotate · ↓ — soft drop · Enter — hard drop"
  },
  {
    "id": "arenas_hud_v300_117",
    "category": "arenas_hud",
    "ru": "Мышь — выбор колонки · ЛКМ — поворот · ПКМ — сброс · Колесо — вниз",
    "en": "Mouse — column · LMB — rotate · RMB — drop · Wheel — down"
  },
  {
    "id": "arenas_hud_v300_118",
    "category": "arenas_hud",
    "ru": "W / A / S / D — мех · Пробел — таранный рывок · Shift — блок",
    "en": "W / A / S / D — mech · Space — dash ram · Shift — guard"
  },
  {
    "id": "arenas_hud_v300_119",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — мех P2 · Enter — рывок",
    "en": "↑ / ↓ / ← / → — P2 mech · Enter — dash"
  },
  {
    "id": "arenas_hud_v300_120",
    "category": "arenas_hud",
    "ru": "Мышь — направление движения · ЛКМ — таран · ПКМ — щит",
    "en": "Mouse — movement direction · LMB — ram · RMB — shield"
  },
  {
    "id": "arenas_hud_v300_121",
    "category": "arenas_hud",
    "ru": "A / D — бег · W — прыжок · Пробел — смэш",
    "en": "A / D — run · W — jump · Space — smash"
  },
  {
    "id": "arenas_hud_v300_122",
    "category": "arenas_hud",
    "ru": "← / → — бег P2 · ↑ — прыжок · Enter — смэш",
    "en": "← / → — P2 run · ↑ — jump · Enter — smash"
  },
  {
    "id": "arenas_hud_v300_123",
    "category": "arenas_hud",
    "ru": "Мышь влево/вправо — бег · ПКМ — прыжок · ЛКМ — смэш",
    "en": "Mouse left/right — run · RMB — jump · LMB — smash"
  },
  {
    "id": "arenas_hud_v300_124",
    "category": "arenas_hud",
    "ru": "A / D — руль · W / Пробел — нитро · S — тормоз",
    "en": "A / D — steer · W / Space — nitro · S — brake"
  },
  {
    "id": "arenas_hud_v300_125",
    "category": "arenas_hud",
    "ru": "← / → — руль P2 · ↑ / Enter — нитро",
    "en": "← / → — P2 steer · ↑ / Enter — nitro"
  },
  {
    "id": "arenas_hud_v300_126",
    "category": "arenas_hud",
    "ru": "Мышь влево/вправо — руление · ЛКМ — нитро-ускорение",
    "en": "Mouse left/right — steering · LMB — nitro boost"
  },
  {
    "id": "arenas_hud_v300_127",
    "category": "arenas_hud",
    "ru": "W / A / S / D — игрок · Пробел — магнит-удар · Shift — притяжение",
    "en": "W / A / S / D — move · Space — magnet kick · Shift — pull"
  },
  {
    "id": "arenas_hud_v300_128",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — P2 · Enter — удар",
    "en": "↑ / ↓ / ← / → — P2 · Enter — kick"
  },
  {
    "id": "arenas_hud_v300_129",
    "category": "arenas_hud",
    "ru": "Мышь — направление бега · ЛКМ — удар · ПКМ — магнит",
    "en": "Mouse — run direction · LMB — kick · RMB — magnet"
  },
  {
    "id": "arenas_hud_v300_130",
    "category": "arenas_hud",
    "ru": "W / A / S / D — поворот цепи · Пробел — импульс тока",
    "en": "W / A / S / D — turn circuit · Space — shock pulse"
  },
  {
    "id": "arenas_hud_v300_131",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — P2 · Enter — импульс",
    "en": "↑ / ↓ / ← / → — P2 · Enter — pulse"
  },
  {
    "id": "arenas_hud_v300_132",
    "category": "arenas_hud",
    "ru": "Движение мышью — поворот цепи · ЛКМ — импульс",
    "en": "Mouse move — turn circuit · LMB — pulse"
  },
  {
    "id": "arenas_hud_v300_133",
    "category": "arenas_hud",
    "ru": "W / A / S / D — танк · Пробел — выстрел · Shift — мина/щит",
    "en": "W / A / S / D — tank · Space — fire · Shift — mine/shield"
  },
  {
    "id": "arenas_hud_v300_134",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — танк P2 · Enter — выстрел",
    "en": "↑ / ↓ / ← / → — P2 tank · Enter — fire"
  },
  {
    "id": "arenas_hud_v300_135",
    "category": "arenas_hud",
    "ru": "Движение мышью — ведение танка · ЛКМ — выстрел · ПКМ — спец",
    "en": "Mouse move — drive tank · LMB — fire · RMB — special"
  },
  {
    "id": "arenas_hud_v300_136",
    "category": "arenas_hud",
    "ru": "W / A / S / D — бег · Пробел — поставить бомбу",
    "en": "W / A / S / D — run · Space — drop bomb"
  },
  {
    "id": "arenas_hud_v300_137",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — P2 · Enter — бомба",
    "en": "↑ / ↓ / ← / → — P2 · Enter — bomb"
  },
  {
    "id": "arenas_hud_v300_138",
    "category": "arenas_hud",
    "ru": "Движение мышью — направление бега · ЛКМ — бомба",
    "en": "Mouse move — run direction · LMB — bomb"
  },
  {
    "id": "arenas_hud_v300_139",
    "category": "arenas_hud",
    "ru": "W / A / S / D или ↑ / ↓ / ← / → — движение по лабиринту",
    "en": "W / A / S / D or Arrows — navigate maze"
  },
  {
    "id": "arenas_hud_v300_140",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — призрак/игрок P2",
    "en": "↑ / ↓ / ← / → — P2 player/ghost"
  },
  {
    "id": "arenas_hud_v300_141",
    "category": "arenas_hud",
    "ru": "Свайп/движение мышью по полю — мгновенный поворот",
    "en": "Swipe/move mouse on maze — instant turn"
  },
  {
    "id": "arenas_hud_v300_142",
    "category": "arenas_hud",
    "ru": "A / D — поворот · W — тяга · Пробел — плазма · Shift — гиперпрыжок",
    "en": "A / D — rotate · W — thrust · Space — plasma · Shift — hyperspace"
  },
  {
    "id": "arenas_hud_v300_143",
    "category": "arenas_hud",
    "ru": "← / → — поворот · ↑ — тяга · Enter — огонь",
    "en": "← / → — rotate · ↑ — thrust · Enter — fire"
  },
  {
    "id": "arenas_hud_v300_144",
    "category": "arenas_hud",
    "ru": "Мышь влево/вправо/вверх — поворот и тяга · ЛКМ — огонь · ПКМ — прыжок",
    "en": "Mouse left/right/up — turn & thrust · LMB — fire · RMB — jump"
  },
  {
    "id": "arenas_hud_v300_145",
    "category": "arenas_hud",
    "ru": "A / D или ← / → — платформа · Пробел — запуск шара",
    "en": "A / D or ← / → — paddle · Space — launch ball"
  },
  {
    "id": "arenas_hud_v300_146",
    "category": "arenas_hud",
    "ru": "← / → — платформа P2",
    "en": "← / → — P2 paddle"
  },
  {
    "id": "arenas_hud_v300_147",
    "category": "arenas_hud",
    "ru": "Мышь влево/вправо — точное управление платформой · ЛКМ — запуск",
    "en": "Mouse left/right — precise paddle control · LMB — launch"
  },
  {
    "id": "arenas_hud_v300_148",
    "category": "arenas_hud",
    "ru": "A / D или ← / → — пушка · Пробел — лазерный залп",
    "en": "A / D or ← / → — cannon · Space — laser burst"
  },
  {
    "id": "arenas_hud_v300_149",
    "category": "arenas_hud",
    "ru": "← / → — пушка P2 · Enter — залп",
    "en": "← / → — P2 cannon · Enter — fire"
  },
  {
    "id": "arenas_hud_v300_150",
    "category": "arenas_hud",
    "ru": "Мышь влево/вправо — движение пушки · ЛКМ — огонь",
    "en": "Mouse left/right — move cannon · LMB — fire"
  },
  {
    "id": "arenas_hud_v300_151",
    "category": "arenas_hud",
    "ru": "W / A / S / D или ↑ / ↓ / ← / → — поворот змейки",
    "en": "W / A / S / D or Arrows — steer snake"
  },
  {
    "id": "arenas_hud_v300_152",
    "category": "arenas_hud",
    "ru": "↑ / ↓ / ← / → — змейка P2",
    "en": "↑ / ↓ / ← / → — P2 snake"
  },
  {
    "id": "arenas_hud_v300_153",
    "category": "arenas_hud",
    "ru": "Движение мышью в сторону — быстрый поворот змейки",
    "en": "Move mouse in direction — quick snake turn"
  },
  {
    "id": "arenas_hud_v300_154",
    "category": "arenas_hud",
    "ru": "Мышь на поле — движение/прицел · ЛКМ — огонь · ПКМ — способность",
    "en": "Mouse on arena — move/aim · LMB — fire · RMB — special"
  },
  {
    "id": "arenas_hud_v301_001",
    "category": "arenas_hud",
    "ru": "ЛАЗЕР: АКТИВЕН",
    "en": "LASER: READY"
  },
  {
    "id": "arenas_hud_v301_002",
    "category": "arenas_hud",
    "ru": "Лазеры · Ракеты · Ранец",
    "en": "Lasers · Rockets · Jetpack"
  },
  {
    "id": "arenas_hud_v301_003",
    "category": "arenas_hud",
    "ru": "Лазеры · Летающий ранец",
    "en": "Lasers · Jetpack"
  },
  {
    "id": "arenas_hud_v301_004",
    "category": "arenas_hud",
    "ru": "A / D — бег меха · W — ранец (полёт) · Пробел — лазер · Q — ховер-ранец",
    "en": "A / D — mech run · W — jetpack · Space — laser · Q — hover mode"
  },
  {
    "id": "arenas_hud_v301_005",
    "category": "arenas_hud",
    "ru": "← / → — бег P2 · ↑ — ранец · Enter — лазер",
    "en": "← / → — P2 run · ↑ — jetpack · Enter — laser"
  },
  {
    "id": "arenas_hud_v301_006",
    "category": "arenas_hud",
    "ru": "Мышь — прицел пушки · ЛКМ — лазер · ПКМ — ранец",
    "en": "Mouse — cannon aim · LMB — laser · RMB — jetpack"
  },
  {
    "id": "version_docs_v301_001",
    "category": "version_docs",
    "ru": "A/D — бег · W — ранец · Q — ховер · Мышь+ЛКМ/Пробел — лазер · В режиме И-И-горь: ПКМ/E — ракеты · Финты 1–4",
    "en": "A/D — run · W — jetpack · Q — hover · Mouse+LMB/Space — laser · In I-I-Gor mode: RMB/E — rockets · Tricks 1–4"
  },
  {
    "id": "dynamic_fragments_v301_001",
    "category": "dynamic_fragments",
    "ru": "Уничтожь боевого меха И-И-горя",
    "en": "Destroy Boss I-I-Gor's battle mech"
  },
  {
    "id": "dynamic_fragments_v301_002",
    "category": "dynamic_fragments",
    "ru": "раз на пересечённой карте",
    "en": "times across the rugged terrain"
  },
  {
    "id": "dynamic_fragments_v301_003",
    "category": "dynamic_fragments",
    "ru": "побед над мехом",
    "en": "mech victories"
  },
  {
    "id": "version_docs_v301_002",
    "category": "version_docs",
    "ru": "Авто-выпуски ИИ-агента (",
    "en": "AI Agent Auto-Drops ("
  },
  {
    "id": "version_docs_v301_003",
    "category": "version_docs",
    "ru": "АВТО-ТЕСТ OK · FIREBASE",
    "en": "SELF-TEST OK · FIREBASE"
  },
  {
    "id": "version_docs_v301_004",
    "category": "version_docs",
    "ru": "GITHUB SYNC ВКЛ",
    "en": "GITHUB SYNC ON"
  },
  {
    "id": "version_docs_v301_005",
    "category": "version_docs",
    "ru": "Накопленный архив игр ИИ-агента (",
    "en": "Accumulated AI Agent Game Archive ("
  },
  {
    "id": "navigation_header_v302_001",
    "category": "navigation_header",
    "ru": "Atari-хиты новых игр",
    "en": "Forged Games Atari Hits"
  },
  {
    "id": "navigation_header_v302_002",
    "category": "navigation_header",
    "ru": "Atari-хиты новых игр:",
    "en": "Forged Games Atari Hits:"
  },
  {
    "id": "navigation_header_v302_003",
    "category": "navigation_header",
    "ru": "♫ Atari-хиты (",
    "en": "♫ Atari Hits ("
  },
  {
    "id": "modals_alerts_v302_001",
    "category": "modals_alerts",
    "ru": "Квота Gemini API временно исчерпана (429). Авто-повтор через 6 ч. Проверьте тариф или ключ в Settings > Secrets.",
    "en": "Gemini API quota temporarily reached (429). Auto-retry in 6h. Check your plan or key in Settings > Secrets."
  },
  {
    "id": "modals_alerts_v302_002",
    "category": "modals_alerts",
    "ru": "Сервер Gemini временно перегружен (503). Попробуйте ещё раз через минуту.",
    "en": "Gemini server is temporarily busy (503). Please try again in a minute."
  },
  {
    "id": "dynamic_fragments_v302_001",
    "category": "dynamic_fragments",
    "ru": "В пещере горного короля",
    "en": "Hall of the Mountain King"
  },
  {
    "id": "dynamic_fragments_v302_002",
    "category": "dynamic_fragments",
    "ru": "К Элизе (8-Bit)",
    "en": "Für Elise (8-Bit)"
  },
  {
    "id": "dynamic_fragments_v302_003",
    "category": "dynamic_fragments",
    "ru": "Катюша (Atari 8-Bit)",
    "en": "Katyusha (Atari 8-Bit)"
  },
  {
    "id": "dynamic_fragments_v302_004",
    "category": "dynamic_fragments",
    "ru": "Канкан Аркада (8-Bit)",
    "en": "Can-Can Arcade (8-Bit)"
  },
  {
    "id": "version_docs_v302_001",
    "category": "version_docs",
    "ru": "1 ИГРА / ",
    "en": "1 GAME / "
  },
  {
    "id": "version_docs_v302_002",
    "category": "version_docs",
    "ru": " ДН. · ",
    "en": " D · "
  },
  {
    "id": "version_docs_v302_003",
    "category": "version_docs",
    "ru": " В МЕС.",
    "en": " / MO"
  },
  {
    "id": "daily_agent_netlify_api_001",
    "category": "modals_alerts",
    "ru": "Серверный API агента ещё не подключён на этом хостинге. Проверьте деплой Netlify Functions и переменную GEMINI_API_KEY в настройках сайта.",
    "en": "The agent backend API is not active on this host yet. Check Netlify Functions deploy and GEMINI_API_KEY in site environment variables."
  },
  {
    "id": "daily_agent_netlify_api_002",
    "category": "modals_alerts",
    "ru": "Некорректный JSON-запрос.",
    "en": "Invalid JSON request."
  },
  {
    "id": "daily_forge_exit_001",
    "category": "arenas_hud",
    "ru": "Выйти к играм",
    "en": "Exit to Arcade"
  },
  {
    "id": "daily_forge_exit_002",
    "category": "arenas_hud",
    "ru": "К выбору игр",
    "en": "Back to Games"
  },
  {
    "id": "daily_forge_exit_003",
    "category": "arenas_hud",
    "ru": "Выйти из игры",
    "en": "Exit game"
  },
  {
    "id": "daily_forge_exit_004",
    "category": "arenas_hud",
    "ru": "Выход",
    "en": "Exit"
  },
  {
    "id": "daily_forge_v303_001",
    "category": "arenas_hud",
    "ru": "💥 ЦЕПНАЯ БОМБА! ГЛИТЧ СОПЕРНИКУ!",
    "en": "💥 CHAIN BOMB! RIVAL GLITCHED!"
  },
  {
    "id": "daily_forge_v303_002",
    "category": "arenas_hud",
    "ru": "⚡ ОВЕРДРАЙВ x3!",
    "en": "⚡ OVERDRIVE x3!"
  },
  {
    "id": "daily_forge_v303_003",
    "category": "arenas_hud",
    "ru": "🛡 ЭНЕРГО-ЩИТ!",
    "en": "🛡 ENERGY SHIELD!"
  },
  {
    "id": "daily_forge_v303_004",
    "category": "arenas_hud",
    "ru": "💚 +35 БРОНИ!",
    "en": "💚 +35 ARMOR!"
  },
  {
    "id": "daily_forge_v303_005",
    "category": "arenas_hud",
    "ru": "🔥 НИТРО-УСКОРЕНИЕ!",
    "en": "🔥 NITRO BOOST!"
  },
  {
    "id": "daily_forge_v303_006",
    "category": "arenas_hud",
    "ru": "⭐ 100 ЭНЕРГОЯДЕР! P1 +1",
    "en": "⭐ 100 ENERGY CORES! P1 +1"
  },
  {
    "id": "daily_forge_v303_007",
    "category": "arenas_hud",
    "ru": "⭐ СОПЕРНИК СОБРАЛ 100 ЯДЕР!",
    "en": "⭐ RIVAL COLLECTED 100 CORES!"
  },
  {
    "id": "daily_forge_v303_008",
    "category": "arenas_hud",
    "ru": "🔥 ОГНЕННОЕ КОЛЬЦО x1.3!",
    "en": "🔥 FIRE RING x1.3!"
  },
  {
    "id": "daily_forge_v303_009",
    "category": "arenas_hud",
    "ru": "⚡ ЛАЗЕРНЫЙ БАРЬЕР! +1",
    "en": "⚡ LASER GATE KO! +1"
  },
  {
    "id": "daily_forge_v303_010",
    "category": "arenas_hud",
    "ru": "⚡ СГОРЕЛ В ЛАЗЕРЕ!",
    "en": "⚡ HIT BY LASER GATE!"
  },
  {
    "id": "daily_forge_v303_011",
    "category": "arenas_hud",
    "ru": "💣 ВЗРЫВНОЙ НОКАУТ! +1",
    "en": "💣 BLAST KO! +1"
  },
  {
    "id": "daily_forge_v303_012",
    "category": "arenas_hud",
    "ru": "💣 ПОДРЫВ БОМБОЙ!",
    "en": "💣 BLASTED BY BOMB!"
  },
  {
    "id": "daily_forge_v303_013",
    "category": "arenas_hud",
    "ru": "⭐ 100 ОЧКОВ ВОЛНЫ! P1 +1",
    "en": "⭐ 100 WAVE POINTS! P1 +1"
  },
  {
    "id": "daily_forge_v303_014",
    "category": "arenas_hud",
    "ru": "⭐ СОПЕРНИК НАБРАЛ 100!",
    "en": "⭐ RIVAL REACHED 100!"
  },
  {
    "id": "daily_forge_v303_015",
    "category": "arenas_hud",
    "ru": "🌟 ОРБИТАЛЬНЫЙ КРИТ x2!",
    "en": "🌟 ORBITAL CRIT x2!"
  },
  {
    "id": "daily_agent_admin_001",
    "category": "modals_alerts",
    "ru": "Запускать генерацию игр может только администратор (Босс).",
    "en": "Only the administrator (Boss) can trigger game generation."
  },
  {
    "id": "daily_agent_admin_002",
    "category": "games_selector",
    "ru": "Новые игры от ИИ-агента появляются здесь автоматически по расписанию.",
    "en": "New AI-forged arcade games appear here automatically on schedule."
  },
  {
    "id": "daily_agent_admin_003",
    "category": "modals_alerts",
    "ru": "Требуется вход в аккаунт Босса (Google Auth).",
    "en": "Boss account sign-in (Google Auth) is required."
  },
  {
    "id": "daily_agent_admin_004",
    "category": "modals_alerts",
    "ru": "Недействительный токен авторизации.",
    "en": "Invalid authorization token."
  },
  {
    "id": "daily_agent_admin_005",
    "category": "modals_alerts",
    "ru": "Серверная проверка авторизации временно недоступна.",
    "en": "Server authorization verification is temporarily unavailable."
  },
  {
    "id": "daily_agent_admin_006",
    "category": "modals_alerts",
    "ru": "Сессия истекла — войдите через Google заново.",
    "en": "Session expired — please sign in with Google again."
  },
  {
    "id": "daily_agent_admin_007",
    "category": "modals_alerts",
    "ru": "Аккаунт не найден или отключён.",
    "en": "Account not found or disabled."
  },
  {
    "id": "daily_agent_admin_008",
    "category": "modals_alerts",
    "ru": "Не удалось проверить права администратора. Попробуйте ещё раз.",
    "en": "Failed to verify administrator permissions. Please try again."
  }
] as const;

export const VOICE_CATALOG: readonly BilingualEntry[] = LANGUAGE_CATALOG.filter(
  (entry) => entry.category === 'voice'
);

export const CATALOG_RU_TO_EN: ReadonlyMap<string, string> = new Map(
  LANGUAGE_CATALOG.map((entry) => [entry.ru, entry.en])
);

export const CATALOG_RU_LOWER_TO_EN: ReadonlyMap<string, string> = new Map(
  LANGUAGE_CATALOG.map((entry) => [entry.ru.toLowerCase(), entry.en])
);

export const VOICE_RU_TO_EN: ReadonlyMap<string, string> = new Map(
  VOICE_CATALOG.map((entry) => [entry.ru, entry.en])
);

const computedByCategory = LANGUAGE_CATALOG.reduce(
  (acc, entry) => {
    acc[entry.category] = (acc[entry.category] || 0) + 1;
    return acc;
  },
  {} as Record<CatalogCategory, number>
);

export const CATALOG_STATS = {
  total: LANGUAGE_CATALOG.length,
  voice: VOICE_CATALOG.length,
  byCategory: computedByCategory,
} as const;
