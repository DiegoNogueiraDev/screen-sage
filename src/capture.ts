import { screen, Region as NutRegion } from '@nut-tree-fork/nut-js';
import sharp from 'sharp';
import type { Region } from './types';

/**
 * Converts a nut-js Image (raw RGBA data) to a PNG buffer via sharp.
 */
async function nutImageToBuffer(image: { data: Buffer; width: number; height: number }): Promise<Buffer> {
  return sharp(image.data, {
    raw: { width: image.width, height: image.height, channels: 4 },
  })
    .png()
    .toBuffer();
}

/**
 * Captures the entire screen and returns a PNG buffer.
 */
export async function captureScreen(): Promise<Buffer> {
  const image = await screen.grab();
  return nutImageToBuffer(image);
}

/**
 * Captures a specific screen region and returns a PNG buffer.
 */
export async function captureRegion(region: Region): Promise<Buffer> {
  const nutRegion = new NutRegion(region.x, region.y, region.width, region.height);
  const image = await screen.grabRegion(nutRegion);
  return nutImageToBuffer(image);
}

/**
 * Preprocesses an image buffer for OCR: grayscale + normalize.
 * Returns a grayscale PNG buffer with stretched contrast.
 */
export async function preprocessForOCR(buffer: Buffer): Promise<Buffer> {
  return sharp(buffer)
    .grayscale()
    .normalize()
    .png()
    .toBuffer();
}
