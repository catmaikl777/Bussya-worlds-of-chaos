const {chromium} = require('playwright');
const fs = require('node:fs');
(async () => {
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  const page=await browser.newPage();
  page.on('pageerror',e=>{console.error(e);process.exitCode=1});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}});
  await page.goto(require('node:url').pathToFileURL(process.cwd()+'/Bousya.html').href);
  const result=await page.evaluate(()=>{
    const {Game:g,Input:I,Art,Player}=BWC, rows=[];
    const sheet=document.createElement('canvas');sheet.width=1152;sheet.height=400;
    const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#101939';c.fillRect(0,0,1152,400);
    for(const [j,name] of ['mother','daughter'].entries()) {
      const s=Art.SPR[name];
      [s.idle[0],s.run[1],s.jump[0],s.climb[0],s.climb[1],s.atk[1]].forEach((spr,i)=>{
        const w=spr.width*3;c.drawImage(spr,i*192+(192-w)/2,j*192+192-w,w,w);
      });
    }
    const preview=sheet.toDataURL().split(',')[1]; const dt=1/60;
    for(const hero of ['mother','daughter']) for(const [level,x,y,dir,top] of [[1,44,18,1,8],[2,4,120,1,96],[2,16,96,-1,70],[2,7,70,1,44],[2,20,44,-1,18]]){
      g.debug.jump(level);const p=g.player=new Player(g,hero,x*32,y*32);I.clearPressed();p.update(dt,I);
      const key=dir===1?'right':'left';I.virtual(key,true);I.virtual('jump',true);
      let pose=false,up=false;
      for(let i=0;i<420;i++){
        p.update(dt,I); BWC.FX.update(dt);
        if(p.animState()==='climb') {pose=true;p.draw(c);}
        if (p.y+p.h<top*32 && (dir>0 ? p.x>(level===1?50:top===96?7:10)*32 : p.x+p.w<(top===70?14:18)*32)) {
          I.virtual(key,false);I.virtual('jump',false);
        }
        if(p.y+p.h<=top*32+1 && p.onGround){up=true;break;}
      }
      I.virtual(key,false);I.virtual('jump',false);
      rows.push([hero,top,Math.round(p.x),Math.round(p.y+p.h),pose,up]);
    }
    g.debug.jump(1);const p=g.player=new Player(g,'mother',46*32-20,16*32);
    p.update(dt,I);I.virtual('jump',true);p.update(dt,I);I.virtual('jump',false);
    const kick=p.vx<0&&p.vy<0;
    return {rows,kick,sheet:preview};
  });
  fs.writeFileSync('sprites.png',Buffer.from(result.sheet,'base64'));console.log(result.rows,result.kick);
  if(!result.kick||result.rows.some(row=>!row[4]||!row[5]))throw Error('climb failed');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});