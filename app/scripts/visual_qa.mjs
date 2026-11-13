import {chromium} from 'playwright-core';

const browser=await chromium.launch({
  executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  headless:true,
});
const target=process.env.QA_URL||'https://warga-ui-qa.darabaru.pages.dev/warga';
try{
  for(const [label,width,height] of [['mobile',390,844],['narrow',320,760],['desktop',1280,900]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    await page.goto(target,{waitUntil:'networkidle'});
    await page.locator('.citizen-home').waitFor();
    const geometry=await page.evaluate(()=>({
      viewport:innerWidth,
      documentWidth:document.documentElement.scrollWidth,
      hero:document.querySelector('.citizen-hero')?.getBoundingClientRect().height,
      voucher:document.querySelector('.citizen-voucher')?.getBoundingClientRect().width,
      nav:document.querySelector('.pilot-bottom')?.getBoundingClientRect().width,
    }));
    await page.screenshot({path:`screenshots/citizen-${label}-qa.png`,fullPage:true});
    console.log(label,JSON.stringify(geometry));
    if(geometry.documentWidth>geometry.viewport+1)throw Error(`Horizontal overflow at ${label}`);
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    const bottom=await page.evaluate(()=>( {
      status:document.querySelector('.citizen-status-card')?.getBoundingClientRect().bottom,
      nav:document.querySelector('.pilot-bottom')?.getBoundingClientRect().top,
    }));
    if(bottom.status>bottom.nav)throw Error(`Status card hidden by navigation at ${label}: ${JSON.stringify(bottom)}`);
    await page.getByRole('link',{name:'Lihat Semua'}).first().click();
    await page.waitForURL('**/warga/program');
    await page.close();
  }
}finally{await browser.close()}
