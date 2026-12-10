import { BallEffect, ModernDesignConfig } from '../types';
import { getNanoArtworkImage, getNanoSprite } from './nanoBananaThemes';

export interface ModernTrailPoint {
  x: number;
  y: number;
  alpha: number;
  color: string;
}

const seededRandom = (seed: number) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};

export function drawModernCourtBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  design: ModernDesignConfig,
  isIgorMode: boolean,
  nowPerf: number,
  reducedMotion: boolean
): void {
  const t = reducedMotion ? 0 : nowPerf * 0.001;

  // Base gradient fill
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  if (isIgorMode) {
    bgGrad.addColorStop(0, '#140710');
    bgGrad.addColorStop(0.5, '#0b0916');
    bgGrad.addColorStop(1, '#1b0910');
  } else {
    bgGrad.addColorStop(0, design.bgStart);
    bgGrad.addColorStop(0.5, design.bgMid);
    bgGrad.addColorStop(1, design.bgEnd);
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Nano Banana 3 Bespoke 3D Studio Artwork Backdrop
  if (design.artworkUrl) {
    const img = getNanoArtworkImage(design.artworkUrl);
    if (img) {
      ctx.save();
      // Cover-fit image cleanly onto any arena aspect ratio
      const scale = Math.max(width / img.naturalWidth, height / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = (width - dw) / 2;
      const dy = (height - dh) / 2;
      ctx.globalAlpha = isIgorMode ? 0.52 : 0.88;
      ctx.drawImage(img, dx, dy, dw, dh);

      // Subtle center readability veil so moving sprites stay crisp
      const veil = ctx.createRadialGradient(
        width / 2,
        height / 2,
        Math.min(width, height) * 0.14,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.62
      );
      veil.addColorStop(0, isIgorMode ? 'rgba(20, 6, 16, 0.56)' : 'rgba(5, 8, 16, 0.42)');
      veil.addColorStop(1, isIgorMode ? 'rgba(35, 6, 18, 0.36)' : 'rgba(5, 8, 16, 0.14)');
      ctx.globalAlpha = 1;
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, width, height);

      // Animated subtle perimeter shimmer pulse
      const pulseAlpha = 0.25 + Math.sin(t * 2.2) * 0.1;
      ctx.strokeStyle = isIgorMode ? `rgba(251, 113, 133, ${pulseAlpha})` : design.accentHex;
      ctx.globalAlpha = pulseAlpha;
      ctx.lineWidth = 2.5;
      ctx.strokeRect(8, 8, width - 16, height - 16);
      ctx.restore();
      return;
    }
  }

  const gridStroke = isIgorMode ? 'rgba(244, 63, 94, 0.14)' : design.gridColor;
  const lineStroke = isIgorMode ? 'rgba(251, 113, 133, 0.30)' : design.lineColor;

  ctx.save();

  switch (design.pattern) {
    case 'stadium': {
      // Top & bottom subtle stadium floodlight cones
      const topGlow = ctx.createRadialGradient(width / 2, 0, 20, width / 2, 0, width * 0.48);
      topGlow.addColorStop(0, gridStroke);
      topGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, width, height * 0.55);

      const botGlow = ctx.createRadialGradient(width / 2, height, 20, width / 2, height, width * 0.48);
      botGlow.addColorStop(0, gridStroke);
      botGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = botGlow;
      ctx.fillRect(0, height * 0.45, width, height * 0.55);

      // Court outer & service boxes
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      ctx.strokeRect(18, 18, width - 36, height - 36);
      ctx.strokeRect(18, height * 0.22, 135, height * 0.56);
      ctx.strokeRect(width - 153, height * 0.22, 135, height * 0.56);

      // Center circle & dashed net
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 82, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([12, 12]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 18);
      ctx.lineTo(width / 2, height - 18);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'hexmesh': {
      const hexR = 34;
      const dx = hexR * 1.5;
      const dy = hexR * Math.sqrt(3);
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let col = -1; col <= Math.ceil(width / dx) + 1; col++) {
        for (let row = -1; row <= Math.ceil(height / dy) + 1; row++) {
          const cx = col * dx;
          const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
          for (let i = 0; i < 6; i++) {
            const ang = (Math.PI / 3) * i;
            const px = cx + Math.cos(ang) * hexR;
            const py = cy + Math.sin(ang) * hexR;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        }
      }
      ctx.stroke();

      // Center hexagon crest & vertical spine
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI / 3) * i + t * 0.12;
        const px = width / 2 + Math.cos(ang) * 76;
        const py = height / 2 + Math.sin(ang) * 76;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();

      ctx.setLineDash([10, 10]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 14);
      ctx.lineTo(width / 2, height - 14);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'perspective': {
      // Architectural 3D floor perspective grid from top & bottom rails toward horizon
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1.25;
      const midY = height / 2;
      const drift = (t * 24) % 48;

      // Perspective horizontal bands
      for (let i = 1; i <= 7; i++) {
        const ratio = Math.pow(i / 7, 1.55);
        const offset = ratio * (height / 2);
        ctx.beginPath();
        ctx.moveTo(0, midY - offset);
        ctx.lineTo(width, midY - offset);
        ctx.moveTo(0, midY + offset);
        ctx.lineTo(width, midY + offset);
        ctx.stroke();
      }

      // Converging radial grid rays
      for (let x = -200 + drift; x <= width + 200; x += 68) {
        ctx.beginPath();
        ctx.moveTo(width / 2 + (x - width / 2) * 0.35, midY);
        ctx.lineTo(x, 0);
        ctx.moveTo(width / 2 + (x - width / 2) * 0.35, midY);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Crisp horizon & net
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 10);
      ctx.lineTo(width / 2, height - 10);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'artdeco': {
      // Double perimeter frame + stepped corner ornaments
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 1.75;
      ctx.strokeRect(16, 16, width - 32, height - 32);
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      ctx.strokeRect(26, 26, width - 52, height - 52);

      // Four Art Deco corner fans
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 1.5;
      const corners = [
        [26, 26, 1, 1],
        [width - 26, 26, -1, 1],
        [26, height - 26, 1, -1],
        [width - 26, height - 26, -1, -1],
      ];
      for (const [cx, cy, sx, sy] of corners) {
        ctx.strokeRect(cx, cy, 42 * sx, 42 * sy);
        ctx.strokeRect(cx, cy, 24 * sx, 24 * sy);
      }

      // Central Art Deco diamond emblem
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      for (const r of [92, 64, 34]) {
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r, 0);
        ctx.lineTo(0, r);
        ctx.lineTo(-r, 0);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = lineStroke;
      ctx.setLineDash([8, 12]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 26);
      ctx.lineTo(width / 2, height - 26);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'starfield': {
      const rand = seededRandom(design.seed);
      for (let i = 0; i < 72; i++) {
        const sx = rand() * width;
        const sy = rand() * height;
        const size = 1 + rand() * 2.1;
        const phase = rand() * Math.PI * 2;
        const twinkle = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 2.2 + phase));
        ctx.fillStyle = lineStroke;
        ctx.globalAlpha = twinkle;
        ctx.beginPath();
        ctx.arc(sx, sy, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Dual tilted orbital ellipses
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1.6;
      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(0.28 + t * 0.04);
      ctx.beginPath();
      ctx.ellipse(0, 0, 290, 96, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-0.56 - t * 0.07);
      ctx.beginPath();
      ctx.ellipse(0, 0, 230, 82, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Center line
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 14]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 16);
      ctx.lineTo(width / 2, height - 16);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'blueprint': {
      // Precision engineering grid
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 1;
      for (let x = 50; x < width; x += 50) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 50; y < height; y += 50) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Concentric radar circles
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 1.5;
      for (const r of [65, 130, 195]) {
        ctx.setLineDash(r === 130 ? [6, 6] : []);
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Subtle rotating radar needle
      if (!reducedMotion) {
        const ang = t * 0.55;
        ctx.strokeStyle = lineStroke;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(width / 2, height / 2);
        ctx.lineTo(width / 2 + Math.cos(ang) * 195, height / 2 + Math.sin(ang) * 195);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Registration crosshairs
      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width / 2, 16);
      ctx.lineTo(width / 2, height - 16);
      ctx.stroke();
      break;
    }

    case 'chevrons': {
      // Energetic speed chevrons radiating outward from center
      ctx.strokeStyle = gridStroke;
      ctx.lineWidth = 2.5;
      const offset = (t * 28) % 64;
      for (let d = 56 + offset; d < width / 2 - 40; d += 64) {
        // Right pointing chevron
        ctx.beginPath();
        ctx.moveTo(width / 2 + d - 24, height * 0.22);
        ctx.lineTo(width / 2 + d + 16, height / 2);
        ctx.lineTo(width / 2 + d - 24, height * 0.78);
        ctx.stroke();

        // Left pointing chevron
        ctx.beginPath();
        ctx.moveTo(width / 2 - d + 24, height * 0.22);
        ctx.lineTo(width / 2 - d - 16, height / 2);
        ctx.lineTo(width / 2 - d + 24, height * 0.78);
        ctx.stroke();
      }

      // Top & bottom luminous rails
      ctx.fillStyle = lineStroke;
      ctx.fillRect(24, 10, width - 48, 3);
      ctx.fillRect(24, height - 13, width - 48, 3);

      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(width / 2, 18);
      ctx.lineTo(width / 2, height - 18);
      ctx.stroke();
      ctx.setLineDash([]);
      break;
    }

    case 'monolith':
    default: {
      // Crisp Swiss diagonal architectural band + minimal crosshair
      ctx.fillStyle = gridStroke;
      ctx.beginPath();
      ctx.moveTo(width * 0.34, 0);
      ctx.lineTo(width * 0.56, 0);
      ctx.lineTo(width * 0.44, height);
      ctx.lineTo(width * 0.22, height);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = lineStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(width / 2, 24);
      ctx.lineTo(width / 2, height - 24);
      ctx.stroke();

      // Corner L-brackets
      const b = 34;
      const m = 20;
      ctx.beginPath();
      ctx.moveTo(m, m + b);
      ctx.lineTo(m, m);
      ctx.lineTo(m + b, m);
      ctx.moveTo(width - m - b, m);
      ctx.lineTo(width - m, m);
      ctx.lineTo(width - m, m + b);
      ctx.moveTo(m, height - m - b);
      ctx.lineTo(m, height - m);
      ctx.lineTo(m + b, height - m);
      ctx.moveTo(width - m - b, height - m);
      ctx.lineTo(width - m, height - m);
      ctx.lineTo(width - m, height - m - b);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

export function drawModernPaddle(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  width: number,
  height: number,
  color: string,
  side: 'left' | 'right',
  design: ModernDesignConfig,
  extraGlow = 18
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = extraGlow;

  switch (design.paddleStyle) {
    case 'beveled': {
      const cut = 6;
      ctx.beginPath();
      ctx.moveTo(x + cut, top);
      ctx.lineTo(x + width - cut, top);
      ctx.lineTo(x + width, top + cut);
      ctx.lineTo(x + width, top + height - cut);
      ctx.lineTo(x + width - cut, top + height);
      ctx.lineTo(x + cut, top + height);
      ctx.lineTo(x, top + height - cut);
      ctx.lineTo(x, top + cut);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.fillRect(x + 5, top + 12, width - 10, height - 24);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.fillRect(side === 'left' ? x + width - 3 : x + 1, top + 8, 2, height - 16);
      break;
    }

    case 'segmented': {
      const segments = 4;
      const gap = 5;
      const segH = (height - gap * (segments - 1)) / segments;
      for (let i = 0; i < segments; i++) {
        const sy = top + i * (segH + gap);
        ctx.beginPath();
        ctx.roundRect(x, sy, width, segH, 4);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillRect(side === 'left' ? x + 3 : x + width - 6, top + 4, 3, height - 8);
      break;
    }

    case 'blade': {
      const bow = side === 'left' ? 7 : -7;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(x, top + 4);
        ctx.lineTo(x + width - 3, top);
        ctx.quadraticCurveTo(x + width + bow, top + height / 2, x + width - 3, top + height);
        ctx.lineTo(x, top + height - 4);
      } else {
        ctx.moveTo(x + width, top + 4);
        ctx.lineTo(x + 3, top);
        ctx.quadraticCurveTo(x + bow, top + height / 2, x + 3, top + height);
        ctx.lineTo(x + width, top + height - 4);
      }
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (side === 'left') {
        ctx.moveTo(x + width - 4, top + 8);
        ctx.quadraticCurveTo(x + width + bow - 3, top + height / 2, x + width - 4, top + height - 8);
      } else {
        ctx.moveTo(x + 4, top + 8);
        ctx.quadraticCurveTo(x + bow + 3, top + height / 2, x + 4, top + height - 8);
      }
      ctx.stroke();
      break;
    }

    case 'capsule':
    default: {
      ctx.beginPath();
      ctx.roundRect(x, top, width, height, 8);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.roundRect(side === 'left' ? x + 3 : x + width - 7, top + 5, 4, height - 10, 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

export function drawModernBallTrail(
  ctx: CanvasRenderingContext2D,
  trail: ModernTrailPoint[],
  ballRadius: number,
  design: ModernDesignConfig
): void {
  if (trail.length === 0) return;

  for (let i = 0; i < trail.length; i++) {
    const dot = trail[i];
    const progress = (i + 1) / trail.length;
    const r = ballRadius * (0.28 + progress * 0.72);
    ctx.save();
    ctx.globalAlpha = dot.alpha * 0.62;

    if (design.ballStyle === 'prism') {
      ctx.translate(dot.x, dot.y);
      ctx.rotate(Math.PI / 4 + i * 0.14);
      ctx.fillStyle = dot.color;
      ctx.fillRect(-r * 0.8, -r * 0.8, r * 1.6, r * 1.6);
    } else if (design.ballStyle === 'ring') {
      ctx.strokeStyle = dot.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, r * 1.08, 0, Math.PI * 2);
      ctx.stroke();
    } else if (design.ballStyle === 'comet') {
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export function drawModernBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  ballRadius: number,
  ballEffect: BallEffect,
  design: ModernDesignConfig,
  nowPerf: number
): void {
  const coreColor =
    ballEffect === 'fire'
      ? '#FFF7ED'
      : ballEffect === 'curve'
        ? '#F5D0FE'
        : design.ballCoreColor;
  const glowColor =
    ballEffect === 'fire'
      ? '#F97316'
      : ballEffect === 'curve'
        ? '#A855F7'
        : design.ballGlowColor;
  const radius = ballRadius + (ballEffect === 'fire' ? 2 : 0);

  ctx.save();
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = ballEffect === 'normal' ? 18 : 28;

  // Nano Banana 3 generated 3D Plasma Core Orb sprite
  if (design.artworkUrl) {
    const orbImg = getNanoSprite('orb');
    if (orbImg) {
      ctx.translate(x, y);
      ctx.rotate(nowPerf * 0.006);
      ctx.globalCompositeOperation = 'screen';
      const size = radius * 3.1;
      ctx.drawImage(orbImg, -size / 2, -size / 2, size, size);
      ctx.restore();
      return;
    }
  }

  switch (design.ballStyle) {
    case 'prism': {
      ctx.translate(x, y);
      ctx.rotate(nowPerf * 0.008);
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.moveTo(0, -radius * 1.25);
      ctx.lineTo(radius * 1.25, 0);
      ctx.lineTo(0, radius * 1.25);
      ctx.lineTo(-radius * 1.25, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = glowColor;
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    }

    case 'ring': {
      ctx.strokeStyle = coreColor;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.08, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = glowColor;
      ctx.beginPath();
      ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'comet': {
      const grad = ctx.createRadialGradient(x, y, 1, x, y, radius * 1.35);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.55, coreColor);
      grad.addColorStop(1, glowColor);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, radius * 1.1, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'plasma':
    default: {
      ctx.fillStyle = coreColor;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}
