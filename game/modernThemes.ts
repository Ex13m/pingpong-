import {
  ModernBallStyle,
  ModernCourtPattern,
  ModernDesignConfig,
  ModernPaddleStyle,
} from '../types';

interface PalettePreset {
  id: string;
  name: string;
  preferredPatterns: ModernCourtPattern[];
  pageBgGradient: string;
  cabinetBg: string;
  cabinetBorder: string;
  innerBg: string;
  accentHex: string;
  accentTextHex: string;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  gridColor: string;
  lineColor: string;
  scoreColor: string;
  leftPaddleColor: string;
  rightPaddleColor: string;
  ballCoreColor: string;
  ballGlowColor: string;
  trailColor: string;
  wallSparkColor: string;
}

const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'arctic-stadium',
    name: 'Ледяная Арена',
    preferredPatterns: ['stadium', 'blueprint', 'hexmesh'],
    pageBgGradient:
      'radial-gradient(circle at 18% 12%, rgba(56, 189, 248, 0.14), transparent 44%), radial-gradient(circle at 82% 88%, rgba(245, 158, 11, 0.10), transparent 46%), #060b14',
    cabinetBg: '#0b1220',
    cabinetBorder: 'rgba(56, 189, 248, 0.34)',
    innerBg: '#070c16',
    accentHex: '#38BDF8',
    accentTextHex: '#04121E',
    bgStart: '#060c18',
    bgMid: '#0b172b',
    bgEnd: '#07101f',
    gridColor: 'rgba(56, 189, 248, 0.10)',
    lineColor: 'rgba(125, 211, 252, 0.30)',
    scoreColor: 'rgba(224, 242, 254, 0.24)',
    leftPaddleColor: '#F59E0B',
    rightPaddleColor: '#38BDF8',
    ballCoreColor: '#FFFFFF',
    ballGlowColor: '#38BDF8',
    trailColor: '#38BDF8',
    wallSparkColor: '#7DD3FC',
  },
  {
    id: 'emerald-grand-prix',
    name: 'Изумрудный Корт',
    preferredPatterns: ['stadium', 'artdeco', 'monolith'],
    pageBgGradient:
      'radial-gradient(circle at 20% 10%, rgba(16, 185, 129, 0.14), transparent 44%), radial-gradient(circle at 85% 85%, rgba(251, 191, 36, 0.09), transparent 45%), #06130f',
    cabinetBg: '#0a1c16',
    cabinetBorder: 'rgba(52, 211, 153, 0.34)',
    innerBg: '#061510',
    accentHex: '#34D399',
    accentTextHex: '#041811',
    bgStart: '#061812',
    bgMid: '#0b261d',
    bgEnd: '#061711',
    gridColor: 'rgba(52, 211, 153, 0.11)',
    lineColor: 'rgba(251, 191, 36, 0.34)',
    scoreColor: 'rgba(209, 250, 229, 0.22)',
    leftPaddleColor: '#FBBF24',
    rightPaddleColor: '#34D399',
    ballCoreColor: '#FEF9C3',
    ballGlowColor: '#FBBF24',
    trailColor: '#34D399',
    wallSparkColor: '#FDE68A',
  },
  {
    id: 'solar-horizon',
    name: 'Солнечный Горизонт',
    preferredPatterns: ['perspective', 'chevrons', 'stadium'],
    pageBgGradient:
      'radial-gradient(circle at 22% 14%, rgba(249, 115, 22, 0.15), transparent 44%), radial-gradient(circle at 78% 86%, rgba(244, 63, 94, 0.12), transparent 46%), #140911',
    cabinetBg: '#1c0e17',
    cabinetBorder: 'rgba(251, 146, 60, 0.36)',
    innerBg: '#130910',
    accentHex: '#FB923C',
    accentTextHex: '#1D0A04',
    bgStart: '#170a16',
    bgMid: '#241019',
    bgEnd: '#1a0b10',
    gridColor: 'rgba(251, 146, 60, 0.13)',
    lineColor: 'rgba(253, 186, 116, 0.32)',
    scoreColor: 'rgba(255, 237, 213, 0.23)',
    leftPaddleColor: '#FACC15',
    rightPaddleColor: '#FB7185',
    ballCoreColor: '#FFFBEB',
    ballGlowColor: '#F97316',
    trailColor: '#FB923C',
    wallSparkColor: '#FDBA74',
  },
  {
    id: 'obsidian-deco',
    name: 'Обсидиан и Золото',
    preferredPatterns: ['artdeco', 'monolith', 'hexmesh'],
    pageBgGradient:
      'radial-gradient(circle at 50% 8%, rgba(217, 179, 98, 0.12), transparent 48%), #0c0c0e',
    cabinetBg: '#151417',
    cabinetBorder: 'rgba(217, 179, 98, 0.38)',
    innerBg: '#0e0e11',
    accentHex: '#E5C16C',
    accentTextHex: '#181308',
    bgStart: '#0c0c0f',
    bgMid: '#151419',
    bgEnd: '#0b0b0e',
    gridColor: 'rgba(229, 193, 108, 0.10)',
    lineColor: 'rgba(229, 193, 108, 0.34)',
    scoreColor: 'rgba(245, 234, 206, 0.24)',
    leftPaddleColor: '#E5C16C',
    rightPaddleColor: '#E2E8F0',
    ballCoreColor: '#FFFDF5',
    ballGlowColor: '#E5C16C',
    trailColor: '#D4AF37',
    wallSparkColor: '#F3D899',
  },
  {
    id: 'deep-orbit',
    name: 'Глубокая Орбита',
    preferredPatterns: ['starfield', 'hexmesh', 'perspective'],
    pageBgGradient:
      'radial-gradient(circle at 25% 15%, rgba(99, 102, 241, 0.16), transparent 46%), radial-gradient(circle at 80% 82%, rgba(56, 189, 248, 0.12), transparent 45%), #050714',
    cabinetBg: '#0b0f24',
    cabinetBorder: 'rgba(129, 140, 248, 0.36)',
    innerBg: '#060818',
    accentHex: '#818CF8',
    accentTextHex: '#090B20',
    bgStart: '#050716',
    bgMid: '#0d1130',
    bgEnd: '#06091a',
    gridColor: 'rgba(129, 140, 248, 0.13)',
    lineColor: 'rgba(165, 180, 252, 0.32)',
    scoreColor: 'rgba(224, 231, 255, 0.22)',
    leftPaddleColor: '#38BDF8',
    rightPaddleColor: '#A78BFA',
    ballCoreColor: '#FFFFFF',
    ballGlowColor: '#818CF8',
    trailColor: '#60A5FA',
    wallSparkColor: '#C4B5FD',
  },
  {
    id: 'tactical-blueprint',
    name: 'Инженерный Чертёж',
    preferredPatterns: ['blueprint', 'hexmesh', 'monolith'],
    pageBgGradient:
      'radial-gradient(circle at 15% 18%, rgba(20, 184, 166, 0.13), transparent 44%), radial-gradient(circle at 85% 80%, rgba(163, 230, 53, 0.08), transparent 44%), #071217',
    cabinetBg: '#0c1b22',
    cabinetBorder: 'rgba(45, 212, 191, 0.34)',
    innerBg: '#08141a',
    accentHex: '#2DD4BF',
    accentTextHex: '#041A18',
    bgStart: '#07141b',
    bgMid: '#0c202a',
    bgEnd: '#07151c',
    gridColor: 'rgba(45, 212, 191, 0.12)',
    lineColor: 'rgba(94, 234, 212, 0.32)',
    scoreColor: 'rgba(204, 251, 241, 0.22)',
    leftPaddleColor: '#A3E635',
    rightPaddleColor: '#2DD4BF',
    ballCoreColor: '#F7FEE7',
    ballGlowColor: '#A3E635',
    trailColor: '#2DD4BF',
    wallSparkColor: '#BEF264',
  },
  {
    id: 'magma-forge',
    name: 'Вулканическая Кузня',
    preferredPatterns: ['chevrons', 'perspective', 'hexmesh'],
    pageBgGradient:
      'radial-gradient(circle at 20% 85%, rgba(239, 68, 68, 0.14), transparent 45%), radial-gradient(circle at 80% 15%, rgba(245, 158, 11, 0.12), transparent 45%), #120908',
    cabinetBg: '#1c0f0d',
    cabinetBorder: 'rgba(248, 113, 113, 0.35)',
    innerBg: '#130a09',
    accentHex: '#F97316',
    accentTextHex: '#1C0903',
    bgStart: '#140908',
    bgMid: '#21100c',
    bgEnd: '#140807',
    gridColor: 'rgba(249, 115, 22, 0.11)',
    lineColor: 'rgba(251, 146, 60, 0.32)',
    scoreColor: 'rgba(254, 226, 226, 0.22)',
    leftPaddleColor: '#FB923C',
    rightPaddleColor: '#F43F5E',
    ballCoreColor: '#FFF7ED',
    ballGlowColor: '#EF4444',
    trailColor: '#F97316',
    wallSparkColor: '#FCA5A5',
  },
  {
    id: 'swiss-monolith',
    name: 'Графитовый Монолит',
    preferredPatterns: ['monolith', 'blueprint', 'stadium'],
    pageBgGradient:
      'radial-gradient(circle at 75% 15%, rgba(239, 68, 68, 0.10), transparent 42%), #111317',
    cabinetBg: '#181b21',
    cabinetBorder: 'rgba(148, 163, 184, 0.32)',
    innerBg: '#121419',
    accentHex: '#F43F5E',
    accentTextHex: '#FFFFFF',
    bgStart: '#101217',
    bgMid: '#171a22',
    bgEnd: '#101217',
    gridColor: 'rgba(226, 232, 240, 0.08)',
    lineColor: 'rgba(226, 232, 240, 0.28)',
    scoreColor: 'rgba(248, 250, 252, 0.24)',
    leftPaddleColor: '#F43F5E',
    rightPaddleColor: '#F8FAFC',
    ballCoreColor: '#FFFFFF',
    ballGlowColor: '#F43F5E',
    trailColor: '#FB7185',
    wallSparkColor: '#E2E8F0',
  },
];

const ALL_PATTERNS: ModernCourtPattern[] = [
  'stadium',
  'hexmesh',
  'perspective',
  'artdeco',
  'starfield',
  'blueprint',
  'chevrons',
  'monolith',
];

const ALL_PADDLES: ModernPaddleStyle[] = ['capsule', 'beveled', 'segmented', 'blade'];
const ALL_BALLS: ModernBallStyle[] = ['plasma', 'comet', 'prism', 'ring'];

const PATTERN_LABELS: Record<ModernCourtPattern, string> = {
  stadium: 'Стадион',
  hexmesh: 'Гекса-сетка',
  perspective: 'Горизонт 3D',
  artdeco: 'Ар-деко',
  starfield: 'Звёздное поле',
  blueprint: 'Радар-сетка',
  chevrons: 'Турбо-шевроны',
  monolith: 'Монолит',
};

const BALL_LABELS: Record<ModernBallStyle, string> = {
  plasma: 'Плазма',
  comet: 'Комета',
  prism: 'Призма',
  ring: 'Энерго-кольцо',
};

const pickRandom = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

/**
 * Procedurally generates a fresh, visually distinct Super Modern arena design
 * combining a curated high-contrast palette with court geometry, paddle architecture,
 * and ball trail style. Never repeats the immediately preceding palette.
 */
export function generateModernDesign(previousSignature?: string): ModernDesignConfig {
  const prevPaletteId = previousSignature?.split('|')[0];
  const candidatePalettes = prevPaletteId
    ? PALETTE_PRESETS.filter((p) => p.id !== prevPaletteId)
    : PALETTE_PRESETS;
  const palette = pickRandom(candidatePalettes.length > 0 ? candidatePalettes : PALETTE_PRESETS);

  // 70% chance to pick one of the palette's signature geometries, 30% wild cross-combination
  const pattern =
    Math.random() < 0.72 ? pickRandom(palette.preferredPatterns) : pickRandom(ALL_PATTERNS);
  const paddleStyle = pickRandom(ALL_PADDLES);
  const ballStyle = pickRandom(ALL_BALLS);
  const signature = `${palette.id}|${pattern}|${paddleStyle}|${ballStyle}`;

  return {
    id: palette.id,
    signature,
    name: palette.name,
    subtitle: `${PATTERN_LABELS[pattern]} · ${BALL_LABELS[ballStyle]}`,
    pattern,
    paddleStyle,
    ballStyle,
    pageBgGradient: palette.pageBgGradient,
    cabinetBg: palette.cabinetBg,
    cabinetBorder: palette.cabinetBorder,
    innerBg: palette.innerBg,
    accentHex: palette.accentHex,
    accentTextHex: palette.accentTextHex,
    bgStart: palette.bgStart,
    bgMid: palette.bgMid,
    bgEnd: palette.bgEnd,
    gridColor: palette.gridColor,
    lineColor: palette.lineColor,
    scoreColor: palette.scoreColor,
    leftPaddleColor: palette.leftPaddleColor,
    rightPaddleColor: palette.rightPaddleColor,
    ballCoreColor: palette.ballCoreColor,
    ballGlowColor: palette.ballGlowColor,
    trailColor: palette.trailColor,
    wallSparkColor: palette.wallSparkColor,
    seed: Math.floor(Math.random() * 100000),
  };
}
