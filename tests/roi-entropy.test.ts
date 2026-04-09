import { describe, it, expect } from 'vitest';
import sharp from 'sharp';
import { calculateEntropy, selectROIByEntropy } from '../src/roi-entropy';

describe('roi-entropy module', () => {
  describe('calculateEntropy', () => {
    it('should return ~0 entropy for a uniform (solid color) image', async () => {
      const uniform = await sharp({
        create: { width: 64, height: 64, channels: 3, background: { r: 128, g: 128, b: 128 } },
      }).png().toBuffer();

      const entropy = await calculateEntropy(uniform);
      expect(entropy).toBeLessThan(0.1);
    });

    it('should return high entropy for a noisy/varied image', async () => {
      // Create an image with varied pixel values (simulates text)
      const width = 64;
      const height = 64;
      const rawData = Buffer.alloc(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i % 256; // cycling through all 256 values
      }
      const varied = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const entropy = await calculateEntropy(varied);
      // Uniform distribution of 256 values → max entropy = log2(256) = 8
      expect(entropy).toBeGreaterThan(4.0);
    });

    it('should return entropy between 0 and 8 (log2(256))', async () => {
      const width = 64;
      const height = 64;
      const rawData = Buffer.alloc(width * height);
      // Two values: half black, half white → entropy = 1.0
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i < rawData.length / 2 ? 0 : 255;
      }
      const bimodal = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const entropy = await calculateEntropy(bimodal);
      expect(entropy).toBeGreaterThanOrEqual(0);
      expect(entropy).toBeLessThanOrEqual(8);
      // Binary distribution: H ≈ 1.0
      expect(entropy).toBeCloseTo(1.0, 0);
    });
  });

  describe('selectROIByEntropy', () => {
    it('should discard all patches from a uniform image', async () => {
      const uniform = await sharp({
        create: { width: 256, height: 256, channels: 3, background: { r: 200, g: 200, b: 200 } },
      }).png().toBuffer();

      const patches = await selectROIByEntropy(uniform, 64, 2.0);
      expect(patches).toHaveLength(0);
    });

    it('should retain patches with high entropy', async () => {
      // Create 256x256 image: left half uniform, right half varied
      const width = 256;
      const height = 256;
      const rawData = Buffer.alloc(width * height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (x < 128) {
            rawData[y * width + x] = 128; // uniform left half
          } else {
            rawData[y * width + x] = (x * 7 + y * 13) % 256; // varied right half
          }
        }
      }
      const mixed = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const patches = await selectROIByEntropy(mixed, 64, 2.0);

      // Right half patches should be retained, left half discarded
      expect(patches.length).toBeGreaterThan(0);
      // All retained patches should be from right half (x >= 128)
      for (const patch of patches) {
        expect(patch.region.x).toBeGreaterThanOrEqual(128);
      }
    });

    it('should return patches with correct region metadata', async () => {
      const width = 128;
      const height = 128;
      const rawData = Buffer.alloc(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i % 256;
      }
      const noisy = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const patches = await selectROIByEntropy(noisy, 64, 0.0); // threshold 0 = keep all

      // 128/64 = 2 patches per axis → 4 total
      expect(patches).toHaveLength(4);

      // Check patch regions are correctly positioned
      const regions = patches.map((p) => p.region);
      expect(regions).toContainEqual(expect.objectContaining({ x: 0, y: 0, width: 64, height: 64 }));
      expect(regions).toContainEqual(expect.objectContaining({ x: 64, y: 0, width: 64, height: 64 }));
      expect(regions).toContainEqual(expect.objectContaining({ x: 0, y: 64, width: 64, height: 64 }));
      expect(regions).toContainEqual(expect.objectContaining({ x: 64, y: 64, width: 64, height: 64 }));
    });

    it('should include entropy value in each returned patch', async () => {
      const width = 128;
      const height = 128;
      const rawData = Buffer.alloc(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i % 256;
      }
      const noisy = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const patches = await selectROIByEntropy(noisy, 64, 0.0);

      for (const patch of patches) {
        expect(patch.entropy).toBeGreaterThan(0);
        expect(typeof patch.entropy).toBe('number');
      }
    });

    it('should include buffer data for each retained patch', async () => {
      const width = 128;
      const height = 128;
      const rawData = Buffer.alloc(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i % 256;
      }
      const noisy = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      const patches = await selectROIByEntropy(noisy, 64, 0.0);

      for (const patch of patches) {
        expect(patch.buffer).toBeInstanceOf(Buffer);
        expect(patch.buffer.length).toBeGreaterThan(0);
      }
    });

    it('should filter by threshold correctly', async () => {
      const width = 128;
      const height = 128;
      const rawData = Buffer.alloc(width * height);
      for (let i = 0; i < rawData.length; i++) {
        rawData[i] = i % 256;
      }
      const noisy = await sharp(rawData, { raw: { width, height, channels: 1 } })
        .png()
        .toBuffer();

      // With very high threshold, fewer or no patches should pass
      const highThreshold = await selectROIByEntropy(noisy, 64, 99.0);
      const lowThreshold = await selectROIByEntropy(noisy, 64, 0.0);

      expect(highThreshold.length).toBeLessThanOrEqual(lowThreshold.length);
    });
  });
});
