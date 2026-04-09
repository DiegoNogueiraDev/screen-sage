import sharp from 'sharp';
import type { ROIPatch } from './types';

/**
 * Calculates the Shannon entropy H(X) = -Σ p(i) * log2(p(i))
 * from a grayscale histogram (256 bins).
 */
function shannonEntropy(histogram: number[], totalPixels: number): number {
  let entropy = 0;
  for (let i = 0; i < histogram.length; i++) {
    if (histogram[i] === 0) continue;
    const p = histogram[i] / totalPixels;
    entropy -= p * Math.log2(p);
  }
  return entropy;
}

/**
 * Calculates the Shannon entropy of an image buffer.
 * Converts to grayscale if needed, builds a 256-bin histogram,
 * and computes H(X).
 */
export async function calculateEntropy(buffer: Buffer): Promise<number> {
  const { data } = await sharp(buffer)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const histogram = new Array<number>(256).fill(0);
  for (let i = 0; i < data.length; i++) {
    histogram[data[i]]++;
  }

  return shannonEntropy(histogram, data.length);
}

/**
 * Divides an image into a grid of patches, calculates the Shannon entropy
 * of each patch, and returns only patches whose entropy exceeds the threshold.
 * This eliminates uniform/empty regions before OCR processing.
 *
 * @param buffer - PNG image buffer
 * @param patchSize - Width and height of each patch in pixels
 * @param threshold - Minimum entropy to retain a patch
 * @returns Array of ROIPatch objects with region, entropy, and buffer data
 */
export async function selectROIByEntropy(
  buffer: Buffer,
  patchSize: number,
  threshold: number,
): Promise<ROIPatch[]> {
  const metadata = await sharp(buffer).metadata();
  const width = metadata.width!;
  const height = metadata.height!;

  const patches: ROIPatch[] = [];
  const cols = Math.floor(width / patchSize);
  const rows = Math.floor(height / patchSize);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = col * patchSize;
      const y = row * patchSize;

      const patchBuffer = await sharp(buffer)
        .extract({ left: x, top: y, width: patchSize, height: patchSize })
        .png()
        .toBuffer();

      const entropy = await calculateEntropy(patchBuffer);

      if (entropy > threshold) {
        patches.push({
          region: { x, y, width: patchSize, height: patchSize },
          entropy,
          buffer: patchBuffer,
        });
      }
    }
  }

  return patches;
}
