(function (B) {
  'use strict';
  const hash = B.U.hash, {sin, cos, floor} = Math;
  let vista;
  // Paint the distant landscape once, at native pixel resolution.
  function landscape(width) {
    const shift=(width-640)/2;
    const sheet = document.createElement('canvas'); sheet.width = width; sheet.height = 360;
    const c = sheet.getContext('2d');
    function box(x,y,w,h,color) { c.fillStyle = color; c.fillRect(floor(x),floor(y),floor(w),floor(h)); }
    function disc(x,y,r,color) {
      for(let j=-r;j<=r;j++) {const w=floor(Math.sqrt(r*r-j*j));box(x-w,y+j,w*2+1,1,color);}
    }
    const sky=c.createLinearGradient(0,0,0,242);
    ['#080e30','#1c306a','#4856a0','#bf80ad','#ffbe91'].forEach((s,i)=>sky.addColorStop(i/4,s)); box(0,0,width,360,sky);
    for(let i=0;i<440;i++) box(hash(i,1)*width,hash(i,2)*177,1,1,'#c6efffa8');
    const glow=c.createRadialGradient(463+shift,108,40,463+shift,108,153);glow.addColorStop(0,'#8fffffa6');glow.addColorStop(1,'#63dbff00');box(300+shift,0,340,260,glow);
    disc(463+shift,108,62,'#bdf8fa');disc(463+shift,106,60,'#fff9da');
    for(let i=1;i<29;i++){const a=i*2.4,r=hash(i,5)*53;disc(463+shift+r*cos(a),106+r*sin(a),1+floor(hash(i,8)*7),'#e7e8d6');}
    for(let i=1;i<42;i++) {
      const x=hash(i,4)*(width+20), y=127+hash(i,7)*83;
      for(let j=0;j<9;j++) box(x+hash(i,j)*51,y+hash(j,i)*7,6+hash(i+6,j)*48,1+j%3,'#ffd6cb4d');
    }
    function fir(x,y,h,col) {
      box(x-1,y-h,2,h,col);
      for(let j=2;j<h;j++){const w=floor(j*.2*(.5+(j%9)/13)+hash(j,x)*2); box(x-w,y-h+j,2*w+1,1,col);}
    }
    for(let k=0;k<3;k++) for(let x=0;x<width;x++) {
      const y=193+k*20-(33-k*9)*Math.abs(sin(x*.022+k*4)) + sin(x*.086+k)*5+hash(x,k)*3;
      const color=['#655892','#403e7d','#242956'][k]; box(x,y,1,245-y,color);
      if(k===2 && x%3===0) fir(x,y+2,5+floor(hash(x,11)*12),color);
    }
    const lake=c.createLinearGradient(0,231,0,320);lake.addColorStop(0,'#9285bd');lake.addColorStop(1,'#182851');box(0,231,width,115,lake);
    for(let i=1;i<510;i++) box(hash(i,3)*width,231+hash(i,7)*80,2+hash(i,2)*22,1,'#30397759');
    for(let i=1;i<100;i++) box(453+shift+(hash(i,9)-.5)*91,231+hash(i,6)*63,3+hash(i,5)*25,1,'#ffefce94');
    for(let x=0;x<width;x++) {
      const y=292+sin(x*.032)*5+sin(x*.066)*3 + hash(x,9)*3;
      box(x,y,1,90,'#101532');box(x,y,1,2+hash(x,4)*3,'#436289');
      if(x%3===0) box(x,y-hash(x,5)*7,1,8,'#61ada9');
    }
    for(let i=0;i<16;i++) fir(width-80+i*6,300,62+i*9+floor(hash(i,8)*46),'#101733');
    for(let i=0;i<360;i++) {
      const x=hash(i,3)*width,y=297+hash(i,22)*70;
      box(x,y,2,13,'#24455b');box(x-2,y+4,6,2,'#25606c');
      if(i%3) continue;box(x-2,y,6,2,'#6ed6dc');box(x,y-2,2,5,'#acf5e6');box(x,y,2,1,'#fff3ac');
    }
    return sheet;
  }
  const colors={forest:'#fff4aa',night:'#95abff',crystal:'#85faff',valley:'#f9b5fb',void:'#de71ff',canyon:'#ffb570',tech:'#54e4ff',temple:'#acffdb'};
  B.Light = {
    title(c,t) {
      if(B.options.calm)t=1;
      const width=c.canvas.width;
      if(!vista || vista.width!==width/2) vista=landscape(width/2);
      c.drawImage(vista,0,0,width,720);
      c.translate((width-1280)/2,0);
      const S=B.Art.SPR;
      for(let i=0;i<7;i++) {
        const a=-2.86+i*.43, x=924+263*cos(a),y=275+208*sin(a)+5*sin(t*1.5+i);
        B.Art.drawGlow(c,'green',x,y,39,.5);
        c.drawImage(S.emerald[floor(t*4+i)%5],floor(x)-20,floor(y)-20,40,40);
      }
      B.keyArt(c,t);
      for(let i=0;i<65;i++) {
        const x=floor(580+hash(i,4)*700+sin(t+i)*12),y=floor(330+hash(i,6)*380+cos(t*.8+i)*21);
        c.globalAlpha=.48+.42*sin(t*2+i);c.fillStyle='#ffef9f';c.fillRect(x,y,4,4);c.fillRect(x+1,y-3,2,10);
      } c.globalAlpha=1;
    },
    // Baked into terrain chunks: no per-frame tile decoration cost.
    surface(c,theme,x,y,mask,tx,ty) {
      const accent=colors[theme], seed=hash(tx,ty);
      const px=(dx,dy,w,h,col)=>{c.fillStyle=col;c.fillRect(x+dx,y+dy,w,h);};
      if (mask&1) {
        px(0,0,32,32,mask===15?'#100d3044':'#0b143122');
        if (seed>.88) {px(8,12,8,2,accent+'55');px(16,10,4,2,accent+'70');}
        return;
      }
      px(0,0,32,2,accent+'bc');px(0,8,32,4,'#0b102838');
      if (theme==='forest'||theme==='valley') {
        for(let i=0;i<4;i++) {
          const u=hash(tx*4+i,ty+32), len=4+2*floor(u*8), dx=i*8+2;
          px(dx,6,2,len,'#143745');px(dx,6,2,len-2,'#388969');px(dx+2,8,4,2,'#81c47e');
          if(u>.6)px(dx-2,14,4,2,'#73b96b');
        }
        if(seed>.72){px(14,2,6,6,accent);px(12,4,10,2,'#fff5cf');px(16,4,2,2,'#ff995a');}
      } else if(theme==='tech'||theme==='temple') {
        px(0,12,32,4,'#152143');px(0,12,32,2,accent+'90');px(12,10,8,6,'#183459');px(14,10,4,4,accent);
      } else {
        px(4,2,6+floor(seed*7)*2,2,'#ffffff88');
        if(seed>.66){px(20,4,2,8,accent);px(18,6,6,2,'#fffbd6');}
      }
    },
    // Decorations sit behind actors. Never draw them over interactables or hazards.
    verge(c,theme,tx,ty,time) {
      const n=hash(tx,ty),x=tx*32,y=ty*32;
      const drift=B.options.calm?0:Math.round(2*sin(time*1.7+tx));
      const rect=(u,v,w,h,col)=>{c.fillStyle=col;c.fillRect(x+u,y-v,w,h);};
      if(theme==='forest'||theme==='valley'||theme==='night'){
        const grass=theme==='forest'?['#175343','#3a9a58','#b4ea75']:['#152948','#316282','#6ed7ce'];
        for(let i=0;i<6;i++){
          const h=2+Math.floor(hash(tx*6+i,ty)*6),u=2+i*5;
          rect(u,h,2,h,grass[0]);rect(u+drift,h+3,2,4,grass[1]);rect(u+drift*2,h+4,2,2,grass[2]);
        }
        if(n>.72){
          const petals=theme==='valley'?'#a1fcff':n>.89?'#ffc1cd':'#fff6ab';
          const h=12+Math.floor(n*8),u=14+drift;
          rect(u,h,2,h,grass[0]);rect(u-5,10,5,3,grass[1]);rect(u+2,13,5,3,grass[2]);
          rect(u-5,h+2,12,4,petals);rect(u-1,h+6,4,11,petals);rect(u-1,h+2,4,4,'#ff914c');
        }
      } else if(theme==='crystal'&&n>.54){
        for(let j=0;j<3;j++){
          const h=5+Math.floor(hash(tx,j)*14),u=4+j*8;
          rect(u,h,6,h,'#765ac4');rect(u,h,2,h,'#91e6ff');rect(u+2,h+3,2,4,'#f5deff');
        }
      } else if(theme==='tech'&&n>.75){
        rect(3,5,26,5,'#111a39');rect(5,5,16,2,'#72ffef');rect(24,5,3,2,'#ff6496');
      }
    },
    air(c,G,camX) {
      const span=c.canvas.width+120, rays=c.canvas.width+700;
      const color=colors[G.world.theme]||'#ffebbe',t=B.options.calm?0:G.time;
      c.save();c.globalCompositeOperation='screen';
      const veil=c.createLinearGradient(0,0,0,660);veil.addColorStop(0,color+'27');veil.addColorStop(1,color+'00');
      c.fillStyle=veil;
      for(let i=0;i<Math.ceil(rays/219);i++) {
        const x=((i*219+hash(i,4)*100-camX*.19)%rays+rays)%rays-220;
        const drift=G.world.theme==='tech'?0:235+24*sin(t*.32+i);
        c.beginPath();c.moveTo(x,0);c.lineTo(x+28+i%3*26,0);c.lineTo(x+150-drift,680);c.lineTo(x-drift,680);c.fill();
      }
      c.fillStyle=color;
      for(let i=0;i<58;i++) {
        const x=(hash(i,17)*span+span*10-camX*.54+sin(t+i)*16)%span;
        const y=(hash(i,12)*760+76000-(t*10+G.camera.y*.3)%760)%760;
        c.globalAlpha=.48+.36*sin(t*1.7+i); c.fillRect(floor(x),floor(y),2+i%3,2+i%3);
      } c.restore();
    },
    combat(c,G) {
      const p=G.player;c.save();
      if(p.onGround && p.alive){c.fillStyle='#0d12396e'; c.beginPath();c.ellipse(p.cx,p.y+p.h,20,4,0,0,7);c.fill();}
      if(G.vision || p.state==='cast') B.Art.drawGlow(c,'green',p.cx,p.cy,65,.36);
      for(const e of G.ents) if(e.impact>G.levelTime) {
        const r=(e.impact-G.levelTime)/.12;c.globalAlpha=r;c.fillStyle='#fff4bc';
        for(let i=0;i<8;i++){const a=i*Math.PI/4,d=9+32*(1-r);c.fillRect(floor(e.cx+d*cos(a)),floor(e.cy+d*sin(a)),6,6);}
      } c.restore();
    }
  };
})(window.BWC);
