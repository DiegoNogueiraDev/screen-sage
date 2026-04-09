/**
 * A rectangular region on the screen defined by position and dimensions.
 */
export interface Region {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * A 2D point with x and y coordinates.
 */
export interface Point {
  x: number;
  y: number;
}

/**
 * Result of an OCR text match, including bounding box and confidence.
 */
export interface TextMatch {
  text: string;
  bbox: Region;
  center: Point;
  confidence: number;
}

/**
 * A patch extracted from the screen with its entropy value.
 */
export interface ROIPatch {
  region: Region;
  entropy: number;
  buffer: Buffer;
}

/**
 * 2D affine transformation matrix (3x3 with implicit last row [0, 0, 1]).
 *
 * | a  b  tx |
 * | c  d  ty |
 * | 0  0  1  |
 */
export interface AffineMatrix {
  a: number;
  b: number;
  tx: number;
  c: number;
  d: number;
  ty: number;
}

/**
 * Configuration for the OCR pipeline.
 */
export interface OCRConfig {
  /** Tesseract language code (default: 'eng') */
  language: string;
  /** Minimum OCR confidence 0-100 to accept a match (default: 80) */
  confidenceThreshold: number;
  /** Timeout in milliseconds for wait operations (default: 5000) */
  timeout: number;
  /** Minimum Shannon entropy to include a patch in ROI (default: 2.0) */
  entropyThreshold: number;
  /** Size in pixels of each entropy patch (default: 64) */
  patchSize: number;
  /** Binarization strategy selection (default: 'auto') */
  binarizeStrategy: 'auto' | 'otsu' | 'niblack';
  /** Niblack k parameter, typically negative (default: -0.2) */
  niblackK: number;
  /** Niblack window size in pixels (default: 15) */
  niblackWindow: number;
}

/**
 * Default OCR configuration values.
 */
export const DEFAULT_OCR_CONFIG: OCRConfig = {
  language: 'eng',
  confidenceThreshold: 80,
  timeout: 5000,
  entropyThreshold: 2.0,
  patchSize: 64,
  binarizeStrategy: 'auto',
  niblackK: -0.2,
  niblackWindow: 15,
};
