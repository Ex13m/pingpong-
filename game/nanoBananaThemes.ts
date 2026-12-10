import marqueeNb3 from '../src/assets/images/nb3_arcade_marquee_1796861844083.jpg';
import arenaCyberGold from '../src/assets/images/nb3_arena_cyber_gold_1796861845545.jpg';
import arenaVolcanicMech from '../src/assets/images/nb3_arena_volcanic_mech_1796861844996.jpg';
import arenaBiolumOcean from '../src/assets/images/nb3_arena_biolum_ocean_1796861845236.jpg';
import arenaSynthNebula from '../src/assets/images/nb3_arena_synth_nebula_1796861846342.jpg';
import arenaVaporTemple from '../src/assets/images/nb3_arena_vapor_temple_1796861847078.jpg';
import spriteTankNb3 from '../src/assets/images/nb3_obj_tank_1796862267133.jpg';
import spriteShipNb3 from '../src/assets/images/nb3_obj_ship_1796862267939.jpg';
import spriteOrbNb3 from '../src/assets/images/nb3_obj_orb_1796862268021.jpg';
import { ModernDesignConfig } from '../types';

export const NANO_BANANA_MARQUEE_URL = marqueeNb3;

export type NanoSpriteKind = 'tank' | 'ship' | 'orb';

const NANO_SPRITE_URLS: Record<NanoSpriteKind, string> = {
  tank: spriteTankNb3,
  ship: spriteShipNb3,
  orb: spriteOrbNb3,
};

export const NANO_BANANA_DESIGNS: ModernDesignConfig[] = [
  {
    id: 'nano-cyber-gold',
    signature: 'nano-1',
    nanoIndex: 0,
    name: 'Кибер-Золото',
    subtitle: 'Обсидиан и расплавленное золото',
    pattern: 'artdeco',
    paddleStyle: 'beveled',
    ballStyle: 'plasma',
    pageBgGradient: 'linear-gradient(155deg, #0b0a08 0%, #17120a 52%, #090807 100%)',
    cabinetBg: '#16120c',
    cabinetBorder: 'rgba(250, 204, 21, 0.42)',
    innerBg: '#0c0a07',
    accentHex: '#FACC15',
    accentTextHex: '#0d0a04',
    bgStart: '#0d0b08',
    bgMid: '#14100a',
    bgEnd: '#090806',
    gridColor: 'rgba(250, 204, 21, 0.14)',
    lineColor: 'rgba(253, 224, 71, 0.36)',
    scoreColor: 'rgba(254, 240, 138, 0.24)',
    leftPaddleColor: '#FDE047',
    rightPaddleColor: '#38BDF8',
    ballCoreColor: '#FFFBEB',
    ballGlowColor: '#FACC15',
    trailColor: '#F59E0B',
    wallSparkColor: '#FDE047',
    seed: 3001,
    artworkUrl: arenaCyberGold,
  },
  {
    id: 'nano-volcanic-mech',
    signature: 'nano-2',
    nanoIndex: 1,
    name: 'Лава-Меха',
    subtitle: 'Базальтовая броня и магма',
    pattern: 'hexmesh',
    paddleStyle: 'segmented',
    ballStyle: 'comet',
    pageBgGradient: 'linear-gradient(155deg, #100806 0%, #1d0d08 50%, #0b0706 100%)',
    cabinetBg: '#1a0e0a',
    cabinetBorder: 'rgba(251, 146, 60, 0.44)',
    innerBg: '#0f0806',
    accentHex: '#FB923C',
    accentTextHex: '#120804',
    bgStart: '#120907',
    bgMid: '#1a0c08',
    bgEnd: '#0b0605',
    gridColor: 'rgba(251, 146, 60, 0.14)',
    lineColor: 'rgba(253, 186, 116, 0.34)',
    scoreColor: 'rgba(254, 215, 170, 0.24)',
    leftPaddleColor: '#FB923C',
    rightPaddleColor: '#F43F5E',
    ballCoreColor: '#FFF7ED',
    ballGlowColor: '#F97316',
    trailColor: '#EA580C',
    wallSparkColor: '#FDBA74',
    seed: 3002,
    artworkUrl: arenaVolcanicMech,
  },
  {
    id: 'nano-biolum-ocean',
    signature: 'nano-3',
    nanoIndex: 2,
    name: 'Био-Океан',
    subtitle: 'Сапфировое стекло и неоновый риф',
    pattern: 'stadium',
    paddleStyle: 'capsule',
    ballStyle: 'ring',
    pageBgGradient: 'linear-gradient(155deg, #040d14 0%, #071b24 52%, #030b12 100%)',
    cabinetBg: '#081822',
    cabinetBorder: 'rgba(45, 212, 191, 0.42)',
    innerBg: '#040e16',
    accentHex: '#2DD4BF',
    accentTextHex: '#041312',
    bgStart: '#040e16',
    bgMid: '#071b26',
    bgEnd: '#030b12',
    gridColor: 'rgba(45, 212, 191, 0.14)',
    lineColor: 'rgba(94, 234, 212, 0.34)',
    scoreColor: 'rgba(153, 246, 228, 0.24)',
    leftPaddleColor: '#2DD4BF',
    rightPaddleColor: '#38BDF8',
    ballCoreColor: '#F0FDFA',
    ballGlowColor: '#14B8A6',
    trailColor: '#22D3EE',
    wallSparkColor: '#5EEAD4',
    seed: 3003,
    artworkUrl: arenaBiolumOcean,
  },
  {
    id: 'nano-synth-nebula',
    signature: 'nano-4',
    nanoIndex: 3,
    name: 'Космо-Небула',
    subtitle: 'Бархатный космос и звёздная пыль',
    pattern: 'starfield',
    paddleStyle: 'blade',
    ballStyle: 'prism',
    pageBgGradient: 'linear-gradient(155deg, #090614 0%, #150b29 50%, #070511 100%)',
    cabinetBg: '#130b24',
    cabinetBorder: 'rgba(192, 132, 252, 0.44)',
    innerBg: '#090614',
    accentHex: '#C084FC',
    accentTextHex: '#10061c',
    bgStart: '#090614',
    bgMid: '#130a24',
    bgEnd: '#070510',
    gridColor: 'rgba(192, 132, 252, 0.14)',
    lineColor: 'rgba(216, 180, 254, 0.34)',
    scoreColor: 'rgba(233, 213, 255, 0.24)',
    leftPaddleColor: '#C084FC',
    rightPaddleColor: '#FACC15',
    ballCoreColor: '#FAF5FF',
    ballGlowColor: '#A855F7',
    trailColor: '#E879F9',
    wallSparkColor: '#FDE047',
    seed: 3004,
    artworkUrl: arenaSynthNebula,
  },
  {
    id: 'nano-emerald-deco',
    signature: 'nano-5',
    nanoIndex: 4,
    name: 'Изумруд Деко',
    subtitle: 'Полированный нефрит и филигрань',
    pattern: 'monolith',
    paddleStyle: 'beveled',
    ballStyle: 'plasma',
    pageBgGradient: 'linear-gradient(155deg, #04100c 0%, #092118 52%, #040d0a 100%)',
    cabinetBg: '#091d16',
    cabinetBorder: 'rgba(245, 198, 76, 0.44)',
    innerBg: '#05110d',
    accentHex: '#F5C64C',
    accentTextHex: '#0a140d',
    bgStart: '#04100b',
    bgMid: '#081d15',
    bgEnd: '#030c09',
    gridColor: 'rgba(245, 198, 76, 0.14)',
    lineColor: 'rgba(253, 224, 71, 0.34)',
    scoreColor: 'rgba(254, 240, 138, 0.22)',
    leftPaddleColor: '#F5C64C',
    rightPaddleColor: '#34D399',
    ballCoreColor: '#ECFDF5',
    ballGlowColor: '#F5C64C',
    trailColor: '#10B981',
    wallSparkColor: '#FDE047',
    seed: 3005,
    artworkUrl: arenaVaporTemple,
  },
];

// Shared image cache for instant 60fps Canvas rendering without flicker
const imageCache = new Map<string, HTMLImageElement>();

export function preloadNanoBananaArtworks(): void {
  if (typeof window === 'undefined') return;
  for (const d of NANO_BANANA_DESIGNS) {
    if (d.artworkUrl && !imageCache.has(d.artworkUrl)) {
      const img = new Image();
      img.src = d.artworkUrl;
      imageCache.set(d.artworkUrl, img);
    }
  }
  for (const url of Object.values(NANO_SPRITE_URLS)) {
    if (!imageCache.has(url)) {
      const img = new Image();
      img.src = url;
      imageCache.set(url, img);
    }
  }
}

export function getNanoArtworkImage(url?: string): HTMLImageElement | null {
  if (!url || typeof window === 'undefined') return null;
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.src = url;
    imageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getNanoSprite(kind: NanoSpriteKind): HTMLImageElement | null {
  return getNanoArtworkImage(NANO_SPRITE_URLS[kind]);
}
