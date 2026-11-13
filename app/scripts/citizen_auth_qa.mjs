import {chromium} from 'playwright-core';

const target=process.env.QA_URL||'https://warga-ui-qa.darabaru.pages.dev/masuk';
const browser=await chromium.launch({executablePath:'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
try{
  for(const [label,width,height] of [['mobile',390,844],['narrow',320,760],['desktop',1280,900]]){
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
    await page.goto(target,{waitUntil:'networkidle'});
    await page.locator('.citizen-auth').waitFor();
    const geometry=await page.evaluate(()=>( {viewport:innerWidth,documentWidth:document.documentElement.scrollWidth,heading:document.querySelector('.citizen-auth-intro h1')?.textContent}));
    if(geometry.documentWidth>geometry.viewport+1)throw Error(`Horizontal overflow: ${label}`);
    await page.screenshot({path:`screenshots/citizen-auth-${label}-qa.png`,fullPage:true});
    await page.getByRole('button',{name:'Tampilkan kata sandi'}).click();
    if(await page.locator('#citizen-password').getAttribute('type')!=='text')throw Error(`Password visibility failed: ${label}`);
    await page.getByRole('button',{name:'Buat akun',exact:true}).first().click();
    await page.getByLabel('Nama panggilan atau nama lengkap').waitFor();
    await page.screenshot({path:`screenshots/citizen-signup-${label}-qa.png`,fullPage:true});
    await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
    const bottom=await page.evaluate(()=>( {footnote:document.querySelector('.citizen-auth-footnote')?.getBoundingClientRect().bottom,nav:document.querySelector('.pilot-bottom')?.getBoundingClientRect().top}));
    if(bottom.footnote>bottom.nav)throw Error(`Signup content covered by navigation: ${label}`);
    console.log(label,JSON.stringify({...geometry,bottom}));
    await page.close();
  }
}finally{await browser.close()}
