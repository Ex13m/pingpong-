import React from 'react';

/**
 * Blurs any focused UI button so Space / Enter gameplay keys never accidentally re-click
 * «Начать», «Пауза», «Стоп», or tab buttons.
 */
export function blurActiveButton(): void {
  if (typeof document === 'undefined') return;
  const active = document.activeElement;
  if (active instanceof HTMLElement && active.tagName === 'BUTTON') {
    active.blur();
  }
}

/**
 * Checks whether an input-like element currently has keyboard focus.
 */
export function isTextInputFocused(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    el.isContentEditable
  );
}

/**
 * Reliable pointer-captured hold handlers for on-screen arcade buttons.
 * Prevents stuck keys on touch cancel, finger slide-off, right-click context menus,
 * and accidental browser scroll/zoom gestures.
 */
export function makeHoldButtonProps(
  onChange: (pressed: boolean) => void
): Pick<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  | 'onPointerDown'
  | 'onPointerUp'
  | 'onPointerCancel'
  | 'onLostPointerCapture'
  | 'onContextMenu'
> {
  return {
    onPointerDown: (e) => {
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported
      }
      onChange(true);
    },
    onPointerUp: (e) => {
      e.preventDefault();
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      onChange(false);
    },
    onPointerCancel: () => {
      onChange(false);
    },
    onLostPointerCapture: () => {
      onChange(false);
    },
    onContextMenu: (e) => {
      e.preventDefault();
    },
  };
}

/**
 * Instant tap handler for grid-turn buttons (Pac-Man / Snake) without 300ms mobile click delay.
 */
export function makeTapButtonProps(
  onTap: () => void
): Pick<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'onPointerDown' | 'onContextMenu'
> {
  return {
    onPointerDown: (e) => {
      e.preventDefault();
      onTap();
    },
    onContextMenu: (e) => {
      e.preventDefault();
    },
  };
}

/**
 * Standard Player 1 & Player 2 fire/action key checks for Local 2P on one PC.
 * Avoids conflicts and supports laptops + full keyboards (Enter, NumpadEnter, Right Shift, Numpad0, Right Ctrl).
 */
export function isP1FireCode(code: string): boolean {
  return code === 'Space' || code === 'KeyE' || code === 'ShiftLeft';
}

export function isP2FireCode(code: string): boolean {
  return (
    code === 'Enter' ||
    code === 'NumpadEnter' ||
    code === 'ShiftRight' ||
    code === 'Numpad0' ||
    code === 'ControlRight'
  );
}
