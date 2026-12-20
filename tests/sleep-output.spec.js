import {test,expect} from '@playwright/test';

test('sound switches produce output and stop closes the graph',async({page})=>{
  await page.addInitScript(()=>{
    const proto=(window.AudioContext||window.webkitAudioContext).prototype;
    const create=proto.createAnalyser;
    proto.createAnalyser=function(){
      window.output=create.call(this);
      return window.output;
    };
  });
  await page.goto('/#Sleep%20sounds');
  await page.getByRole('button',{name:'Play White noise'}).click();
  for(const title of ['White noise','Gentle rain','Moonlight lullaby','Womb heartbeat']){
    if(title!=='White noise')await page.getByRole('button',{name:new RegExp('^'+title)}).click();
    await expect(page.getByRole('heading',{name:title})).toBeVisible();
    await expect(page.getByRole('button',{name:'Stop sound'})).toBeVisible();
    await expect.poll(()=>page.evaluate(()=>{
      const wave=new Float32Array(window.output.fftSize);
      window.output.getFloatTimeDomainData(wave);
      return wave.some(n=>Math.abs(n)>.001);
    })).toBe(true);
  }
  await page.getByRole('button',{name:'Stop sound'}).click();
  await expect.poll(()=>page.evaluate(()=>window.output.context.state)).toBe('closed');
});

test('blocked sound never displays a playing timer',async({page})=>{
  await page.addInitScript(()=>{
    (window.AudioContext||window.webkitAudioContext).prototype.resume=()=>Promise.reject(Error('blocked'));
  });
  await page.goto('/#Sleep%20sounds');
  await page.getByRole('button',{name:'Play sound'}).click();
  await expect(page.getByRole('status')).toContainText('Could not start');
  await expect(page.getByLabel('Time remaining')).toHaveCount(0);
});
