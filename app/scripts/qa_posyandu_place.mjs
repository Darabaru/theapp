import { chromium } from 'playwright-core';

async function run() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2
    });

    const targetUrl = 'https://dcc591d6.darabaru.pages.dev/kader/posyandu';
    console.log('Navigating to', targetUrl);
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });

    // Wait for the place card to load
    await page.waitForSelector('.place-profile-wrap', { timeout: 15000 });
    
    // Screenshot 1: Overview
    await page.screenshot({ path: 'screenshots/posyandu-place-overview.png', fullPage: false });
    console.log('Screenshot 1 captured: Overview');

    // Tab 2: Layanan & SPJ
    const spjTab = page.locator('.place-pill-tab:has-text("Layanan & SPJ")');
    if (await spjTab.count() > 0) {
      await spjTab.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'screenshots/posyandu-place-spj.png', fullPage: false });
      console.log('Screenshot 2 captured: Layanan & SPJ');
    }

    // Tab 3: Kader (5)
    const kaderTab = page.locator('.place-pill-tab:has-text("Kader")');
    if (await kaderTab.count() > 0) {
      await kaderTab.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'screenshots/posyandu-place-kaders.png', fullPage: false });
      console.log('Screenshot 3 captured: Kader');
    }

    // Tab 4: Pengaturan (Edit)
    const settingsTab = page.locator('.place-pill-tab:has-text("Pengaturan")');
    if (await settingsTab.count() > 0) {
      await settingsTab.click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: 'screenshots/posyandu-place-settings.png', fullPage: false });
      console.log('Screenshot 4 captured: Pengaturan');
    }

    console.log('ALL SCREENSHOTS CAPTURED SUCCESSFULLY!');
  } catch (err) {
    console.error('Error during screenshot capture:', err);
  } finally {
    await browser.close();
  }
}

run();
