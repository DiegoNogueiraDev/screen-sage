import sharp from 'sharp';

/**
 * Computes the optimal global threshold using Otsu's method.
 * Maximizes the inter-class variance σ²_B(t) between foreground and background.
 *
 * @param data - Grayscale pixel data (Uint8Array)
 * @param width - Image width
 * @param height - Image height
 * @returns Optimal threshold (0-255)
 */
export function otsuThreshold(data: Uint8Array, width: number, height: number): number {
  const totalPixels = width * height;

  // Build histogram
  const histogram = new Array<number>(256).fill(0);
  for (let i = 0; i < data.length; i++) {
    histogram[data[i]]++;
  }

  let bestThreshold = 0;
  let maxVariance = 0;

  let sumTotal = 0;
  for (let i = 0; i < 256; i++) {
    sumTotal += i * histogram[i];
  }

  let weightBg = 0;
  let sumBg = 0;

  for (let t = 0; t < 256; t++) {
    weightBg += histogram[t];
    if (weightBg === 0) continue;

    const weightFg = totalPixels - weightBg;
    if (weightFg === 0) break;

    sumBg += t * histogram[t];

    const meanBg = sumBg / weightBg;
    const meanFg = (sumTotal - sumBg) / weightFg;

    const variance = weightBg * weightFg * (meanBg - meanFg) * (meanBg - meanFg);

    if (variance > maxVariance) {
      maxVariance = variance;
      bestThreshold = t;
    }
  }

  return bestThreshold;
}

/**
 * Applies Otsu global binarization to a grayscale image.
 * Returns a binary PNG where pixels are either 0 or 255.
 */
export async function applyOtsu(buffer: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(buffer)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  const threshold = otsuThreshold(pixels, info.width, info.height);

  const output = new Uint8Array(pixels.length);
  for (let i = 0; i < pixels.length; i++) {
    output[i] = pixels[i] <= threshold ? 0 : 255;
  }

  return sharp(Buffer.from(output), { raw: { width: info.width, height: info.height, channels: 1 } })
    .png()
    .toBuffer();
}

/**
 * Builds integral image and integral squared image for O(1) window mean/variance.
 */
function buildIntegralImages(
  data: Uint8Array,
  width: number,
  height: number,
): { integralSum: Float64Array; integralSqSum: Float64Array } {
  const size = width * height;
  const integralSum = new Float64Array(size);
  const integralSqSum = new Float64Array(size);

  for (let y = 0; y < height; y++) {
    let rowSum = 0;
    let rowSqSum = 0;
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const val = data[idx];
      rowSum += val;
      rowSqSum += val * val;

      integralSum[idx] = rowSum + (y > 0 ? integralSum[(y - 1) * width + x] : 0);
      integralSqSum[idx] = rowSqSum + (y > 0 ? integralSqSum[(y - 1) * width + x] : 0);
    }
  }

  return { integralSum, integralSqSum };
}

/**
 * Gets the sum within a rectangular window using integral image.
 */
function windowSum(
  integral: Float64Array,
  width: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  const d = integral[y2 * width + x2];
  const a = x1 > 0 && y1 > 0 ? integral[(y1 - 1) * width + (x1 - 1)] : 0;
  const b = y1 > 0 ? integral[(y1 - 1) * width + x2] : 0;
  const c = x1 > 0 ? integral[y2 * width + (x1 - 1)] : 0;
  return d - b - c + a;
}

/**
 * Applies Niblack local adaptive binarization.
 * T(x,y) = μ(x,y) + k * σ(x,y) where μ and σ are computed in a local window.
 * Uses integral images for O(1) per-pixel computation.
 *
 * @param buffer - Grayscale PNG buffer
 * @param windowSize - Size of the local window (odd recommended)
 * @param k - Niblack parameter (typically -0.2)
 * @returns Binary PNG buffer
 */
export async function applyNiblack(buffer: Buffer, windowSize: number, k: number): Promise<Buffer> {
  const { data, info } = await sharp(buffer)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = new Uint8Array(data);
  const { width, height } = info;
  const halfWindow = Math.floor(windowSize / 2);

  const { integralSum, integralSqSum } = buildIntegralImages(pixels, width, height);
  const output = new Uint8Array(pixels.length);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const x1 = Math.max(0, x - halfWindow);
      const y1 = Math.max(0, y - halfWindow);
      const x2 = Math.min(width - 1, x + halfWindow);
      const y2 = Math.min(height - 1, y + halfWindow);

      const count = (x2 - x1 + 1) * (y2 - y1 + 1);
      const sum = windowSum(integralSum, width, x1, y1, x2, y2);
      const sqSum = windowSum(integralSqSum, width, x1, y1, x2, y2);

      const mean = sum / count;
      const variance = sqSum / count - mean * mean;
      const stddev = Math.sqrt(Math.max(0, variance));

      const threshold = mean + k * stddev;
      output[y * width + x] = pixels[y * width + x] < threshold ? 0 : 255;
    }
  }

  return sharp(Buffer.from(output), { raw: { width, height, channels: 1 } })
    .png()
    .toBuffer();
}

/**
 * Computes global variance of a grayscale image.
 */
function computeGlobalVariance(data: Uint8Array): number {
  let sum = 0;
  let sqSum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data[i];
    sqSum += data[i] * data[i];
  }
  const mean = sum / data.length;
  return sqSum / data.length - mean * mean;
}

export interface BinarizeOptions {
  strategy?: 'auto' | 'otsu' | 'niblack';
  k?: number;
  windowSize?: number;
}

/**
 * Adaptively binarizes an image, auto-selecting between Otsu and Niblack:
 * - High global variance → uniform illumination → Otsu
 * - Low global variance → uneven illumination → Niblack
 *
 * Can be forced to a specific strategy via options.
 */
export async function adaptiveBinarize(buffer: Buffer, options?: BinarizeOptions): Promise<Buffer> {
  const strategy = options?.strategy ?? 'auto';
  const k = options?.k ?? -0.2;
  const windowSize = options?.windowSize ?? 15;

  if (strategy === 'otsu') {
    return applyOtsu(buffer);
  }

  if (strategy === 'niblack') {
    return applyNiblack(buffer, windowSize, k);
  }

  // Auto-select based on global variance
  const { data } = await sharp(buffer)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const variance = computeGlobalVariance(new Uint8Array(data));

  // Threshold: variance > 1000 suggests well-separated modes (Otsu is good)
  // Lower variance suggests subtle/gradient differences (Niblack handles better)
  const VARIANCE_THRESHOLD = 1000;

  if (variance > VARIANCE_THRESHOLD) {
    return applyOtsu(buffer);
  } else {
    return applyNiblack(buffer, windowSize, k);
  }
}
