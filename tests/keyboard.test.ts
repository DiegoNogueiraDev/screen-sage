import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@nut-tree-fork/nut-js', () => ({
  keyboard: {
    type: vi.fn().mockResolvedValue(undefined),
    pressKey: vi.fn().mockResolvedValue(undefined),
    releaseKey: vi.fn().mockResolvedValue(undefined),
  },
  Key: {
    Enter: 'Enter',
    Tab: 'Tab',
    Escape: 'Escape',
    Backspace: 'Backspace',
    Space: 'Space',
    LeftControl: 'LeftControl',
    LeftAlt: 'LeftAlt',
    LeftShift: 'LeftShift',
    LeftSuper: 'LeftSuper',
    A: 'A',
    C: 'C',
    V: 'V',
    Z: 'Z',
  },
}));

import { typeText, pressKey, hotkey } from '../src/actions/keyboard';
import { keyboard } from '@nut-tree-fork/nut-js';

describe('keyboard actions module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('typeText', () => {
    it('should type text using nut-js keyboard', async () => {
      await typeText('hello@test.com');

      expect(keyboard.type).toHaveBeenCalledWith('hello@test.com');
    });
  });

  describe('pressKey', () => {
    it('should press and release the Enter key', async () => {
      await pressKey('Enter');

      expect(keyboard.pressKey).toHaveBeenCalled();
      expect(keyboard.releaseKey).toHaveBeenCalled();
    });

    it('should press and release the Tab key', async () => {
      await pressKey('Tab');

      expect(keyboard.pressKey).toHaveBeenCalled();
      expect(keyboard.releaseKey).toHaveBeenCalled();
    });
  });

  describe('hotkey', () => {
    it('should press modifier+key combination for Ctrl+A', async () => {
      await hotkey('control', 'a');

      // Should press modifier, press key, release key, release modifier
      expect(keyboard.pressKey).toHaveBeenCalled();
      expect(keyboard.releaseKey).toHaveBeenCalled();
    });

    it('should handle Ctrl+C', async () => {
      await hotkey('control', 'c');

      expect(keyboard.pressKey).toHaveBeenCalled();
    });
  });
});
