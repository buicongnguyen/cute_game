// Fresh profiles first show the three welcome cards (welcome-cards.ts); older builds showed Pepper's welcome offer.
// Layout and gameplay fixtures skip the cards (or take the ordinary "No, thanks" path) before interacting with the world HUD.
export async function dismissWelcome(page) {
  const skip = page.locator('[data-wc="skip"]'), decline = page.locator('[data-action="welcome-pass"]');
  await skip.or(decline).first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
  for (const button of [skip, decline]) if (await button.isVisible()) {
    await button.click();
    await page.waitForSelector('#dialog-layer', { state: 'hidden' });
  }
}

/** The browser for the suites: the graphics card draws, and the story's opening film is left with its own Skip button as soon as it starts. */
export async function launchGame(chromium) {
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] }), open = browser.newContext.bind(browser);
  browser.newContext = async options => {
    const context = await open(options);
    await context.addInitScript(() => { setInterval(() => document.querySelector('dialog.story-film[open] .film-skip')?.click(), 120); });
    return context;
  };
  return browser;
}
