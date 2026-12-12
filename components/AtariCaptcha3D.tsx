import React, { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, RefreshCw, ShieldCheck } from 'lucide-react';
import { soundEngine } from '../game/soundEngine';
import { VisualTheme } from '../types';

type CaptchaShape = 'fighter' | 'mech_head' | 'prism';

interface CaptchaChallenge {
  challengeId: string;
  targetAngleDeg: number;
  startAngleDeg: number;
  shape: CaptchaShape;
  expiresAt: number;
}

interface AtariCaptcha3DProps {
  theme: VisualTheme;
  verified: boolean;
  onVerified: (token: string) => void;
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

// 3D Vector Wireframe Models (Atari 1979–1983 Battlezone / Star Wars style!)
// Forward nose ALWAYS points along +Z so player clearly sees where the nose aims!
function getShapeMesh(shape: CaptchaShape): { verts: Vec3[]; edges: [number, number][]; noseIdx: number } {
  if (shape === 'mech_head') {
    // Atari Battle-Mech Head with Twin Antennas & Visor pointing +Z
    const verts: Vec3[] = [
      { x: 0, y: 0.12, z: 1.55 },     // 0: Nose visor tip (+Z)
      { x: -0.7, y: 0.45, z: 0.55 },  // 1: Front-top-left
      { x: 0.7, y: 0.45, z: 0.55 },   // 2: Front-top-right
      { x: -0.75, y: -0.35, z: 0.5 }, // 3: Front-bottom-left
      { x: 0.75, y: -0.35, z: 0.5 },  // 4: Front-bottom-right
      { x: -0.65, y: 0.55, z: -0.9 }, // 5: Back-top-left
      { x: 0.65, y: 0.55, z: -0.9 },  // 6: Back-top-right
      { x: -0.65, y: -0.4, z: -0.9 }, // 7: Back-bottom-left
      { x: 0.65, y: -0.4, z: -0.9 },  // 8: Back-bottom-right
      { x: -0.45, y: 1.15, z: -0.3 }, // 9: Left antenna
      { x: 0.45, y: 1.15, z: -0.3 },  // 10: Right antenna
      { x: 0, y: 0.05, z: 1.1 },      // 11: Visor center
    ];
    const edges: [number, number][] = [
      [0, 1], [0, 2], [0, 3], [0, 4], [0, 11],
      [1, 2], [2, 4], [4, 3], [3, 1],
      [5, 6], [6, 8], [8, 7], [7, 5],
      [1, 5], [2, 6], [3, 7], [4, 8],
      [1, 9], [5, 9], [2, 10], [6, 10],
    ];
    return { verts, edges, noseIdx: 0 };
  }

  if (shape === 'prism') {
    // Atari Vector Arrowhead Cruiser pointing +Z
    const verts: Vec3[] = [
      { x: 0, y: 0.05, z: 1.65 },     // 0: Sharp nose (+Z)
      { x: -1.05, y: -0.1, z: -0.65 },// 1: Left wingtip
      { x: 1.05, y: -0.1, z: -0.65 }, // 2: Right wingtip
      { x: 0, y: 0.65, z: -0.25 },    // 3: Dorsal crest
      { x: 0, y: -0.45, z: -0.25 },   // 4: Ventral keel
      { x: -0.42, y: 0.08, z: -1.1 }, // 5: Left thruster
      { x: 0.42, y: 0.08, z: -1.1 },  // 6: Right thruster
    ];
    const edges: [number, number][] = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [1, 3], [2, 3], [1, 4], [2, 4],
      [1, 5], [2, 6], [3, 5], [3, 6], [4, 5], [4, 6], [5, 6],
    ];
    return { verts, edges, noseIdx: 0 };
  }

  // Default: Classic Atari Vector Starfighter pointing +Z
  const verts: Vec3[] = [
    { x: 0, y: 0.0, z: 1.65 },       // 0: Nose cone (+Z)
    { x: -0.35, y: 0.25, z: 0.25 },  // 1: Cockpit left
    { x: 0.35, y: 0.25, z: 0.25 },   // 2: Cockpit right
    { x: 0, y: 0.55, z: -0.2 },      // 3: Canopy peak
    { x: -1.25, y: -0.12, z: -0.65 },// 4: Left wingtip
    { x: 1.25, y: -0.12, z: -0.65 }, // 5: Right wingtip
    { x: -0.45, y: -0.22, z: -0.95 },// 6: Tail left
    { x: 0.45, y: -0.22, z: -0.95 }, // 7: Tail right
    { x: 0, y: 0.72, z: -1.0 },      // 8: Vertical tail fin
  ];
  const edges: [number, number][] = [
    [0, 1], [0, 2], [0, 4], [0, 5],
    [1, 2], [1, 3], [2, 3], [0, 3],
    [1, 4], [2, 5], [4, 6], [5, 7],
    [6, 7], [3, 8], [6, 8], [7, 8],
    [1, 6], [2, 7],
  ];
  return { verts, edges, noseIdx: 0 };
}

function project3D(p: Vec3, yawRad: number, pitchRad: number, cx: number, cy: number, scale: number) {
  // Rotate around Y (yaw)
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const rx = p.x * cosY + p.z * sinY;
  const rz = -p.x * sinY + p.z * cosY;

  // Rotate around X (pitch)
  const cosX = Math.cos(pitchRad);
  const sinX = Math.sin(pitchRad);
  const ry = p.y * cosX - rz * sinX;
  const rz2 = p.y * sinX + rz * cosX;

  const camDist = 4.6;
  const persp = scale / Math.max(1.2, camDist - rz2);
  return {
    x: cx + rx * persp,
    y: cy - ry * persp,
    depth: rz2,
  };
}

export const AtariCaptcha3D: React.FC<AtariCaptcha3DProps> = ({
  theme,
  verified,
  onVerified,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [challenge, setChallenge] = useState<CaptchaChallenge | null>(null);
  const [angleDeg, setAngleDeg] = useState(0);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const startedAtRef = useRef<number>(Date.now());
  const dragRef = useRef<{ active: boolean; startX: number; startAngle: number }>({
    active: false,
    startX: 0,
    startAngle: 0,
  });

  const angleRef = useRef(angleDeg);
  angleRef.current = angleDeg;
  const challengeRef = useRef(challenge);
  challengeRef.current = challenge;

  const loadChallenge = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/captcha/challenge');
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!res.ok || !ct.includes('application/json')) throw new Error('Challenge fetch failed');
      const data = (await res.json()) as CaptchaChallenge;
      setChallenge(data);
      setAngleDeg(data.startAngleDeg);
      startedAtRef.current = Date.now();
    } catch {
      // Offline fallback if server unreachable
      const shapes: CaptchaShape[] = ['fighter', 'mech_head', 'prism'];
      const targetAngleDeg = Math.floor(Math.random() * 24) * 15;
      const startAngleDeg = (targetAngleDeg + 120) % 360;
      setChallenge({
        challengeId: `local_${Date.now().toString(36)}`,
        targetAngleDeg,
        startAngleDeg,
        shape: shapes[Math.floor(Math.random() * shapes.length)],
        expiresAt: Date.now() + 300_000,
      });
      setAngleDeg(startAngleDeg);
      startedAtRef.current = Date.now();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!verified && !challenge) {
      void loadChallenge();
    }
  }, [verified, challenge, loadChallenge]);

  // 60fps Pseudo-3D Atari Vector CRT Canvas Renderer
  useEffect(() => {
    if (verified) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const W = 380;
    const H = 175;
    const cx = W / 2;
    const cy = H * 0.53;

    const render = (now: number) => {
      const ch = challengeRef.current;
      const curAngle = angleRef.current;
      const pulse = 0.5 + 0.5 * Math.sin(now * 0.006);

      // CRT Deep Phosphor Backdrop
      ctx.fillStyle = '#070a0f';
      ctx.fillRect(0, 0, W, H);

      // Perspective Atari Horizon Floor Grid
      ctx.save();
      ctx.strokeStyle = theme === 'atari' ? 'rgba(245, 158, 11, 0.22)' : 'rgba(34, 211, 238, 0.22)';
      ctx.lineWidth = 1;
      const horizonY = H * 0.28;
      for (let i = 0; i <= 6; i++) {
        const t = i / 6;
        const y = horizonY + Math.pow(t, 1.8) * (H - horizonY);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(W, y);
        ctx.stroke();
      }
      for (let gx = -5; gx <= 5; gx++) {
        ctx.beginPath();
        ctx.moveTo(cx + gx * 18, horizonY);
        ctx.lineTo(cx + gx * 88, H);
        ctx.stroke();
      }
      ctx.restore();

      // 3D Orbit Ring on Platform
      const pitchRad = 0.42;
      const scale = 190;
      ctx.save();
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.28)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let s = 0; s <= 48; s++) {
        const a = (s / 48) * Math.PI * 2;
        const pt = project3D({ x: Math.sin(a) * 1.9, y: -0.45, z: Math.cos(a) * 1.9 }, 0, pitchRad, cx, cy, scale);
        if (s === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();

      if (ch) {
        const targetRad = (ch.targetAngleDeg * Math.PI) / 180;
        const userRad = (curAngle * Math.PI) / 180;

        // Glowing Green 3D Target Beacon Gate on the orbit ring
        const beaconBase = project3D(
          { x: Math.sin(targetRad) * 1.92, y: -0.42, z: Math.cos(targetRad) * 1.92 },
          0,
          pitchRad,
          cx,
          cy,
          scale
        );
        const beaconTop = project3D(
          { x: Math.sin(targetRad) * 1.92, y: 0.72, z: Math.cos(targetRad) * 1.92 },
          0,
          pitchRad,
          cx,
          cy,
          scale
        );
        const beaconTip = project3D(
          { x: Math.sin(targetRad) * 1.55, y: 0.12, z: Math.cos(targetRad) * 1.55 },
          0,
          pitchRad,
          cx,
          cy,
          scale
        );

        const diff = Math.abs((((curAngle - ch.targetAngleDeg) % 360) + 540) % 360 - 180);
        const aligned = diff <= 16;

        ctx.save();
        ctx.strokeStyle = aligned ? '#4ade80' : '#22c55e';
        ctx.fillStyle = aligned ? 'rgba(74, 222, 128, 0.95)' : `rgba(34, 197, 94, ${0.6 + pulse * 0.35})`;
        ctx.shadowColor = '#22c55e';
        ctx.shadowBlur = aligned ? 18 : 10;
        ctx.lineWidth = 2.5;

        // Vertical beacon pillar + diamond gate
        ctx.beginPath();
        ctx.moveTo(beaconBase.x, beaconBase.y);
        ctx.lineTo(beaconTop.x, beaconTop.y);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(beaconTop.x, beaconTop.y, 6 + pulse * 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Target inward laser pointer
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(beaconBase.x, beaconBase.y);
        ctx.lineTo(beaconTip.x, beaconTip.y);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('ЦЕЛЬ', beaconTop.x, beaconTop.y - 11);
        ctx.restore();

        // 3D Wireframe Atari Model rotated by userRad
        const mesh = getShapeMesh(ch.shape);
        const bobY = Math.sin(now * 0.004) * 0.06;
        const projVerts = mesh.verts.map((v) =>
          project3D({ x: v.x, y: v.y + bobY, z: v.z }, userRad, pitchRad, cx, cy, scale)
        );

        // Aiming laser ray from ship's nose
        const nosePt = projVerts[mesh.noseIdx];
        const aimFar = project3D(
          { x: Math.sin(userRad) * 1.9, y: bobY, z: Math.cos(userRad) * 1.9 },
          0,
          pitchRad,
          cx,
          cy,
          scale
        );
        ctx.save();
        ctx.strokeStyle = aligned ? '#4ade80' : '#f43f5e';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(nosePt.x, nosePt.y);
        ctx.lineTo(aimFar.x, aimFar.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Wireframe edges with Atari phosphor glow
        ctx.save();
        const wireColor = aligned
          ? '#4ade80'
          : theme === 'atari'
            ? '#fbbf24'
            : '#38bdf8';
        ctx.strokeStyle = wireColor;
        ctx.shadowColor = wireColor;
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2;
        for (const [a, b] of mesh.edges) {
          const pa = projVerts[a];
          const pb = projVerts[b];
          ctx.beginPath();
          ctx.moveTo(pa.x, pa.y);
          ctx.lineTo(pb.x, pb.y);
          ctx.stroke();
        }
        // Bright glowing nose cone dot so direction is unmistakable
        ctx.fillStyle = aligned ? '#bbf7d0' : '#fde047';
        ctx.beginPath();
        ctx.arc(nosePt.x, nosePt.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // CRT HUD Corner Labels
        ctx.save();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`ATARI-3D ID · ${Math.round(curAngle)}°`, 10, 16);
        ctx.textAlign = 'right';
        ctx.fillStyle = aligned ? '#4ade80' : '#fbbf24';
        ctx.fillText(aligned ? 'ЗАХВАТ ЦЕЛИ!' : 'НАВЕДИТЕ НОС →', W - 10, 16);
        ctx.restore();
      }

      // Subtle CRT scanlines
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      for (let y = 0; y < H; y += 3) {
        ctx.fillRect(0, y, W, 1);
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [theme, verified]);

  const handleVerify = async () => {
    if (!challenge || verifying) return;
    setVerifying(true);
    setErrorMsg('');
    const elapsedMs = Date.now() - startedAtRef.current;

    try {
      if (challenge.challengeId.startsWith('local_')) {
        const diff = Math.abs((((angleDeg - challenge.targetAngleDeg) % 360) + 540) % 360 - 180);
        if (diff <= 18 && elapsedMs >= 300) {
          soundEngine.playPowerup();
          onVerified(`local_ok_${Date.now().toString(36)}`);
        } else {
          soundEngine.playWallBounce();
          setErrorMsg('Наведите нос 3D-модели точно на зелёный маяк!');
        }
        return;
      }

      const res = await fetch('/api/captcha/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId: challenge.challengeId,
          angleDeg,
          elapsedMs,
        }),
      });
      const ct = (res.headers.get('content-type') || '').toLowerCase();
      if (!ct.includes('application/json')) {
        const diff = Math.abs((((angleDeg - challenge.targetAngleDeg) % 360) + 540) % 360 - 180);
        if (diff <= 18 && elapsedMs >= 300) {
          soundEngine.playPowerup();
          onVerified(`local_ok_${Date.now().toString(36)}`);
        } else {
          soundEngine.playWallBounce();
          setErrorMsg('Наведите нос 3D-модели точно на зелёный маяк!');
        }
        return;
      }
      const data = (await res.json()) as { verified?: boolean; token?: string; error?: string };
      if (res.ok && data.verified && data.token) {
        soundEngine.playPowerup();
        onVerified(data.token);
      } else {
        soundEngine.playWallBounce();
        setErrorMsg(data.error || 'Проверка не пройдена. Попробуйте ещё раз.');
        void loadChallenge();
      }
    } catch {
      setErrorMsg('Ошибка связи при проверке. Попробуйте обновить 3D-капчу.');
    } finally {
      setVerifying(false);
    }
  };

  if (verified) {
    return (
      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-emerald-500/45 bg-emerald-950/35 text-emerald-200 text-xs font-semibold">
        <span className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          Личность подтверждена (Atari 3D Капча)
        </span>
        <span className="font-mono text-[10px] text-emerald-300/80">HUMAN OK</span>
      </div>
    );
  }

  const nudge = (delta: number) => {
    setAngleDeg((prev) => (prev + delta + 360) % 360);
    soundEngine.playWallBounce();
  };

  return (
    <div
      className={`rounded-xl border p-3 space-y-2.5 ${
        theme === 'atari'
          ? 'bg-[#120d09] border-[#57412b]'
          : 'bg-slate-950/90 border-cyan-500/35'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Псевдо-3D Atari Проверка личности</span>
        </div>
        <button
          type="button"
          onClick={() => void loadChallenge()}
          disabled={loading}
          className="p-1.5 rounded-md bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
          title="Новая 3D-задача"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <p className="text-[11px] text-slate-300">
        Поверните 3D-модель мышью или ползунком так, чтобы её нос указывал на зелёный маяк «ЦЕЛЬ».
      </p>

      <div className="relative mx-auto max-w-[380px] rounded-lg overflow-hidden border border-amber-500/35 bg-black select-none">
        <canvas
          ref={canvasRef}
          width={380}
          height={175}
          className="w-full h-auto block cursor-grab active:cursor-grabbing touch-none"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            dragRef.current = { active: true, startX: e.clientX, startAngle: angleDeg };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            const dx = e.clientX - dragRef.current.startX;
            setAngleDeg(((dragRef.current.startAngle + dx * 1.15) % 360 + 360) % 360);
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onPointerCancel={() => {
            dragRef.current.active = false;
          }}
          aria-label="Псевдо-3D Atari Капча"
        />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => nudge(-15)}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 cursor-pointer"
          aria-label="Повернуть влево"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <input
          type="range"
          min={0}
          max={359}
          value={Math.round(angleDeg)}
          onChange={(e) => setAngleDeg(Number(e.target.value))}
          className="flex-1 accent-amber-400 cursor-pointer"
          aria-label="Угол поворота 3D-модели"
        />
        <button
          type="button"
          onClick={() => nudge(15)}
          className="p-2 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-slate-200 cursor-pointer"
          aria-label="Повернуть вправо"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => void handleVerify()}
          disabled={verifying || loading}
          className="px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#07140d] text-xs font-extrabold whitespace-nowrap cursor-pointer"
        >
          {verifying ? '...' : 'Я не бот'}
        </button>
      </div>

      {errorMsg && (
        <div className="text-[11px] font-semibold text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded-lg px-2.5 py-1.5">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
