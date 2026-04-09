import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { TextMatch } from '../src/types';

// Use vi.hoisted so mock variables are available in the hoisted vi.mock factory
const { mockRecognize, mockTerminate, mockWorker } = vi.hoisted(() => {
  const mockRecognize = vi.fn();
  const mockTerminate = vi.fn();
  const mockWorker = {
    recognize: mockRecognize,
    terminate: mockTerminate,
  };
  return { mockRecognize, mockTerminate, mockWorker };
});

vi.mock('tesseract.js', () => ({
  default: {
    createWorker: vi.fn().mockResolvedValue(mockWorker),
  },
  createWorker: vi.fn().mockResolvedValue(mockWorker),
}));

// Mock capture module
vi.mock('../src/capture', () => ({
  captureScreen: vi.fn().mockResolvedValue(Buffer.from('fake-png')),
  captureRegion: vi.fn().mockResolvedValue(Buffer.from('fake-png')),
  preprocessForOCR: vi.fn().mockImplementation((buf: Buffer) => Promise.resolve(buf)),
}));

// Mock ROI module — return the whole image as single patch
vi.mock('../src/roi-entropy', () => ({
  selectROIByEntropy: vi.fn().mockResolvedValue([
    {
      region: { x: 0, y: 0, width: 1920, height: 1080 },
      entropy: 5.0,
      buffer: Buffer.from('fake-patch'),
    },
  ]),
}));

// Mock binarize module
vi.mock('../src/binarize', () => ({
  adaptiveBinarize: vi.fn().mockImplementation((buf: Buffer) => Promise.resolve(buf)),
}));

import { initOCR, destroyOCR, recognizeText, findTextOnScreen } from '../src/ocr';

describe('ocr module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(async () => {
    await destroyOCR();
  });

  describe('initOCR / destroyOCR', () => {
    it('should initialize OCR worker without error', async () => {
      await expect(initOCR('eng')).resolves.not.toThrow();
    });

    it('should destroy OCR worker and terminate it', async () => {
      await initOCR('eng');
      await destroyOCR();

      expect(mockTerminate).toHaveBeenCalled();
    });
  });

  describe('recognizeText', () => {
    it('should return TextMatch array from OCR results', async () => {
      mockRecognize.mockResolvedValueOnce({
        data: {
          words: [
            {
              text: 'Login',
              confidence: 95,
              bbox: { x0: 100, y0: 200, x1: 180, y1: 230 },
            },
            {
              text: 'Password',
              confidence: 88,
              bbox: { x0: 100, y0: 250, x1: 220, y1: 280 },
            },
          ],
        },
      });

      await initOCR('eng');
      const results = await recognizeText(Buffer.from('test-image'));

      expect(results).toHaveLength(2);
      expect(results[0]).toEqual<TextMatch>({
        text: 'Login',
        confidence: 95,
        bbox: { x: 100, y: 200, width: 80, height: 30 },
        center: { x: 140, y: 215 },
      });
      expect(results[1]).toEqual<TextMatch>({
        text: 'Password',
        confidence: 88,
        bbox: { x: 100, y: 250, width: 120, height: 30 },
        center: { x: 160, y: 265 },
      });
    });

    it('should return empty array when no words found', async () => {
      mockRecognize.mockResolvedValueOnce({
        data: { words: [] },
      });

      await initOCR('eng');
      const results = await recognizeText(Buffer.from('empty-image'));

      expect(results).toEqual([]);
    });
  });

  describe('findTextOnScreen', () => {
    it('should return TextMatch when text is found', async () => {
      mockRecognize.mockResolvedValue({
        data: {
          words: [
            {
              text: 'Submit',
              confidence: 92,
              bbox: { x0: 300, y0: 400, x1: 380, y1: 430 },
            },
          ],
        },
      });

      const result = await findTextOnScreen('Submit');

      expect(result).not.toBeNull();
      expect(result!.text).toBe('Submit');
      expect(result!.confidence).toBe(92);
    });

    it('should return null when text is not found', async () => {
      mockRecognize.mockResolvedValue({
        data: {
          words: [
            {
              text: 'Login',
              confidence: 95,
              bbox: { x0: 100, y0: 200, x1: 180, y1: 230 },
            },
          ],
        },
      });

      const result = await findTextOnScreen('XYZ123');

      expect(result).toBeNull();
    });

    it('should filter by confidence threshold', async () => {
      mockRecognize.mockResolvedValue({
        data: {
          words: [
            {
              text: 'LowConf',
              confidence: 50,
              bbox: { x0: 100, y0: 200, x1: 200, y1: 230 },
            },
          ],
        },
      });

      const result = await findTextOnScreen('LowConf', { confidenceThreshold: 90 });

      expect(result).toBeNull();
    });

    it('should find text case-insensitively', async () => {
      mockRecognize.mockResolvedValue({
        data: {
          words: [
            {
              text: 'LOGIN',
              confidence: 95,
              bbox: { x0: 100, y0: 200, x1: 180, y1: 230 },
            },
          ],
        },
      });

      const result = await findTextOnScreen('login');

      expect(result).not.toBeNull();
      expect(result!.text).toBe('LOGIN');
    });

    it('should add patch region offset to coordinates', async () => {
      const { selectROIByEntropy } = await import('../src/roi-entropy');
      vi.mocked(selectROIByEntropy).mockResolvedValueOnce([
        {
          region: { x: 200, y: 100, width: 64, height: 64 },
          entropy: 5.0,
          buffer: Buffer.from('offset-patch'),
        },
      ]);

      mockRecognize.mockResolvedValue({
        data: {
          words: [
            {
              text: 'Offset',
              confidence: 90,
              bbox: { x0: 10, y0: 20, x1: 50, y1: 40 },
            },
          ],
        },
      });

      const result = await findTextOnScreen('Offset');

      expect(result).not.toBeNull();
      // Local coords (10,20)-(50,40) + patch offset (200,100) = (210,120)-(250,140)
      expect(result!.bbox.x).toBe(210);
      expect(result!.bbox.y).toBe(120);
      expect(result!.center.x).toBe(230);
      expect(result!.center.y).toBe(130);
    });
  });
});
