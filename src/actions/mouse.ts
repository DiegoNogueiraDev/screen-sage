import { mouse, Point, Button } from '@nut-tree-fork/nut-js';
import { findTextOnScreen } from '../ocr';
import type { OCRConfig } from '../types';

/**
 * Locates text on screen via OCR and moves the mouse to its center.
 * Throws if the text is not found.
 */
async function moveToText(text: string, config?: Partial<OCRConfig>): Promise<void> {
  const match = await findTextOnScreen(text, config);
  if (!match) {
    throw new Error(`Text "${text}" not found on screen.`);
  }
  await mouse.setPosition(new Point(match.center.x, match.center.y));
}

/**
 * Finds text on screen via OCR and left-clicks at its center.
 */
export async function clickOnText(text: string, config?: Partial<OCRConfig>): Promise<void> {
  await moveToText(text, config);
  await mouse.leftClick();
}

/**
 * Finds text on screen via OCR and double-clicks at its center.
 */
export async function doubleClickOnText(text: string, config?: Partial<OCRConfig>): Promise<void> {
  await moveToText(text, config);
  await mouse.doubleClick(Button.LEFT);
}

/**
 * Finds text on screen via OCR and right-clicks at its center.
 */
export async function rightClickOnText(text: string, config?: Partial<OCRConfig>): Promise<void> {
  await moveToText(text, config);
  await mouse.rightClick();
}

/**
 * Finds text on screen via OCR and hovers over its center (no click).
 */
export async function hoverOnText(text: string, config?: Partial<OCRConfig>): Promise<void> {
  await moveToText(text, config);
}
