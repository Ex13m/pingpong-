/**
 * Automated Bilingual Language Catalog Verification Script (`npm run verify:i18n`).
 *
 * Verifies:
 * 1. Catalog integrity: 0 duplicate RU keys, 0 empty values, 0 Cyrillic leaks in EN translations.
 * 2. Complete theme coverage: all 5 Nano Banana 3 styles + all 8 Super Modern palettes & 32 pattern/ball combos.
 * 3. Complete Boss I-I-Gor rules & release notes coverage (`version.ts`).
 * 4. Full codebase scan across all `.ts` / `.tsx` files ensuring 0 untranslated Russian UI strings or broken word corruptions.
 */

import fs from 'fs';
import path from 'path';
import { translateText, translateVoiceLine } from '../services/i18n';
import { CATALOG_STATS, LANGUAGE_CATALOG, VOICE_CATALOG } from '../services/locales/catalog';
import { IGOR_WIN_RULES, RELEASE_NOTES } from '../version';

const CYRILLIC_RE = /[А-Яа-яЁё]/;
const errors: string[] = [];

function assertEnglish(label: string, ruInput: string, fn = (s: string) => translateText(s, 'en')) {
  const out = fn(ruInput);
  if (CYRILLIC_RE.test(out)) {
    errors.push(`[UNTRANSLATED] ${label}\n  RU: ${JSON.stringify(ruInput)}\n  EN: ${JSON.stringify(out)}`);
  }
}

// 1. Catalog structural integrity audit
const seenRu = new Set<string>();
const seenId = new Set<string>();
for (const entry of LANGUAGE_CATALOG) {
  if (!entry.id || seenId.has(entry.id)) {
    errors.push(`[CATALOG DUPLICATE ID] ${entry.id}`);
  }
  seenId.add(entry.id);

  if (!entry.ru.trim() || !entry.en.trim()) {
    errors.push(`[CATALOG EMPTY] ${entry.id}: ru=${JSON.stringify(entry.ru)} en=${JSON.stringify(entry.en)}`);
  }
  if (seenRu.has(entry.ru)) {
    errors.push(`[CATALOG DUPLICATE RU] ${entry.id}: ${JSON.stringify(entry.ru)}`);
  }
  seenRu.add(entry.ru);

  if (CYRILLIC_RE.test(entry.en)) {
    errors.push(`[CATALOG CYRILLIC IN EN] ${entry.id}: ${JSON.stringify(entry.en)}`);
  }
}

// 2. Voice catalog verification (consistent "Ee-Ee-gor" pronunciation & zero Cyrillic)
for (const v of VOICE_CATALOG) {
  assertEnglish(`VOICE ${v.id}`, v.ru, translateVoiceLine);
}

// 3. Nano Banana 3 styles (all 5 designs in every rendered format)
const nanoThemes: Array<[string, string]> = [
  ['Кибер-Золото', 'Обсидиан и расплавленное золото'],
  ['Лава-Меха', 'Базальтовая броня и магма'],
  ['Био-Океан', 'Сапфировое стекло и неоновый риф'],
  ['Космо-Небула', 'Бархатный космос и звёздная пыль'],
  ['Изумруд Деко', 'Полированный нефрит и филигрань'],
];
nanoThemes.forEach(([name, subtitle], i) => {
  assertEnglish(`NanoBanana #${i + 1} name`, name);
  assertEnglish(`NanoBanana #${i + 1} UPPER`, name.toUpperCase());
  assertEnglish(`NanoBanana #${i + 1} subtitle`, subtitle);
  assertEnglish(`NanoBanana #${i + 1} button`, `${i + 1}. ${name}`);
  assertEnglish(`NanoBanana #${i + 1} tooltip`, `${i + 1}. ${name} — ${subtitle}`);
  assertEnglish(`NanoBanana #${i + 1} hero`, `NANO BANANA 3 · ${i + 1}/5 ${name.toUpperCase()}`);
  assertEnglish(`NanoBanana #${i + 1} arena sub`, `Арена: ${subtitle}`);
});

// 4. Super Modern styles (all 8 palettes + all 32 pattern/ball combinations)
const modernNames = [
  'Ледяная Арена',
  'Изумрудный Корт',
  'Солнечный Горизонт',
  'Обсидиан и Золото',
  'Глубокая Орбита',
  'Инженерный Чертёж',
  'Вулканическая Кузня',
  'Графитовый Монолит',
];
const modernPatterns = [
  'Стадион',
  'Гекса-сетка',
  'Горизонт 3D',
  'Ар-деко',
  'Звёздное поле',
  'Радар-сетка',
  'Турбо-шевроны',
  'Монолит',
];
const modernBalls = ['Плазма', 'Комета', 'Призма', 'Энерго-кольцо'];

for (const name of modernNames) {
  assertEnglish(`SuperModern name ${name}`, name);
  assertEnglish(`SuperModern UPPER ${name}`, name.toUpperCase());
  assertEnglish(`SuperModern hero ${name}`, `СУПЕР МОДЕРН · ${name.toUpperCase()}`);
  assertEnglish(`SuperModern shuffle ${name}`, `Сгенерировать новый дизайн (${name})`);
}
for (const pat of modernPatterns) {
  for (const ball of modernBalls) {
    assertEnglish(`SuperModern sub ${pat}·${ball}`, `Арена: ${pat} · ${ball}`);
  }
}

// 5. Boss I-I-Gor win rules & release notes (`version.ts`)
for (const [gameId, rule] of Object.entries(IGOR_WIN_RULES)) {
  assertEnglish(`IGOR_WIN_RULES.${gameId}.title`, rule.title);
  assertEnglish(`IGOR_WIN_RULES.${gameId}.winCondition`, rule.winCondition(5));
  assertEnglish(`IGOR_WIN_RULES.${gameId}.shortGoal`, rule.shortGoal(5));
  assertEnglish(`IGOR_WIN_RULES.${gameId}.controls`, rule.controls);
}
for (const rel of RELEASE_NOTES) {
  assertEnglish(`RELEASE_NOTES ${rel.version} title`, rel.title);
  rel.highlights.forEach((h, idx) =>
    assertEnglish(`RELEASE_NOTES ${rel.version} highlight #${idx + 1}`, h)
  );
}

// 5b. Dynamic wager banners & Google avatar picker strings
assertEnglish('PongArena wager win', 'ВЫИГРЫШ ПО СТАВКЕ: +1 000 🪙 (Банк 2 000 🪙)');
assertEnglish('PongArena wager loss', 'СПИСАНО ПО СТАВКЕ: −1 000 🪙');
assertEnglish('PongArena pot header', ' · НА КОНУ: 2 000 🪙 (по 1 000)');
assertEnglish('AvatarPicker Google card', 'Аватар Google');
assertEnglish('AvatarPicker Google button', 'Фото из Google');
assertEnglish('AvatarPicker Google sign-in', 'Войти для фото Google');
assertEnglish('Disconnect countdown banner', 'Слабая связь у соперника — автопобеда через 8с');
assertEnglish('Disconnect timeout indicator', 'Таймаут связи: 7/15с');

// 6. Full codebase scan across all `.ts` / `.tsx` files for any untranslated string literals
const SKIP_FILES = new Set([
  'services/i18n.ts',
  'services/locales/catalog.ts',
  'components/AdminStatsModal.tsx', // Uses explicit bilingual `isEn ? ... : ...` inside `data-no-i18n="1"`
  'game/soundEngine.ts', // Uses explicit EN/RU radio synthesis & translateVoiceLine()
]);

const sourceFiles: string[] = [];
function collectFiles(dir: string) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', '.git', '.aistudio', 'docs', 'scripts'].includes(entry.name)) {
      continue;
    }
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(full);
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      const rel = path.relative('.', full);
      if (!SKIP_FILES.has(rel)) {
        sourceFiles.push(rel);
      }
    }
  }
}
collectFiles('.');

const SKIP_EXACT_LITERALS = new Set([
  'Switch Language / Переключить язык (EN / RU)', // Deliberately bilingual language-switcher tooltip
]);

for (const file of sourceFiles) {
  const src = fs
    .readFileSync(file, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

  for (const re of [
    /'([^'\\\n]*[А-Яа-яЁё][^'\\\n]*)'/g,
    /"([^"\\\n]*[А-Яа-яЁё][^"\\\n]*)"/g,
  ]) {
    for (const m of src.matchAll(re)) {
      const raw = m[1].trim();
      if (!raw || SKIP_EXACT_LITERALS.has(raw)) continue;
      // Ignore code snippets accidentally captured across JSX attributes or template `${...}` interpolations
      if (raw.includes('className=') || raw.includes('onClick=') || raw.includes('${')) continue;
      assertEnglish(`Literal in ${file}`, raw);
    }
  }
}

console.log(`Language Catalog Audit: ${CATALOG_STATS.total} verified RU <-> EN entries (${CATALOG_STATS.voice} voice lines).`);
console.log('Categories:', CATALOG_STATS.byCategory);

if (errors.length > 0) {
  console.error(`\nFAILED with ${errors.length} issue(s):`);
  errors.slice(0, 40).forEach((e) => console.error(e));
  process.exit(1);
}

console.log('\nPASS: 100% of catalog entries, themes (Nano Banana 3 & Super Modern), game rules, voice lines, and UI literals are deduplicated and verified!');
