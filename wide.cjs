// Verify real viewport coverage and the extra world area, not just CSS dimensions.
const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try {
    const page=await browser.newPage({hasTouch:true});
    page.on('pageerror',e=>{console.error(e);process.exitCode=1});
    page.on('console',m=>{if(m.type()==='error'){console.error(m.text());process.exitCode=1}});
    for(const file of ['indexdev.html','index.html']){
      await page.goto(pathToFileURL(process.cwd()+'/'+file).href);
      for(const [width,height] of [[1280,720],[844,390],[1680,720],[2560,720],[390,844],[915,412]]){
        await page.setViewportSize({width,height});
        await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
        const pixels=await page.evaluate(()=>{
          const g=BWC.Game,canvas=document.querySelector('#game'),ctx=canvas.getContext('2d');
          const rect=canvas.getBoundingClientRect();
          if(rect.left>.02||rect.right<innerWidth-.02||Math.abs(rect.width/canvas.width-rect.height/canvas.height)>.001)throw Error('Incorrect viewport');
          function verify(name){
            for(const x of [0,canvas.width-1]){
              const data=ctx.getImageData(x,0,1,720).data;
              let count=0;
              for(let i=0;i<data.length;i+=4)if(data[i+3] && data[i]+data[i+1]+data[i+2]>25)count++;
              if(count<200)throw Error(name+' empty edge '+x+': '+count);
            }
          }
          g.toTitle();g.render(.016);verify('title');
          const menu=document.querySelector('#title-menu').getBoundingClientRect();
          if(menu.left<0||menu.right>innerWidth)throw Error('menu cropped');
          ctx.clearRect(0,0,canvas.width,720);BWC.Scenes.draw(ctx,'forest',1,{},g);verify('story');
          for(const n of [2,8,1]){
            g.debug.jump(n);ctx.clearRect(0,0,canvas.width,720);g.render(.016);verify('level '+n);
          }
          if(canvas.width>1500){
            let furthest=0;
            const world=g.world,draw=world.getChunk;
            world.getChunk=function(x,y){furthest=Math.max(furthest,x);return draw.call(this,x,y)};
            g.render(.016);if(furthest<Math.floor((canvas.width/g.viewZoom()-1)/512))throw Error('missing terrain');
          }
          return canvas.width;
        });
        console.log(file,width,height,pixels);
        if(file==='index.html' && width===1680){
          await page.evaluate(()=>{document.getElementById('banner').classList.add('hidden');BWC.Input.setTouchVisible(false)});
          await page.screenshot({path:'wide.png'});
        }
      }
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
