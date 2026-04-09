// Core types
export type { Region, Point, TextMatch, ROIPatch, AffineMatrix, OCRConfig } from './types';
export { DEFAULT_OCR_CONFIG } from './types';

// Screen capture
export { captureScreen, captureRegion, preprocessForOCR } from './capture';

// ROI entropy selection
export { calculateEntropy, selectROIByEntropy } from './roi-entropy';

// Adaptive binarization
export { otsuThreshold, applyOtsu, applyNiblack, adaptiveBinarize } from './binarize';

// OCR engine
export { initOCR, destroyOCR, recognizeText, findTextOnScreen } from './ocr';

// Coordinate transforms
export { createAffineMatrix, transformPoint, invertMatrix, determinant, createDPITransform } from './transform';

// Mouse actions
export { clickOnText, doubleClickOnText, rightClickOnText, hoverOnText } from './actions/mouse';

// Keyboard actions
export { typeText, pressKey, hotkey } from './actions/keyboard';

// Cucumber World
export { OCRWorld } from './world';
