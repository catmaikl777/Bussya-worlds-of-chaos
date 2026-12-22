// Regression: an attack must finish even if the player crosses its centre.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage();
    page.on('pageerror',e=>{console.error(e);process.exitCode=1});
    page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}});
    await page.goto(pathToFileURL(process.cwd()+'/'+(process.argv[2] || 'indexdev.html')).href);
    console.log(await page.evaluate(()=>{
      const g=BWC.Game,dt=1/60;
      function check(ok,msg){if(!ok)throw Error(msg)}
      function spawn(id,type){
        g.debug.jump(id);g.ents=[];g.startBoss(type);
        const b=g.boss;b.invuln=false;
        g.player.y=b.arena.y2-g.player.h;
        return b;
      }
      function place(x){g.player.x=x-g.player.w/2;}
      for(const sign of [-1,1])for(const low of [false,true]){
        const b=spawn(1,'beast');
        b.setState('idle');b.attackCount=1;b.stateT=1;
        place(b.cx+sign*110);b.update(dt,g);
        check(b.teleType==='charge' && b.dir===sign,'charge preview');
        while(b.state==='tele')b.update(dt,g);
        let hit=false,flips=0;
        for(let i=0;i<200 && b.state==='charge';i++){
          if(!hit && Math.abs(b.cx-g.player.cx)<20)hit=b.applyDamage(low?14:2,sign,g);
          const old=b.dir;b.update(dt,g);if(old!==b.dir)flips++;
        }
        check(hit && !flips && b.state==='stun','hit='+hit+', turns='+flips+', state='+b.state);
        check(Math.abs(sign>0?b.arena.x2-b.x-b.w:b.x-b.arena.x1)<=7,'missed wall');
        for(let i=0;i<70 && b.state==='stun';i++)b.update(dt,g);
        check(b.state==='idle','did not recover');
      }
      const b=spawn(1,'beast');b.setState('idle');
      place(b.cx+100);b.update(dt,g);const dir=b.dir;
      for(let i=0;i<15;i++){place(b.cx+(i%2?1:-1));b.update(dt,g);check(b.dir===dir,'idle flicker')}
      b.beginTele('charge',.4);place(b.cx-120);b.update(dt,g);check(b.dir===dir,'charge reversed during warning');
      b.setState('charge');b.contactDmg=1;b.applyDamage(99,1,g);check(!b.contactDmg,'contact damage while dying');
      const jumper=spawn(1,'beast');jumper.setState('idle');jumper.stateT=1;
      place(jumper.cx+160);jumper.update(dt,g);const landing=jumper.targetX;
      place(jumper.cx-100);jumper.applyDamage(2,-1,g);
      for(let i=0;i<85 && jumper.state!=='stun';i++)jumper.update(dt,g);
      check(jumper.state==='stun' && Math.abs(jumper.cx-landing)<10,'jump retargeted');
      const clone=new BWC.Ent.Clone(100,200);const initial=clone.dir;
      for(let i=0;i<15;i++){place(clone.cx+(i%2?1:-1));clone.update(dt,g);check(clone.dir===initial,'clone flicker')}
      const m=spawn(5,'murka');m.setState('appear');m.teleported=true;place(m.cx+100);
      for(let i=0;i<17;i++)m.update(dt,g);
      check(m.state==='cast' && m.facing===1,'Murka did not aim');
      m.applyDamage(1,1,g);place(m.cx-100);
      for(let i=0;i<20;i++){m.update(dt,g);check(m.facing===1,'Murka flipped during cast')}
      for(const [id,type] of [[14,'echo'],[8,'lion']]){
        const boss=spawn(id,type);place(boss.cx-130);
        for(let i=0;i<110;i++)boss.update(dt,g);
        check(boss.applyDamage(1,-1,g),type+' hit');const x=boss.x;
        let moved=false;
        for(let i=0;i<180;i++){
          boss.update(dt,g);check(Number.isFinite(boss.x+boss.y),type+' invalid position');
          if(Math.abs(boss.x-x)>15)moved=true;
        }
        check(moved && boss.state!=='intro',type+' stuck');
      }
      return 'Charge both directions, damage, enrage, recovery, alignment, death, Murka, Echo and Lion OK';
    }));
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
