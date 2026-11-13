import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(viewport={'width': 420, 'height': 900})
        page = await context.new_page()
        
        # Login
        await page.goto('http://localhost:5173/masuk')
        await page.wait_for_timeout(1000)
        await page.fill('input[type="email"]', 'russtan996@gmail.com')
        await page.fill('input[type="password"]', 'DaraBaru2026!')
        await page.click('button[type="submit"]')
        await page.wait_for_timeout(3000)
        
        await page.goto('http://localhost:5173/posyandu')
        await page.wait_for_timeout(2000)
        
        # Cari tombol tab
        btn = page.locator('button:has-text("Meja Timbang")').first
        if await btn.count() > 0:
            print('Clicking Meja Timbang tab...')
            await btn.click()
            await page.wait_for_timeout(1500)
            await page.screenshot(path=r'E:\darabaru\ss_timbang_tab_active.png', full_page=True)
            print('Captured ss_timbang_tab_active.png')
        else:
            print('Tab button not found, listing buttons:')
            all_btns = await page.locator('.place-pill-tabs button').all_text_contents()
            print('Tabs found:', all_btns)
            
        await browser.close()

asyncio.run(main())
