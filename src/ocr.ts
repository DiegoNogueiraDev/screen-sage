import Tesseract from 'tesseract.js';
import { captureScreen, preprocessForOCR } from './capture';
import { selectROIByEntropy } from './roi-entropy';
import { adaptiveBinarize } from './binarize';
import type { TextMatch, OCRConfig } from './types';
import { DEFAULT_OCR_CONFIG } from './types';

let worker: Tesseract.Worker | null = null;

/**
 * Initializes a Tesseract.js worker for OCR.
 * The worker is reused across calls until destroyOCR() is called.
 */
export async function initOCR(language: string = 'eng'): Promise<void> {
  if (worker) return;
  worker = await Tesseract.createWorker(language);
}

/**
 * Terminates the Tesseract.js worker and frees resources.
 */
export async function destroyOCR(): Promise<void> {
  if (worker) {
    await worker.terminate();
    worker = null;
  }
}

/**
 * Converts a Tesseract word result to a TextMatch object.
 */
function wordToTextMatch(
  word: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } },
  offsetX: number = 0,
  offsetY: number = 0,
): TextMatch {
  const x = word.bbox.x0 + offsetX;
  const y = word.bbox.y0 + offsetY;
  const width = word.bbox.x1 - word.bbox.x0;
  const height = word.bbox.y1 - word.bbox.y0;

  return {
    text: word.text,
    confidence: word.confidence,
    bbox: { x, y, width, height },
    center: {
      x: Math.round(x + width / 2),
      y: Math.round(y + height / 2),
    },
  };
}

/**
 * Runs OCR on a buffer and returns word-level text matches.
 */
export async function recognizeText(buffer: Buffer): Promise<TextMatch[]> {
  if (!worker) {
    await initOCR();
  }

  const result = await worker!.recognize(buffer);
  const words = result.data.words || [];

  return words.map((w: { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } }) =>
    wordToTextMatch(w),
  );
}

/**
 * Full OCR pipeline: capture → preprocess → ROI → binarize → OCR → search.
 * Returns the best match for the given text, or null if not found.
 */
export async function findTextOnScreen(
  text: string,
  config?: Partial<OCRConfig>,
): Promise<TextMatch | null> {
  const cfg = { ...DEFAULT_OCR_CONFIG, ...config };

  if (!worker) {
    await initOCR(cfg.language);
  }

  // 1. Capture screen
  const screenshot = await captureScreen();

  // 2. Preprocess for OCR
  const preprocessed = await preprocessForOCR(screenshot);

  // 3. Select ROI by entropy
  const patches = await selectROIByEntropy(preprocessed, cfg.patchSize, cfg.entropyThreshold);

  // 4. For each patch: binarize and OCR
  const allMatches: TextMatch[] = [];

  for (const patch of patches) {
    const binarized = await adaptiveBinarize(patch.buffer, {
      strategy: cfg.binarizeStrategy,
      k: cfg.niblackK,
      windowSize: cfg.niblackWindow,
    });

    const result = await worker!.recognize(binarized);
    const words = result.data.words || [];

    for (const w of words) {
      allMatches.push(
        wordToTextMatch(
          w as { text: string; confidence: number; bbox: { x0: number; y0: number; x1: number; y1: number } },
          patch.region.x,
          patch.region.y,
        ),
      );
    }
  }

  // 5. Search for target text (case-insensitive)
  const needle = text.toLowerCase();
  const candidates = allMatches.filter(
    (m) => m.text.toLowerCase().includes(needle) && m.confidence >= cfg.confidenceThreshold,
  );

  if (candidates.length === 0) return null;

  // Return the match with highest confidence
  candidates.sort((a, b) => b.confidence - a.confidence);
  return candidates[0];
}
