import {mkdir} from 'node:fs/promises';
import {chromium} from '@playwright/test';

const origin=process.env.LIFELOG_PREVIEW_ORIGIN||'http://127.0.0.1:4173';
if(!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin))throw Error('Use a local LifeLog demo.');
const output=new URL('../public/art/fetal/',import.meta.url);
await mkdir(output,{recursive:true});

const browser=await chromium.launch();
try {
  const page=await browser.newPage({viewport:{width:1240,height:900},reducedMotion:'reduce'});
  await page.goto(origin+'/#Pregnancy%20studio');
  const slider=page.getByRole('slider',{name:/Explore gestational week/});
  await page.addStyleTag({content:`
    header, .topbar, .mobiletabs, .side {display:none!important}
    .pregnancy-studio .fetal-stage .modelcanvas {width:480px!important;height:425px!important}
    .fetal-stage .fetal-view-label {visibility:hidden}
  `});
  for(let week=3;week<=42;week++){
    await slider.fill(String(week));
    const rendered=page.locator('.fetal-stage canvas[data-week="'+week+'"]');
    await rendered.screenshot({type:'jpeg',quality:83,path:new URL('week-'+week+'.jpg',output).pathname});
  }
} finally {
  await browser.close();
}
