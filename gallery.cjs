// Render real game frames to contact sheets, without touching user saves.
const {chromium}=require('playwright');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1280,height:720}});
    page.on('pageerror',e=>{console.error(e);process.exitCode=1});
    page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}});
    await page.goto(pathToFileURL(process.cwd()+'/indexdev.html').href);
    await page.waitForTimeout(450);
    fs.mkdirSync('preview',{recursive:true});
    await page.screenshot({path:'preview/title.jpg',quality:92});
    const images=await page.evaluate(()=>{
      const g=BWC.Game,src=document.getElementById('game');
      const images={};
      const sheet=document.createElement('canvas');sheet.width=1280;sheet.height=1440;
      const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;
      const exportFrame=(key,canvas)=>{images[key]=canvas.toDataURL('image/jpeg',.92).split(',')[1]};
      for(const [i,id] of [9,2,3,4,17,6,19,8].entries()){
        const n=i+1;g.debug.jump(id);g.time=2.5;
        for(let j=0;j<25;j++)g.stepGame(1/60);
        g.render(1/60);
        if(n===1)exportFrame('forest',src);
        c.drawImage(src,((n-1)%2)*640,Math.floor((n-1)/2)*360,640,360);
      }
      exportFrame('worlds',sheet);
      sheet.height=720;
      for(const [i,[n,boss]] of [[1,'beast'],[14,'echo'],[5,'murka'],[8,'lion']].entries()){
        g.debug.jump(n);g.startBoss(boss);const b=g.boss;
        if(!b)throw Error('No boss '+boss);
        g.player.x=b.cx-205;g.player.y=g.levelDef.bossArena.y2-g.player.h-4;
        for(let j=0;j<65;j++)b.update(1/60,g);
        g.updateCamera(1);g.shakeT=0;g.bigText.t=0;g.render(1/60);
        c.drawImage(src,i%2*640,Math.floor(i/2)*360,640,360);
      }
      exportFrame('bosses',sheet);
      for (const [i,[id,x,y]] of [[9,70,20],[10,85,20],[13,32,20],[4,104,46]].entries()) {
        g.debug.jump(id);g.player.x=x*32;g.player.y=y*32-g.player.h;g.updateCamera(1);g.render(1/60);
        c.drawImage(src,i%2*640,Math.floor(i/2)*360,640,360);
      }
      exportFrame('encounters',sheet);return images;
    });
    for(const [name,data] of Object.entries(images))fs.writeFileSync('preview/'+name+'.jpg',Buffer.from(data,'base64'));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
