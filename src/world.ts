import { World, IWorldOptions, setWorldConstructor } from '@cucumber/cucumber';
import { initOCR, destroyOCR } from './ocr';
import type { TextMatch, OCRConfig } from './types';
import { DEFAULT_OCR_CONFIG } from './types';

/**
 * Custom Cucumber World that holds OCR session state.
 */
export class OCRWorld extends World {
  public config: OCRConfig;
  public lastScreenshot: Buffer | null = null;
  public lastMatch: TextMatch | null = null;

  constructor(options: IWorldOptions) {
    super(options);
    this.config = { ...DEFAULT_OCR_CONFIG, ...(options.parameters as Partial<OCRConfig>) };
  }

  /**
   * Initializes the OCR worker for this session.
   */
  async init(): Promise<void> {
    await initOCR(this.config.language);
  }

  /**
   * Destroys the OCR worker and cleans up resources.
   */
  async cleanup(): Promise<void> {
    await destroyOCR();
    this.lastScreenshot = null;
    this.lastMatch = null;
  }
}

setWorldConstructor(OCRWorld);
