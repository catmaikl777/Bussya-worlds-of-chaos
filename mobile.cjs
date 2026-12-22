const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 try{
  const p=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}});
  p.on('pageerror',err=>{console.error(err);process.exitCode=1});
  p.on('console',msg=>{if(msg.type()==='error'){console.error(msg.text());process.exitCode=1}});
  const cdp=await p.context().newCDPSession(p);
  const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
  await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
  const inside=async id=>{
    const rect=await p.locator('#'+id).boundingBox(),size=p.viewportSize();
    assert(rect && rect.width>30 && rect.x>=0 && rect.y>=0 && rect.x+rect.width<=size.width+.5 && rect.y+rect.height<=size.height+.5,id+' '+JSON.stringify(rect));
    return rect;
  };
  for(const [width,height] of [[844,390],[640,360],[915,412],[390,844],[812,375]]){
    await p.setViewportSize({width,height});
    await p.evaluate(()=>{BWC.Game.debug.jump(9);document.getElementById('banner').classList.add('hidden')});
    await p.waitForTimeout(180);
    assert.equal(await p.evaluate(()=>BWC.Game.viewZoom()),1.17);
    const base=await inside('joy-base'),zone=await inside('joy-zone');
    const x=base.x+base.width/2,y=base.y+base.height/2;
    await touch('touchStart',{x,y,id:1});await touch('touchMove',{x:x+42,y,id:1});
    await p.waitForFunction(()=>BWC.Input.moveX()>.8,null,{timeout:1500});
    await inside('joy-base');await inside('joy-knob');
    const jump=await p.locator('[data-t=jump]').boundingBox();
    await touch('touchStart',{x:x+42,y,id:1},{x:jump.x+jump.width/2,y:jump.y+jump.height/2,id:2});
    await p.waitForFunction(()=>BWC.Game.player.vy<0&&BWC.Input.moveX()>.8,null,{timeout:1500});
    if(width===844)await p.screenshot({path:'mobile-game.png'});
    await touch('touchEnd');
    await touch('touchStart',{x:zone.x+zone.width-4,y:zone.y+zone.height-2,id:3});
    await inside('joy-base');await inside('joy-knob');
    assert.equal(await p.evaluate(()=>BWC.Input.moveX()),0);
    await touch('touchCancel');await p.waitForTimeout(70);
    assert.equal(await p.evaluate(()=>BWC.Input.joy.active),false);
    await inside('joy-base');
    assert.equal(await p.evaluate(()=>{BWC.Game.debug.jump(8);return BWC.Game.viewZoom()}),1);
    console.log(width,height,'idle, drag, jump, lower edge, cancel and zoom OK');
  }
  await p.setViewportSize({width:1280,height:720});await p.waitForTimeout(120);
  assert.equal(await p.evaluate(()=>{BWC.Game.debug.jump(9);return BWC.Game.viewZoom()}),1);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
