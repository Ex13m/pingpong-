import { RefObject, useEffect } from 'react';
import { ArcadeGameId } from '../types';

export const NATIVE_MOUSE_GAMES = new Set<string>([
  'pong',
  'squash3d',
  'airhockey',
  'breakout',
  'laserduel',
  'orbit',
  'pinball',
  'cybertowers',
]);

type PilotProfile = 'horizontal' | 'tetris' | 'cardinal' | 'omni';

function getPilotProfile(gameId: string): PilotProfile | null {
  if (NATIVE_MOUSE_GAMES.has(gameId) || gameId.startsWith('forged:')) return null;
  if (gameId === 'invaders' || gameId === 'glitchrally' || gameId === 'cybervolley') {
    return 'horizontal';
  }
  if (gameId === 'tetrisduel') {
    return 'tetris';
  }
  if (
    gameId === 'pacman' ||
    gameId === 'snake' ||
    gameId === 'tron' ||
    gameId === 'qix' ||
    gameId === 'circuitduel'
  ) {
    return 'cardinal';
  }
  if (
    gameId === 'tanks' ||
    gameId === 'bomberman' ||
    gameId === 'mechasumo' ||
    gameId === 'magnetsoccer' ||
    gameId === 'asteroids'
  ) {
    return 'omni';
  }
  return null;
}

const SYNTHETIC_EVENTS = new WeakSet<Event>();

function emitKey(type: 'keydown' | 'keyup', code: string): void {
  const ev = new KeyboardEvent(type, {
    code,
    key: code.startsWith('Key') ? code.slice(3).toLowerCase() : code === 'Space' ? ' ' : code,
    bubbles: true,
    cancelable: true,
  });
  SYNTHETIC_EVENTS.add(ev);
  window.dispatchEvent(ev);
}

/**
 * Provides responsive mouse & pointer steering/firing directly on the game canvas
 * for keyboard-first arcade games without interfering with physical keyboard controls.
 */
export function useCanvasMousePilot(
  containerRef: RefObject<HTMLElement | null>,
  gameId: ArcadeGameId | string,
  enabled: boolean
): { isNativeMouse: boolean; isPilotSupported: boolean } {
  const isNativeMouse = NATIVE_MOUSE_GAMES.has(gameId) || gameId.startsWith('forged:');
  const profile = getPilotProfile(gameId);
  const isPilotSupported = Boolean(profile);

  useEffect(() => {
    if (!enabled || !profile) return;
    const container = containerRef.current;
    if (!container) return;

    const heldKeys = new Set<string>();
    const pulseTimers = new Map<string, number>();

    const setKeyHeld = (code: string, down: boolean) => {
      if (down && !heldKeys.has(code)) {
        heldKeys.add(code);
        emitKey('keydown', code);
      } else if (!down && heldKeys.has(code)) {
        heldKeys.delete(code);
        emitKey('keyup', code);
      }
    };

    const pulseKey = (code: string, ms = 75) => {
      const prev = pulseTimers.get(code);
      if (prev) window.clearTimeout(prev);
      if (!heldKeys.has(code)) {
        heldKeys.add(code);
        emitKey('keydown', code);
      }
      const tid = window.setTimeout(() => {
        pulseTimers.delete(code);
        if (heldKeys.has(code)) {
          heldKeys.delete(code);
          emitKey('keyup', code);
        }
      }, ms);
      pulseTimers.set(code, tid);
    };

    const releaseAll = () => {
      for (const tid of pulseTimers.values()) {
        window.clearTimeout(tid);
      }
      pulseTimers.clear();
      for (const code of Array.from(heldKeys)) {
        heldKeys.delete(code);
        emitKey('keyup', code);
      }
    };

    // Virtual state for smooth tracking
    let anchorX = 0;
    let anchorY = 0;
    let hasAnchor = false;
    let virtualNormX = 0.5;
    let targetNormX = 0.5;
    let lastTetrisCol = -1;
    let activeSteerTimer: number | null = null;
    let horizontalRaf = 0;
    let mouseInsideCanvas = false;

    const clearSteerTimer = () => {
      if (activeSteerTimer !== null) {
        window.clearTimeout(activeSteerTimer);
        activeSteerTimer = null;
      }
    };

    // Smoothly track horizontal mouse position for invaders / glitchrally / cybervolley
    const runHorizontalLoop = () => {
      if (!mouseInsideCanvas || profile !== 'horizontal') {
        horizontalRaf = 0;
        return;
      }
      const diff = targetNormX - virtualNormX;
      const deadzone = 0.025;
      if (diff < -deadzone) {
        setKeyHeld('KeyA', true);
        setKeyHeld('KeyD', false);
        virtualNormX = Math.max(0.05, virtualNormX - 0.015);
      } else if (diff > deadzone) {
        setKeyHeld('KeyD', true);
        setKeyHeld('KeyA', false);
        virtualNormX = Math.min(0.95, virtualNormX + 0.015);
      } else {
        setKeyHeld('KeyA', false);
        setKeyHeld('KeyD', false);
      }
      horizontalRaf = requestAnimationFrame(runHorizontalLoop);
    };

    const getCanvasFromTarget = (target: EventTarget | null): HTMLCanvasElement | null => {
      if (target instanceof HTMLCanvasElement) return target;
      return null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const canvas = getCanvasFromTarget(e.target);
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      mouseInsideCanvas = true;

      if (profile === 'horizontal') {
        targetNormX = gameId === 'cybervolley' ? Math.min(0.48, nx) * 2.05 : nx;
        if (!horizontalRaf) {
          horizontalRaf = requestAnimationFrame(runHorizontalLoop);
        }
        return;
      }

      if (profile === 'tetris') {
        // P1 board sits on left half of canvas (~5%..45% width, 10 columns)
        const boardNorm = Math.max(0, Math.min(0.99, (nx - 0.06) / 0.38));
        const col = Math.floor(boardNorm * 10);
        if (lastTetrisCol < 0) {
          lastTetrisCol = col;
          return;
        }
        const delta = col - lastTetrisCol;
        if (delta !== 0) {
          lastTetrisCol = col;
          pulseKey(delta > 0 ? 'KeyD' : 'KeyA', 55);
        }
        return;
      }

      if (!hasAnchor) {
        anchorX = e.clientX;
        anchorY = e.clientY;
        hasAnchor = true;
        return;
      }

      const dx = e.clientX - anchorX;
      const dy = e.clientY - anchorY;
      const dist = Math.hypot(dx, dy);

      if (profile === 'cardinal') {
        if (dist >= 18) {
          anchorX = e.clientX;
          anchorY = e.clientY;
          if (Math.abs(dx) >= Math.abs(dy)) {
            setKeyHeld('KeyW', false);
            setKeyHeld('KeyS', false);
            pulseKey(dx > 0 ? 'KeyD' : 'KeyA', 95);
          } else {
            setKeyHeld('KeyA', false);
            setKeyHeld('KeyD', false);
            pulseKey(dy > 0 ? 'KeyS' : 'KeyW', 95);
          }
        }
        return;
      }

      if (profile === 'omni') {
        if (dist >= 10) {
          // Shift anchor smoothly behind cursor so continuous movement holds direction naturally
          anchorX += dx * 0.45;
          anchorY += dy * 0.45;
          const absX = Math.abs(dx);
          const absY = Math.abs(dy);
          if (gameId === 'asteroids') {
            setKeyHeld('KeyA', dx < -6);
            setKeyHeld('KeyD', dx > 6);
            setKeyHeld('KeyW', dy < -5 || dist > 16);
            setKeyHeld('KeyS', false);
          } else {
            setKeyHeld('KeyD', dx > 5 && absX > absY * 0.45);
            setKeyHeld('KeyA', dx < -5 && absX > absY * 0.45);
            setKeyHeld('KeyS', dy > 5 && absY > absX * 0.45);
            setKeyHeld('KeyW', dy < -5 && absY > absX * 0.45);
          }
          clearSteerTimer();
          activeSteerTimer = window.setTimeout(() => {
            setKeyHeld('KeyW', false);
            setKeyHeld('KeyA', false);
            setKeyHeld('KeyS', false);
            setKeyHeld('KeyD', false);
          }, 170);
        }
        // Keep normalized y reference for jump-capable games if needed
        void ny;
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const canvas = getCanvasFromTarget(e.target);
      if (!canvas) return;
      anchorX = e.clientX;
      anchorY = e.clientY;
      hasAnchor = true;

      if (e.button === 0) {
        if (profile === 'tetris') {
          pulseKey('KeyW', 70);
        } else {
          setKeyHeld('Space', true);
        }
      } else if (e.button === 2) {
        if (profile === 'tetris') {
          pulseKey('Space', 70);
        } else if (gameId === 'cybervolley') {
          pulseKey('KeyW', 160);
        } else {
          setKeyHeld('ShiftLeft', true);
          pulseKey('KeyE', 90);
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.button === 0) {
        setKeyHeld('Space', false);
      } else if (e.button === 2) {
        setKeyHeld('ShiftLeft', false);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (getCanvasFromTarget(e.target)) {
        e.preventDefault();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!getCanvasFromTarget(e.target)) return;
      if (profile === 'tetris') {
        e.preventDefault();
        if (e.deltaY > 0) pulseKey('KeyS', 80);
        else pulseKey('KeyW', 70);
      }
    };

    const onPointerLeave = () => {
      mouseInsideCanvas = false;
      hasAnchor = false;
      lastTetrisCol = -1;
      clearSteerTimer();
      releaseAll();
    };

    // Physical keyboard input immediately takes priority and releases virtual mouse holds
    const onPhysicalKeyDown = (e: KeyboardEvent) => {
      if (SYNTHETIC_EVENTS.has(e)) return;
      if (heldKeys.size > 0) {
        clearSteerTimer();
        releaseAll();
      }
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    container.addEventListener('contextmenu', onContextMenu);
    container.addEventListener('wheel', onWheel, { passive: false });
    container.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('keydown', onPhysicalKeyDown, true);
    window.addEventListener('blur', onPointerLeave);

    return () => {
      if (horizontalRaf) cancelAnimationFrame(horizontalRaf);
      clearSteerTimer();
      releaseAll();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('contextmenu', onContextMenu);
      container.removeEventListener('wheel', onWheel);
      container.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('keydown', onPhysicalKeyDown, true);
      window.removeEventListener('blur', onPointerLeave);
    };
  }, [containerRef, enabled, gameId, profile]);

  return { isNativeMouse, isPilotSupported };
}
