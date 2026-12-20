import {test,expect} from '@playwright/test';
import {createECDH} from 'node:crypto';

test('reminder tone and volume can be previewed and persist', async({page},testInfo)=>{
  test.skip(!['desktop-chromium','iphone-webkit','android-phone'].includes(testInfo.project.name));
  const root=testInfo.project.name==='desktop-chromium'?'/':'/mobile/';
  await page.goto(root+'#Care%20planner');
  if(root==='/mobile/'){
    const path=await page.locator('link[rel=manifest]').getAttribute('href');
    const manifest=await page.request.get(new URL(path,page.url()).href);
    expect(await manifest.json()).toMatchObject({id:'/mobile/',start_url:'/mobile/',display:'standalone'});
  }
  const sound=page.getByRole('group',{name:'Reminder sound'});
  await sound.getByLabel('Reminder tone',{exact:true}).selectOption('marimba');
  await sound.getByRole('slider',{name:'Reminder volume'}).fill('25');
  await sound.getByRole('button',{name:'Preview tone'}).click();
  await expect(page.getByRole('status')).toHaveText('Reminder tone played.');
  await page.reload();
  await expect(sound.getByLabel('Reminder tone',{exact:true})).toHaveValue('marimba');
  await expect(sound.getByRole('slider',{name:'Reminder volume'})).toHaveValue('25');
});

test('test push is confirmed by the service worker, not just the send response', async({page,context,baseURL},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium');
  await context.grantPermissions(['notifications'],{origin:baseURL});
  const ecdh=createECDH('prime256v1');
  const publicKey=ecdh.generateKeys().toString('base64url');
  await page.addInitScript(()=>{
    Object.defineProperty(Notification,'permission',{get:()=> 'granted'});
    PushManager.prototype.subscribe=async()=>({
      toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/fictional-test',keys:{p256dh:'placeholder',auth:'placeholder'}}),
    });
  });
  await page.route('**/api/push', route=>route.fulfill({json:route.request().method()==='GET'?{publicKey,active:false}:{ok:true}}));
  let id;
  await page.route('**/api/push/test',route=>{
    id=route.request().postDataJSON().receipt;
    return route.fulfill({json:{receipt:id}});
  });
  await page.goto('/#Care%20planner');
  await page.getByRole('button',{name:'Enable push notifications'}).click();
  await page.getByRole('button',{name:'Send test notification'}).click();
  await expect(page.locator('.push-delivery-status')).toContainText('Waiting for this device');
  const worker=context.serviceWorkers().find(item=>item.url()===baseURL+'/sw.js');
  expect(worker).toBeDefined();
  const displayed=await worker.evaluate(async receipt=>{
    let notification;
    Object.defineProperty(ServiceWorkerRegistration.prototype,'showNotification',{
      configurable:true,value:async(title,options)=>{notification={title,options};},
    });
    const push=new PushEvent('push',{data:'test:'+receipt});
    let completion;
    push.waitUntil=promise=>{completion=promise;};
    self.dispatchEvent(push);
    await completion;
    return notification;
  },id);
  expect(displayed).toMatchObject({title:'LifeLog test notification',options:{tag:'lifelog-test'}});
  await expect(page.locator('.push-delivery-status')).toHaveText('Test notification received on this device.');
  await expect(page.getByText('No test confirmed yet')).toHaveCount(0);
});

test('scheduled test display can be confirmed after the last app tab closes',async({page,context,baseURL},testInfo)=>{
  test.skip(testInfo.project.name!=='desktop-chromium');
  await context.grantPermissions(['notifications'],{origin:baseURL});
  const ecdh=createECDH('prime256v1');
  const publicKey=ecdh.generateKeys().toString('base64url');
  let run;
  let active=false;
  await context.addInitScript(()=>{
    Object.defineProperty(Notification,'permission',{get:()=> 'granted'});
    const fake={toJSON:()=>({endpoint:'https://fcm.googleapis.com/fcm/send/fictional-test',keys:{p256dh:'fake',auth:'fake'}})};
    PushManager.prototype.subscribe=async()=>fake;
    PushManager.prototype.getSubscription=async()=>fake;
  });
  await context.route('**/api/push',route=>{
    if(route.request().method()==='POST'){active=true;return route.fulfill({json:{ok:true}});}
    return route.fulfill({json:{publicKey,active,testRun:run}});
  });
  await context.route('**/api/push/test',route=>{
    const {receipt,background}=route.request().postDataJSON();
    expect(background).toBe(true);
    run={receipt,due:Date.now()+35_000,state:'scheduled'};
    return route.fulfill({json:run});
  });
  await page.goto('/#Care%20planner');
  await page.getByRole('button',{name:'Enable push notifications'}).click();
  await page.getByRole('button',{name:'Test with LifeLog closed'}).click();
  await expect(page.getByText(/test scheduled for about one minute/i)).toBeVisible();
  const worker=context.serviceWorkers().find(item=>item.url()===baseURL+'/sw.js');
  expect(worker).toBeDefined();
  await page.close();
  expect(context.pages()).toHaveLength(0);
  await worker.evaluate(async receipt=>{
    Object.defineProperty(ServiceWorkerRegistration.prototype,'showNotification',{
      configurable:true,value:async()=>{},
    });
    const event=new PushEvent('push',{data:JSON.stringify({web_push:8030,notification:{data:{receipt}}})});
    let completion;
    event.waitUntil=promise=>{completion=promise;};
    self.dispatchEvent(event);
    await completion;
  },run.receipt);
  run.state='accepted';
  const reopened=await context.newPage();
  await reopened.goto('/#Care%20planner');
  await expect(reopened.getByText('This device displayed the scheduled test.')).toBeVisible();
});
