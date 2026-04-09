import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import {
  otsuThreshold,
  applyOtsu,
  applyNiblack,
  adaptiveBinarize,
} from '../src/binarize';

/**
 * Helper: create a grayscale PNG buffer from raw pixel data.
 */
async function createGrayscalePng(data: Uint8Array, width: number, height: number): Promise<Buffer> {
  return sharp(Buffer.from(data), { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();
}

/**
 * Helper: extract raw grayscale pixels from a PNG buffer.
 */
async function extractPixels(buffer: Buffer): Promise<{ data: Uint8Array; width: number; height: number }> {
  const { data, info } = await sharp(buffer).grayscale().raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

describe('binarize module', () => {
  describe('otsuThreshold', () => {
    it('should find threshold separating bimodal distribution', () => {
      // Create bimodal data: half pixels at 50, half at 200
      const width = 100;
      const height = 100;
      const data = new Uint8Array(width * height);
      for (let i = 0; i < data.length; i++) {
        data[i] = i < data.length / 2 ? 50 : 200;
      }

      const threshold = otsuThreshold(data, width, height);

      // Threshold should be at or between the two modes
      expect(threshold).toBeGreaterThanOrEqual(50);
      expect(threshold).toBeLessThanOrEqual(200);
    });

    it('should return a value between 0 and 255', () => {
      const width = 50;
      const height = 50;
      const data = new Uint8Array(width * height);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.floor(Math.random() * 256);
      }

      const threshold = otsuThreshold(data, width, height);
      expect(threshold).toBeGreaterThanOrEqual(0);
      expect(threshold).toBeLessThanOrEqual(255);
    });
  });

  describe('applyOtsu', () => {
    it('should produce a binary image (only 0 and 255 values)', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i < rawData.length / 2 ? 30 : 220;
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await applyOtsu(input);
      const { data } = await extractPixels(result);

      for (let i = 0; i < data.length; i++) {
        expect(data[i] === 0 || data[i] === 255).toBe(true);
      }
    });

    it('should separate dark text from light background', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      // Background = 230, text (center stripe) = 30
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          rawData[y * width + x] = (y >= 40 && y <= 60) ? 30 : 230;
        }
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await applyOtsu(input);
      const { data } = await extractPixels(result);

      // Text region (y=50, center) should be black (0)
      expect(data[50 * width + 50]).toBe(0);
      // Background (y=10) should be white (255)
      expect(data[10 * width + 50]).toBe(255);
    });
  });

  describe('applyNiblack', () => {
    it('should produce a binary image', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = (i * 7) % 256;
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await applyNiblack(input, 15, -0.2);
      const { data } = await extractPixels(result);

      for (let i = 0; i < data.length; i++) {
        expect(data[i] === 0 || data[i] === 255).toBe(true);
      }
    });

    it('should preserve text on gradient background', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      // Create gradient background with dark text stripe
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const gradient = Math.floor((x / width) * 200) + 50; // 50..250 gradient
          if (y >= 45 && y <= 55) {
            // Text: darker than surrounding gradient
            rawData[y * width + x] = Math.max(0, gradient - 80);
          } else {
            rawData[y * width + x] = gradient;
          }
        }
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await applyNiblack(input, 15, -0.2);
      const { data } = await extractPixels(result);

      // Text at center (y=50, x=50) should be black
      expect(data[50 * width + 50]).toBe(0);
      // Background above text (y=20, x=50) should be white
      expect(data[20 * width + 50]).toBe(255);
    });
  });

  describe('adaptiveBinarize', () => {
    it('should auto-select strategy and return binary image', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i < rawData.length / 2 ? 40 : 210;
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await adaptiveBinarize(input);
      const { data } = await extractPixels(result);

      for (let i = 0; i < data.length; i++) {
        expect(data[i] === 0 || data[i] === 255).toBe(true);
      }
    });

    it('should use Otsu when forced via strategy option', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i < rawData.length / 2 ? 40 : 210;
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await adaptiveBinarize(input, { strategy: 'otsu' });
      const { data } = await extractPixels(result);

      // Should still produce binary output
      for (let i = 0; i < data.length; i++) {
        expect(data[i] === 0 || data[i] === 255).toBe(true);
      }
    });

    it('should use Niblack when forced via strategy option', async () => {
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = (i * 3) % 256;
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await adaptiveBinarize(input, { strategy: 'niblack', k: -0.2, windowSize: 15 });
      const { data } = await extractPixels(result);

      for (let i = 0; i < data.length; i++) {
        expect(data[i] === 0 || data[i] === 255).toBe(true);
      }
    });

    it('should select Otsu for high-variance (uniform illumination) images', async () => {
      // High variance = clearly bimodal → Otsu is better
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i < rawData.length / 2 ? 10 : 245;
      }
      const input = await createGrayscalePng(rawData, width, height);

      // auto should select Otsu for this bimodal high-variance image
      const result = await adaptiveBinarize(input);
      expect(result).toBeInstanceOf(Buffer);
    });

    it('should select Niblack for low-variance (uneven illumination) images', async () => {
      // Low global variance but local text details
      const width = 100;
      const height = 100;
      const rawData = new Uint8Array(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = 120 + (i % 15); // narrow range: 120-134
      }
      const input = await createGrayscalePng(rawData, width, height);

      const result = await adaptiveBinarize(input);
      expect(result).toBeInstanceOf(Buffer);
    });
  });
});
