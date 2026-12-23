// Integration test: walks the event graph, positioning the hero at each encounter.
// Movement and boss AI are tested separately; fights here use explicit defeat events.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 try {
  const page=await browser.newPage({hasTouch:true});
  page.on('pageerror',e=>{console.error(e);process.exitCode=1});
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}});
  await page.goto(pathToFileURL(process.cwd()+'/index.html').href);
  await page.click('[data-act=new]');
  await page.waitForFunction(()=>BWC.UI.scriptActive());
  await page.evaluate(()=>{
    const g=BWC.Game;
    while(BWC.UI.script) BWC.UI.skipScript();
    if(g.levelId!==9)throw Error('start');
    g.player.x=72*32-92;g.player.y=640-g.player.h;g.updateCamera(1);
    if(!g.actionAt(g.player))throw Error('Ugol range');
  });
  await page.keyboard.press('KeyE');await page.waitForFunction(()=>BWC.UI.scriptActive(),null,{timeout:2000});
  await page.evaluate(()=>{BWC.UI.skipScript();const g=BWC.Game;g.player.x=80*32;g.updateCamera(1)});
  await page.tap('[data-t=interact]',{timeout:2000});
  await page.waitForFunction(()=>BWC.Game.levelId===10,null,{timeout:2000});
  console.log(await page.evaluate(()=>{
    const {Game:g,UI,Save,Levels,Input:I}=BWC,dt=1/60;
    const assert=(v,s)=>{if(!v)throw Error(g.levelDef.name+': '+s)};
    function settle(){
      for(let i=0;i<20;i++){
        if(UI.script)UI.skipScript();else if(g.pendingFinal||g.finishing)g.handlePending();
        else if(g.timers.length)g.updateAmbient(.5);else return;
      }throw Error('transition loop');
    }
    function move(x,y){const p=g.player;p.x=x-p.w/2;p.y=y-p.h;p.vx=p.vy=0;g.updateCamera(1);}
    function use(a){
      const p=g.player;move(a.x,a.y+24);
      if(a.done==='t2')move(52*32,16*32);
      assert(g.actionAt(p)===a,'target '+a.label);
      g.render(dt);I.virtual('interact',true);I.virtual('interact',false);p.update(dt,I);settle();
    }
    const route=[];
    for(const level of Levels.slice(1)){
      assert(g.levelId===level.id,'expected '+level.name);route.push(level.name);
      assert(Save.load().level===level.id,'save');
      const id=level.id;g.render(dt);
      for(const cp of g.ents.filter(e=>e.kind==='checkpoint')){
        assert(!g.world.rectSolid(cp.cx-10,cp.y+cp.h-34,20,34,false),'checkpoint inside wall '+cp.idx);
      }
      if(id===3){for(const plate of g.world.plates)g.world.pressPlate(plate);level.tick(g,dt);}
      if([16,4,19].includes(id)){
        const key=id===19?'K':'S';
        for(let x=0;x<g.world.w;x++)if(g.world.grid.some(row=>row[x]===key)){
          move(x*32-42,id===4?1472:640);g.player.specialCdT=0;g.player.mana=100;g.player.trySpecial(false);
          for(let j=0;j<18;j++)for(const e of g.ents)if(!e.dead&&e.kind==='projectile')e.update(dt,g);
          assert(!g.world.grid.some(row=>row[x]===key),'seal '+x);
        }
      }
      if([1,14,5].includes(id)){
        move(level.bossArena.x1+80,level.bossArena.y2);level.tick(g,dt);settle();assert(g.boss,'spawn');
        g.boss.die(g);settle();
      }
      if(id===8){
        level.tick(g,dt);const b=g.boss;b.startPhase3(g);b.spawnIllusion(g);b.illusion.cx=g.player.cx+96;b.illusion.cy=g.player.cy;
        assert(g.actionAt(g.player),'hug range');g.tryInteract(g.player);settle();assert(Save.load().completed,'ending');break;
      }
      if(id===7){for(const x of [33,90]){move(x*32,704);level.tick(g,dt);settle();}}
      if(id===12)g.vision=true;
      for(const a of level.actions||[]){
        use(a);
        if(a.done==='t1') {assert(g.train?.type==='clone','clone');g.ents.find(e=>e instanceof BWC.Ent.Clone).die(g);settle();}
        if(a.done==='t2') {assert(g.train?.type==='bolts','bolts');for(let i=0;i<670&&g.train;i++)g.updateTraining(dt);settle();}
        if(a.done==='t3') {assert(g.train?.type==='runes','runes');for(const [x,y] of level.runeCells){move(x*32-40,(y+1)*32);g.playerFlash(g.player);}settle();}
        if(id===4){assert(g.train?.type==='crystal','crystal');for(const e of g.ents)if(g.train.ids.includes(e.id))e.die(g);g.updateTraining(dt);settle();}
        if(id===2 && a===level.actions[0])assert(!g.flags.l2Sphere,'force must not unlock door');
        else if(a.done)assert(g.flags[a.done],a.done);
      }
      if(id===22){
        move(34*32,640);level.tick(g,dt);settle();
        for(let k=0;k<10&&!g.flags.defendDone;k++){
          for(const e of g.ents)if(e.isEnemy&&!e.dead)e.die(g);
          settle();level.tick(g,dt);settle();
        }
        assert(g.flags.defendDone,'defend');
      }
      if(id===7)continue;
      for(const gem of g.ents.filter(e=>e.type==='emerald')){g.collectEmerald(gem);gem.dead=true;}
      assert(g.isDoorOpen(g.world,g.world.doors[0]),'gate');
      use(g.actions.find(a=>a.door));
    }
    assert(Save.load().emeralds===7,'7 gems');
    for(const [level,flags,expected] of [[4,{},13],[4,{t1:true,t2:true,t3:true},14],[4,{echoDead:true},15],[4,{romance:true},4],[5,{},17],[5,{shamanMet:true},5]]){
      const s=Save.migrate({progressRevision:1,started:true,level,flags,cp:{x:550,y:690,idx:1}});
      if(s.level!==expected||s.cp.x!==0)throw Error('migration '+expected);
    }
    return '23 stages, E, touch, lessons, seals, 7 gems, ending and migration OK: '+route.join(' > ');
  }));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
