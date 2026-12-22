// Hand-composed, seeded landscapes. Only the current biome is cached.
(function(B){
  'use strict';
  const {sin,cos,round:r,PI}=Math;
  const palettes={
    forest:['#165985','#61c3bc','#ffecad','#75b5a0','#357e81','#174958','#102e42','#c6ff95'],
    canyon:['#573f83','#ed8079','#ffdc91','#b86268','#874262','#532e52','#36203e','#ffc179'],
    temple:['#195a75','#7bcabc','#fff4bf','#89b4a3','#508585','#295164','#182e48','#ffe2a1'],
    crystal:['#1b114d','#6940b2','#e393e5','#764db5','#46348b','#2c2266','#150f39','#92faff'],
    night:['#090f37','#2a4080','#a786b1','#455485','#293660','#17244d','#0d1233','#ffd282'],
    valley:['#132153','#43669a','#f69fb9','#4f6e9a','#284870','#152e51','#0e1939','#78fbd4'],
    tech:['#0a1242','#324284','#ff75af','#533c80','#312966','#191949','#0b1130','#51edff'],
    void:['#08051d','#27123f','#682047','#36103d','#341435','#240d2e','#0d071c','#ff6887']
  };
  function paint(theme,w,h,depth) {
    const cv=document.createElement('canvas');cv.width=w;cv.height=h;
    const c=cv.getContext('2d'),p=palettes[theme],ink=p[depth+3],edge=p[depth+2],light=p[7];
    let seed=1831+depth*977+theme.charCodeAt(0)*319;
    const rand=(m=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed*m/4294967296};
    function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(r(x),r(y),r(a),r(b));}
    function line(x,y,X,Y,col,width=1){
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
      c.fillStyle=col;for(let i=0;i<=n;i++)c.fillRect(r(x+(X-x)*i/n),r(y+(Y-y)*i/n),width,width);
    }
    function oval(x,y,a,b,col){
      c.fillStyle=col;
      for(let j=-r(b);j<=r(b);j++){const u=r(a*Math.sqrt(Math.max(0,1-j*j/(b*b))));c.fillRect(r(x)-u,r(y)+j,2*u+1,1);}
    }
    function glow(x,y,d,color){const g=c.createRadialGradient(x,y,0,x,y,d);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');box(x-d,y-d,d*2,d*2,g);}
    function grad(y,Y,...colors){const g=c.createLinearGradient(0,y,0,Y);colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g;}
    function spark(x,y,d,col){box(x-d,y,d*2+1,1,col);box(x,y-d,1,d*2+1,col);box(x,y,1,1,'#fffbd6');}
    function ridge(base,amp,col,scale) {
      let noise=0;
      for(let x=0;x<w;x++) {
        noise=noise*.92+rand(3)-1.5;
        const y=base+amp*(sin(x*scale+depth)+.32*sin(x*.051+depth*4)+.12*cos(x*.13))+noise;
        box(x,y,1,h-y,col);
      }
    }
    function foliage(x,y,a,b,dark,mid,hi) {
      oval(x,y,a*.88,b*.86,dark);
      for(let j=0;j<26;j++) {
        const t=rand(2*PI),dx=cos(t)*a*.77,dy=sin(t)*b*.72;
        const u=x+dx,v=y+dy,sz=3+rand(a*.2);
        oval(u,v,sz,sz*.77,dy>0?dark:mid);
        for(let k=0;k<9;k++)box(u+rand(sz*2)-sz,v-rand(sz*.9),1+rand(4),1+rand(2),dy>0?mid:hi);
      }
    }
    function vine(x,y,len,col){
      for(let j=0;j<len;j++){
        const X=x+2*sin(j*.12+x);box(X,y+j,1,1,col);
        if(j%6===0){const s=j%12?1:-1;line(X,y+j,X+s*3,y+j+3,col,2);}
      }
    }
    function tree(x,y,s){
      const bark=depth===3?'#102f40':ink,trim=depth===3?'#286059':edge;
      for(let j=0;j<y+12;j++){
        const X=x+s*(sin(j*.018)*7+cos(j*.04)*2),u=s*(8+Math.max(0,32-j)*.85+Math.max(0,j-206)*.11);
        box(X-u,y-j,u*2+1,1,bark);box(X+u*.73,y-j,u*.28,1,trim);
        box(X-u*.65+sin(j*.043)*3,y-j,2,1,'#08173642');
        if(j%13===0)box(X+u*.74,y-j,2,4,'#93d48955');
      }
      for(const sign of [-1,1]){
        const yy=y-139-rand(68),end=x+sign*(32+rand(47))*s;
        line(x,yy,end,yy-45,bark,r(8*s));line(end,yy-45,end+sign*28,yy-50,bark,4);
        for(let i=0;i<5;i++)vine(end+rand(44)-22,yy-43,13+rand(46),trim);
        foliage(end,yy-56,46*s,22*s,bark,trim,depth===3?'#57965d':'#79b68c');
      }
      for(let i=0;i<7;i++)line(x,y-19,x+rand(82)-41,y+3,bark,4);
    }
    function spire(x,y,size){
      const a=r(size*.14);box(x-a,y-size,2*a,size,ink);box(x-a,y-size,a*.5,size,edge);
      for(let j=0;j<size*.59;j++)box(x-j*.39,y-size*1.59+j,j*.78+1,1,ink);
      line(x,y-size*1.62,x,y-size*1.85,ink);box(x,y-size*1.85,8,3,light);
      for(let j=0;j<3;j++)box(x-2,y-size+5+j*12,3,6,light);
    }
    function shard(x,y,a,b,tilt){
      for(let j=0;j<b;j++){
        const k=j/b,dx=x+tilt*k,sz=a*Math.min(1,3.6*(1-k));
        box(dx-sz,y-j,sz*2,1,ink);box(dx-sz,y-j,sz*.65,1,edge);
        box(dx+sz*.48,y-j,sz*.52,1,'#130b3938');box(dx-sz,y-j,1,1,light+'c0');
      }
      glow(x+tilt,y-b,a*2,light+'58');spark(x+tilt,y-b,2,light);
    }
    const offset=(w-640-depth*194)/2;
    if(depth===0){
      box(0,0,w,h,grad(0,262,p[0],p[1],p[2]));
      const day=['forest','temple','canyon'].includes(theme),sx=offset+(theme==='void'?320:432),sy=theme==='void'?154:94;
      for(let i=0;i<(day?100:500);i++){
        const x=rand(w),y=rand(260);if(i%27===0)spark(x,y,2,'#fff9cf99');else box(x,y,1,1,'#f5f7ffc0');
      }
      if(theme==='void') {
        glow(sx,sy,178,'#f53485dc');
        for(let i=0;i<3100;i++){
          const t=rand(PI*2),d=64+rand(174),x=sx+cos(t)*d*1.6,y=sy+sin(t)*d*.44+cos(t)*d*.22;
          box(x,y,rand(7)+1,1,i%3?'#ff658e44':'#ae8cf688');
        }
        oval(sx,sy,73,73,'#ff6188');oval(sx,sy,70,70,'#ffe0bd');oval(sx,sy,68,68,'#0c061f');
        for(let i=0;i<260;i++){const t=i*.0242;box(sx+cos(t)*102,sy+sin(t)*102,2,2,i%5?'#ff8bb36b':'#fff1de');}
        return cv;
      }
      glow(sx,sy,165,day?'#fff6bad9':'#a2d7ff99');
      oval(sx,sy,day?35:44,day?35:44,'#fff8d9');
      if(!day)for(let i=0;i<15;i++){const t=rand(6.28),d=rand(34);oval(sx+d*cos(t),sy+d*sin(t),rand(6)+1,rand(4)+1,'#cccade72');}
      for(let i=0;i<25;i++){
        const x=rand(w+130)-65,y=42+rand(150);
        for(let j=0;j<13;j++)oval(x+rand(83),y-rand(11),rand(31)+6,rand(5)+1,day?'#fff9d93b':'#eaa5db22');
        box(x-13,y+2,rand(110),1,'#fff1cf70');
      }
      ridge(192,23,p[3],.016);ridge(228,16,p[4],.022);
      box(0,236,w,126,grad(236,360,p[2],p[3],p[5]));
      for(let i=0;i<1100;i++)box(rand(w),236+rand(100),2+rand(28),1,i%3?'#fffce13b':'#192c6355');
      for(let i=0;i<104;i++)box(sx-49+rand(78),236+rand(66),5+rand(24),1,'#fff7bb99');
      return cv;
    }
    if(theme==='void'){
      for(let i=0;i<16;i++) {const x=rand(w),y=rand(h);if(Math.abs(x-320-offset)<166)continue;shard(x,y,4+rand(9),18+rand(42),rand(30)-15);}
      return cv;
    }
    if(depth===1){
      for(let i=0;i<170;i++){
        const x=rand(w),y=232+sin(x*.018)*7,size=20+rand(43);
        for(let j=1;j<size;j++){const a=j*(.105+.09*((j%9)/9))+rand(2);box(x-a,y-size+j,a*2,1,p[4]+'ab');}
      }
      if(['forest','temple','night'].includes(theme))for(let x=195;x<w;x+=408){
        for(let k=-3;k<=3;k++)spire(x+k*14,211,35+rand(18)+(3-Math.abs(k))*13);
      }
      box(0,145,w,110,grad(145,255,p[2]+'00',p[2]+'6b',p[2]+'00'));
    } else if(theme==='forest'){
      if(depth===2){for(let i=0;i<15;i++)tree(i*85+rand(42),280+rand(40),.55);}
      if(depth===3){
        for(let x=24;x<w+50;x+=280+rand(130))tree(x,312,1.27);
        for(let x=0;x<w+45;x+=45){foliage(x,rand(24),49,25,p[6],'#1d5b52','#4a934f');vine(x+10,21,16+rand(70),'#24534d');}
        for(let x=0;x<w;x+=22)foliage(x,304+sin(x*.033)*13,26,17,'#102d40','#215253','#428666');
      }
    } else if(theme==='canyon'){
      for(let x=-10;x<w;x+=depth*57+rand(55)){
        const y=40+rand(170)+depth*24,a=18+rand(48);
        for(let j=0;j<h-y;j++){
          const d=r(j/13),l=x+4*sin(d)+rand(2)-.12*j;
          box(l,y+j,a+j*.19,1,ink);box(l,y+j,5+sin(d)*4+j*.05,1,edge);
          if(j%13<2)box(l,y+j,a*.83,1,'#261b414a');
        }
        box(x-5,y,a+12,4,edge);box(x-3,y,a,1,light);
      }
    } else if(theme==='temple'){
      for(let x=20;x<w;x+=depth===3?244:132){
        const y=depth===3?rand(55):80+rand(60),a=5+depth*3;
        box(x-a,y,a*2,h,ink);box(x-a,y,4,h,edge);
        for(let i=0;i<4;i++)box(x-a+i*6,y,2,h,'#0f1e3c33');
        for(let i=0;i<4;i++)box(x-a-8+i*2,y+i*5,a*2+16-i*4,4,i%2?ink:edge);
        for(let i=0;i<8;i++)vine(x-a+rand(a*2),y,14+rand(68),'#2e6c5a');
        for(let i=0;i<7;i++)box(x-a,y+29+i*36,a*2,1,'#ffe29473');
        spark(x,y+98,5,light);glow(x,y+98,19,'#ffc36080');
      }
    } else if(theme==='crystal') {
      for(let x=-8;x<w;x+=rand(59)+34) {
        const y=depth===3?h-18:315;
        for(let k=0;k<4;k++)shard(x,y,6+rand(18),18+rand(265/depth),rand(75)-37);
      }
      if(depth===3)for(let i=0;i<36;i++) {c.save();c.scale(1,-1);shard(rand(w),0,rand(16)+3,rand(77)+12,rand(30)-15);c.restore();}
    } else if(theme==='night') {
      for(let x=0;x<w;x+=50+rand(50)){
        const y=125+depth*39+rand(25),a=23+rand(17);
        box(x-a,y,a*2,h,ink);box(x+a*.42,y,a*.58,h,'#070b2433');box(x+a*.42,y-32,7,26,ink);
        for(let j=0;j<29;j++){const d=(j/28)*(a+8);box(x-d,y-28+j,d*2+1,1,p[6]);box(x-d,y-28+j,3,1,edge);}
        for(let i=-1;i<=1;i++) {const X=x+i*15;box(X-4,y+11,9,14,'#0e1034');box(X-3,y+12,7,11,rand()>.35?light:edge);box(X,y+12,1,12,ink);box(X-3,y+16,7,1,ink);glow(X,y+16,16,'#ff9d4340');}
      }
    } else if(theme==='valley') {
      for(let x=0;x<w;x+=56+rand(90)){
        const y=70+rand(146)+(depth-2)*90,a=19+rand(34);
        for(let j=0;j<h-y;j++){
          const X=x+sin(j*.025)*9;box(X-a*.17,y+j,a*.34,1,ink);box(X-a*.15,y+j,3,1,edge);
        }
        glow(x,y,a*1.7,'#6dfde565');oval(x,y,a,a*.35,ink);
        for(let j=0;j<a*.8;j++){const u=a*Math.sqrt(1-(j/(a*.8))**2);box(x-u,y-j,2*u,1,j<a*.2?edge:'#5074ad');}
        for(let j=-7;j<=7;j++){line(x,y+2,x+j*a/7,y-2,'#60ffed8e');if(j%2)vine(x+j*a/8,y+5,rand(36),edge);}
        for(let j=0;j<12;j++)oval(x+rand(a*1.32)-a*.66,y-rand(a*.45)-3,rand(3)+1,1,light);
        oval(x,y,a,2,'#77ffeeb0');
      }
    } else if(theme==='tech') {
      for(let x=0;x<w;x+=36+rand(36)){
        const y=12+rand(134)+(depth-2)*150,a=28+rand(47);
        box(x,y,a,h,ink);box(x+4,y-8,a*.45,9,ink);box(x+8,y-36,1,32,ink);spark(x+8,y-36,2,'#ff62ad');
        box(x,y,2,h,light+'75');box(x+a-5,y,5,h,'#ff428a72');
        for(let i=0;i<a-10;i+=7)for(let j=y+6;j<h;j+=10)if(rand()>.3)box(x+5+i,j,4,5,rand()>.75?'#ffc69b97':'#42eafa4f');
        if(rand()>.45){box(x+9,y+13,13,50,'#ca336f');for(let j=0;j<5;j++)spark(x+15,y+18+j*10,3,'#ffccea');}
      }
      if(depth===3)for(let i=0;i<3;i++)for(let x=0;x<w;x++)box(x,16+i*7+38*Math.abs(sin(x*.012)),1,2,ink);
    }
    if(depth>1)box(0,0,w,h,grad(0,h,p[0]+'24',p[2]+'17',p[6]+'55'));
    return cv;
  }
  let active,planes;
  B.Art.drawBackground=function(ctx,theme,x,y,viewW,viewH){
    const width=ctx.canvas.width, half=width/2;
    if(theme!==active || planes[0].width!==half){
      planes=[0,1,2,3].map(d=>paint(theme,half+d*194,360+d*29,d));
      active=theme;
    }
    const world=B.Game.world;
    const u=B.U.clamp(x/Math.max(1,world.pw-viewW),0,1);
    const v=B.U.clamp(y/Math.max(1,world.ph-viewH),0,1);
    for(const layer of planes){
      const dx=Math.min(Math.max(0,x)*.42,(layer.width-half)*u),dy=Math.min(y*.25,(layer.height-360)*v);
      ctx.drawImage(layer,r(dx),r(dy),half,360,0,0,width,720);
    }
  };
})(window.BWC);
