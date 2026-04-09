import { describe, it, expect, vi, beforeEach } from 'vitest';

const { mockFindTextOnScreen } = vi.hoisted(() => {
  const mockFindTextOnScreen = vi.fn();
  return { mockFindTextOnScreen };
});

vi.mock('../src/ocr', () => ({
  findTextOnScreen: mockFindTextOnScreen,
}));

vi.mock('@nut-tree-fork/nut-js', () => ({
  mouse: {
    setPosition: vi.fn().mockResolvedValue(undefined),
    leftClick: vi.fn().mockResolvedValue(undefined),
    doubleClick: vi.fn().mockResolvedValue(undefined),
    rightClick: vi.fn().mockResolvedValue(undefined),
  },
  Point: class Point {
    constructor(public x: number, public y: number) {}
  },
  Button: { LEFT: 0, RIGHT: 1, MIDDLE: 2 },
}));

import { clickOnText, doubleClickOnText, rightClickOnText, hoverOnText } from '../src/actions/mouse';
import { mouse } from '@nut-tree-fork/nut-js';

describe('mouse actions module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('clickOnText', () => {
    it('should find text and click at its center', async () => {
      mockFindTextOnScreen.mockResolvedValueOnce({
        text: 'Submit',
        confidence: 95,
        bbox: { x: 300, y: 400, width: 80, height: 30 },
        center: { x: 340, y: 415 },
      });

      await clickOnText('Submit');

      expect(mockFindTextOnScreen).toHaveBeenCalledWith('Submit', undefined);
      expect(mouse.setPosition).toHaveBeenCalled();
      expect(mouse.leftClick).toHaveBeenCalled();
    });

    it('should throw when text is not found', async () => {
      mockFindTextOnScreen.mockResolvedValueOnce(null);

      await expect(clickOnText('Nonexistent')).rejects.toThrow(/not found/i);
    });
  });

  describe('doubleClickOnText', () => {
    it('should find text and double-click at its center', async () => {
      mockFindTextOnScreen.mockResolvedValueOnce({
        text: 'File',
        confidence: 90,
        bbox: { x: 10, y: 10, width: 40, height: 20 },
        center: { x: 30, y: 20 },
      });

      await doubleClickOnText('File');

      expect(mouse.setPosition).toHaveBeenCalled();
      expect(mouse.doubleClick).toHaveBeenCalled();
    });
  });

  describe('rightClickOnText', () => {
    it('should find text and right-click at its center', async () => {
      mockFindTextOnScreen.mockResolvedValueOnce({
        text: 'Menu',
        confidence: 88,
        bbox: { x: 500, y: 100, width: 60, height: 25 },
        center: { x: 530, y: 113 },
      });

      await rightClickOnText('Menu');

      expect(mouse.setPosition).toHaveBeenCalled();
      expect(mouse.rightClick).toHaveBeenCalled();
    });
  });

  describe('hoverOnText', () => {
    it('should find text and move mouse to its center without clicking', async () => {
      mockFindTextOnScreen.mockResolvedValueOnce({
        text: 'Tooltip',
        confidence: 92,
        bbox: { x: 200, y: 300, width: 70, height: 20 },
        center: { x: 235, y: 310 },
      });

      await hoverOnText('Tooltip');

      expect(mouse.setPosition).toHaveBeenCalled();
      expect(mouse.leftClick).not.toHaveBeenCalled();
      expect(mouse.doubleClick).not.toHaveBeenCalled();
      expect(mouse.rightClick).not.toHaveBeenCalled();
    });
  });
});
