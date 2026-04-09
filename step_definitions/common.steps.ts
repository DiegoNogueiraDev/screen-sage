import { Given, When, Then, Before, After } from '@cucumber/cucumber';
import { OCRWorld } from '../src/world';
import { findTextOnScreen } from '../src/ocr';
import { clickOnText, doubleClickOnText, rightClickOnText, hoverOnText } from '../src/actions/mouse';
import { typeText, pressKey, hotkey } from '../src/actions/keyboard';
import { captureScreen } from '../src/capture';

// ── Lifecycle Hooks ──

Before(async function (this: OCRWorld) {
  await this.init();
});

After(async function (this: OCRWorld) {
  await this.cleanup();
});

// ── English Steps ──

Given('I see the text {string} on screen', async function (this: OCRWorld, text: string) {
  const match = await findTextOnScreen(text, this.config);
  if (!match) {
    this.lastScreenshot = await captureScreen();
    throw new Error(`Expected text "${text}" to be visible on screen, but it was not found.`);
  }
  this.lastMatch = match;
});

When('I click on text {string}', async function (this: OCRWorld, text: string) {
  await clickOnText(text, this.config);
});

When('I double click on text {string}', async function (this: OCRWorld, text: string) {
  await doubleClickOnText(text, this.config);
});

When('I right click on text {string}', async function (this: OCRWorld, text: string) {
  await rightClickOnText(text, this.config);
});

When('I hover on text {string}', async function (this: OCRWorld, text: string) {
  await hoverOnText(text, this.config);
});

When('I type {string}', async function (this: OCRWorld, text: string) {
  await typeText(text);
});

When('I press the key {string}', async function (this: OCRWorld, key: string) {
  await pressKey(key);
});

When('I press {string}+{string}', async function (this: OCRWorld, modifier: string, key: string) {
  await hotkey(modifier, key);
});

Then('I should see the text {string}', async function (this: OCRWorld, text: string) {
  const match = await findTextOnScreen(text, this.config);
  if (!match) {
    this.lastScreenshot = await captureScreen();
    throw new Error(`Expected text "${text}" to be visible on screen, but it was not found.`);
  }
  this.lastMatch = match;
});

Then('I should not see the text {string}', async function (this: OCRWorld, text: string) {
  const match = await findTextOnScreen(text, this.config);
  if (match) {
    throw new Error(`Expected text "${text}" to NOT be visible on screen, but it was found at (${match.center.x}, ${match.center.y}).`);
  }
});

// ── Portuguese Steps ──

Given('eu vejo o texto {string} na tela', async function (this: OCRWorld, text: string) {
  const match = await findTextOnScreen(text, this.config);
  if (!match) {
    this.lastScreenshot = await captureScreen();
    throw new Error(`Texto "${text}" esperado na tela, mas nao foi encontrado.`);
  }
  this.lastMatch = match;
});

When('eu clico no texto {string}', async function (this: OCRWorld, text: string) {
  await clickOnText(text, this.config);
});

When('eu clico duas vezes no texto {string}', async function (this: OCRWorld, text: string) {
  await doubleClickOnText(text, this.config);
});

When('eu clico com botao direito no texto {string}', async function (this: OCRWorld, text: string) {
  await rightClickOnText(text, this.config);
});

When('eu passo o mouse sobre o texto {string}', async function (this: OCRWorld, text: string) {
  await hoverOnText(text, this.config);
});

When('eu digito {string}', async function (this: OCRWorld, text: string) {
  await typeText(text);
});

When('eu pressiono a tecla {string}', async function (this: OCRWorld, key: string) {
  await pressKey(key);
});

When('eu pressiono {string}+{string}', async function (this: OCRWorld, modifier: string, key: string) {
  await hotkey(modifier, key);
});

Then('eu devo ver o texto {string}', async function (this: OCRWorld, text: string) {
  const match = await findTextOnScreen(text, this.config);
  if (!match) {
    this.lastScreenshot = await captureScreen();
    throw new Error(`Texto "${text}" esperado na tela, mas nao foi encontrado.`);
  }
  this.lastMatch = match;
});

Then('eu nao devo ver o texto {string}', async function (this: OCRWorld, text: string) {
  const match = await findTextOnScreen(text, this.config);
  if (match) {
    throw new Error(`Texto "${text}" NAO deveria estar na tela, mas foi encontrado em (${match.center.x}, ${match.center.y}).`);
  }
});
