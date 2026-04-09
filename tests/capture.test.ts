import { describe, it, expect, vi, beforeEach } from 'vitest';
import sharp from 'sharp';

// Mock @nut-tree-fork/nut-js before importing capture module
vi.mock('@nut-tree-fork/nut-js', () => {
  const createFakeImage = (width: number, height: number) => {
    const channels = 4; // RGBA
    const data = Buffer.alloc(width * height * channels);
    // Fill with a simple pattern: alternating gray values
    for (let i = 0; i < width * height; i++) {
      const gray = (i % 256);
      data[i * channels] = gray;     // R
      data[i * channels + 1] = gray; // G
      data[i * channels + 2] = gray; // B
      data[i * channels + 3] = 255;  // A
    }
    return { data, width, height };
  };

  class Region {
    constructor(public left: number, public top: number, public width: number, public height: number) {}
    area() { return this.width * this.height; }
  }

  return {
    screen: {
      grab: vi.fn().mockResolvedValue(createFakeImage(1920, 1080)),
      grabRegion: vi.fn().mockImplementation((region: { left: number; top: number; width: number; height: number }) =>
        Promise.resolve(createFakeImage(region.width, region.height))
      ),
    },
    Region,
  };
});

import { captureScreen, captureRegion, preprocessForOCR } from '../src/capture';

describe('capture module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('captureScreen', () => {
    it('should return a valid PNG buffer of the full screen', async () => {
      const buffer = await captureScreen();

      expect(buffer).toBeInstanceOf(Buffer);
      // Verify it's a valid PNG by checking the magic bytes
      expect(buffer[0]).toBe(0x89);
      expect(buffer[1]).toBe(0x50); // 'P'
      expect(buffer[2]).toBe(0x4e); // 'N'
      expect(buffer[3]).toBe(0x47); // 'G'
    });

    it('should capture with correct dimensions', async () => {
      const buffer = await captureScreen();
      const metadata = await sharp(buffer).metadata();

      expect(metadata.width).toBe(1920);
      expect(metadata.height).toBe(1080);
    });
  });

  describe('captureRegion', () => {
    it('should return a PNG buffer of the specified region', async () => {
      const region = { x: 100, y: 200, width: 400, height: 300 };
      const buffer = await captureRegion(region);

      expect(buffer).toBeInstanceOf(Buffer);
      const metadata = await sharp(buffer).metadata();
      expect(metadata.width).toBe(400);
      expect(metadata.height).toBe(300);
    });

    it('should pass correct coordinates to nut-js grabRegion', async () => {
      const { screen } = await import('@nut-tree-fork/nut-js');
      const region = { x: 50, y: 75, width: 200, height: 150 };

      await captureRegion(region);

      expect(screen.grabRegion).toHaveBeenCalledWith(
        expect.objectContaining({
          left: 50,
          top: 75,
          width: 200,
          height: 150,
        })
      );
    });
  });

  describe('preprocessForOCR', () => {
    it('should convert image to grayscale', async () => {
      // Create a color test image (pure red)
      const colorImage = await sharp({
        create: { width: 100, height: 100, channels: 3, background: { r: 255, g: 0, b: 0 } },
      }).png().toBuffer();

      const result = await preprocessForOCR(colorImage);

      // Extract raw pixels and verify all channels are equal (grayscale)
      const { data } = await sharp(result).raw().toBuffer({ resolveWithObject: true });
      const metadata = await sharp(result).metadata();
      const channels = metadata.channels!;

      // Sample some pixels: in grayscale, R=G=B for every pixel
      for (let i = 0; i < Math.min(data.length, channels * 10); i += channels) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        expect(r).toBe(g);
        expect(g).toBe(b);
      }
    });

    it('should return a valid PNG buffer', async () => {
      const input = await sharp({
        create: { width: 100, height: 100, channels: 3, background: { r: 128, g: 128, b: 128 } },
      }).png().toBuffer();

      const result = await preprocessForOCR(input);

      expect(result).toBeInstanceOf(Buffer);
      expect(result[0]).toBe(0x89); // PNG magic byte
    });

    it('should normalize the image (stretch contrast)', async () => {
      // Create a low-contrast image (all pixels near gray)
      const width = 100;
      const height = 100;
      const rawData = Buffer.alloc(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = 120 + (i % 10); // values 120-129, very low contrast
      }
      const lowContrast = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const result = await preprocessForOCR(lowContrast);
      const { data, info } = await sharp(result).raw().toBuffer({ resolveWithObject: true });

      // After normalization, the range should be stretched
      let min = 255, max = 0;
      for (let i = 0; i < data.length; i++) {
        if (data[i] < min) min = data[i];
        if (data[i] > max) max = data[i];
      }

      // Normalized image should have wider range than original 120-129
      expect(max - min).toBeGreaterThan(50);
    });
  });
});
