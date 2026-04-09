import { keyboard, Key } from '@nut-tree-fork/nut-js';

/**
 * Maps common key names to nut-js Key enum values.
 */
const KEY_MAP: Record<string, number> = {
  enter: Key.Enter,
  tab: Key.Tab,
  escape: Key.Escape,
  backspace: Key.Backspace,
  space: Key.Space,
  up: Key.Up,
  down: Key.Down,
  left: Key.Left,
  right: Key.Right,
  delete: Key.Delete,
  home: Key.Home,
  end: Key.End,
  pageup: Key.PageUp,
  pagedown: Key.PageDown,
  f1: Key.F1,
  f2: Key.F2,
  f3: Key.F3,
  f4: Key.F4,
  f5: Key.F5,
  f6: Key.F6,
  f7: Key.F7,
  f8: Key.F8,
  f9: Key.F9,
  f10: Key.F10,
  f11: Key.F11,
  f12: Key.F12,
};

/**
 * Maps modifier key names to nut-js Key enum values.
 */
const MODIFIER_MAP: Record<string, number> = {
  control: Key.LeftControl,
  ctrl: Key.LeftControl,
  alt: Key.LeftAlt,
  shift: Key.LeftShift,
  super: Key.LeftSuper,
  meta: Key.LeftSuper,
  command: Key.LeftSuper,
  cmd: Key.LeftSuper,
};

/**
 * Resolves a key name to its nut-js Key enum value.
 */
function resolveKey(name: string): number {
  const lower = name.toLowerCase();

  // Check special key map
  if (KEY_MAP[lower] !== undefined) return KEY_MAP[lower];

  // Check modifier map
  if (MODIFIER_MAP[lower] !== undefined) return MODIFIER_MAP[lower];

  // Single character — map to corresponding Key
  if (name.length === 1) {
    const upper = name.toUpperCase();
    const keyValue = (Key as unknown as Record<string, number>)[upper];
    if (keyValue !== undefined) return keyValue;
  }

  // Try direct lookup on Key enum
  const direct = (Key as unknown as Record<string, number>)[name];
  if (direct !== undefined) return direct;

  throw new Error(`Unknown key: "${name}". Available keys: ${Object.keys(KEY_MAP).join(', ')}`);
}

/**
 * Types text using the nut-js keyboard.
 */
export async function typeText(text: string): Promise<void> {
  await keyboard.type(text);
}

/**
 * Presses and releases a single key.
 */
export async function pressKey(key: string): Promise<void> {
  const keyCode = resolveKey(key);
  await keyboard.pressKey(keyCode);
  await keyboard.releaseKey(keyCode);
}

/**
 * Executes a key combination (e.g., Ctrl+A, Cmd+C).
 */
export async function hotkey(modifier: string, key: string): Promise<void> {
  const modCode = resolveKey(modifier);
  const keyCode = resolveKey(key);
  await keyboard.pressKey(modCode);
  await keyboard.pressKey(keyCode);
  await keyboard.releaseKey(keyCode);
  await keyboard.releaseKey(modCode);
}
