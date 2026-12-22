// Title illustration. Poses are drawn independently of the small play sprites.
(function(B){
  'use strict';
  const {sin,cos,PI}=Math;
  const ink='#151835',white='#fffaf1',lavender='#b6c6ea';
  function cat(c,x,y,scale,kitten,blink,t){
    c.save(); c.translate(x,y);c.scale(scale,scale);
    const coat=kitten?'#dee9ff':white,shade=kitten?'#929ed7':lavender;
    const scarf=kitten?'#9861df':'#009e90',bright=kitten?'#edbcff':'#7fffdc';
    function path(d,col,border=ink,line=4){const a=new Path2D(d);c.lineJoin='round';c.lineCap='round';c.fillStyle=col;c.fill(a);if(border){c.lineWidth=line;c.strokeStyle=border;c.stroke(a);}}
    function stroke(d,col,width){c.lineWidth=width;c.strokeStyle=col;c.stroke(new Path2D(d));}
    function ellipse(x,y,u,v,col){c.beginPath();c.ellipse(x,y,u,v,0,0,2*PI);c.fillStyle=col;c.fill();}
    ellipse(0,3,122,11,'#060a2299');
    // Curling tail and hindquarters
    c.save();c.translate(48,-28);c.rotate(.045*sin(t*1.75));
    path('M0 0 Q62 15 82 -23 C101 -55 69 -77 94 -99 Q114 -117 124 -91 L116 -93 C143 -42 109 32 29 27 L0 19Z',shade);
    path('M21 12 Q94 9 94 -45 Q80 -98 110 -101 Q118 -98 116 -92 C125 -18 95 17 21 12',coat,null);
    c.restore();
    path('M-53 -154 Q-59 -110 -69 -83 L-55 -89 L-63 -67 L-52 -72 L-46 -15 Q8 5 56 -5 Q98 -12 68 -77 Q45 -109 42 -161 Z',shade);
    path('M-52 -141 L-59 -96 L-48 -103 L-54 -81 L-43 -85 Q-38 -54 -20 -45 L-16 -59 L-4 -49 L6 -71 L17 -63 L16 -83 L33 -72 L20 -141 Z',coat,null);
    path('M64 -13 Q85 -44 52 -68 Q25 -82 11 -45 Q2 -20 28 -14 Q9 -11 10 -2 L57 -2 Q64 -2 64 -13',coat,ink,3);
    path('M-49 -78 L-45 -17 Q-63 -13 -56 -2 L-27 -2 Q-21 -6 -22 -19 L-19 -59 M-11 -68 L-9 -17 Q-25 -10 -19 -1 L9 -1 Q16 -5 17 -22 L20 -73',coat,ink,3);
    for(const X of [-47,-38,-11,-2,26,35])stroke('M'+X+' -2 q-2 -4 1 -7','#7384b3',2);
    // Windblown ribbon
    const wave=sin(t*2)*10;
    path('M27 -139 Q84 -173 122 '+(-155+wave)+' T204 -184 L184 -151 L209 -147 Q170 -110 121 -125 Q58 -144 36 -105Z',scarf);
    stroke('M65 -142 Q88 -155 124 '+(-145+wave)+' T188 -166',bright,4);
    path('M-63 -147 Q-4 -123 54 -151 L52 -119 Q-6 -95 -60 -120 Z',scarf);
    stroke('M-53 -125 Q-11 -109 43 -123',bright,3);
    path('M-24 -127 L-8 -110 L-21 -85 L-40 -109 Z','#ffcf68',ink,3);
    path('M-24 -120 L-14 -109 L-22 -94 L-33 -109 Z',bright,'#386581',2);
    // Face, cheek fur and ears
    c.translate(-7,-194+sin(t*2)*1.5);
    path('M-76 -15 Q-86 -65 -75 -102 Q-49 -94 -27 -66 Q-11 -73 8 -68 L28 -81 L25 -67 L37 -63 Q62 -95 87 -98 Q94 -53 76 -9 L91 9 L81 12 L99 28 L74 31 L83 41 Q45 65 -4 60 Q-57 60 -82 35 L-72 30 L-93 24 L-78 11 L-86 5Z',shade);
    path('M-75 -5 Q-81 -56 -72 -94 Q-45 -77 -30 -58 L19 -62 L40 -56 L82 -90 Q84 -59 69 -29 Q58 -15 71 7 L79 18 L69 19 L76 27 Q53 49 -1 51 Q-51 49 -78 26 L-68 20 L-80 16Z',coat,null);
    path('M-69 -34 L-69 -81 Q-49 -68 -43 -52Z M49 -51 Q60 -66 77 -82 L68 -27Z','#ffadbc','#a36f94',3);
    path('M-19 -57 L-6 -72 L-6 -60 L20 -75 L8 -52 L26 -57 L9 -40Z',white,null);
    if(kitten)path('M-36 -51 L-24 -35 L-25 -55 M-14 -56 L-4 -30 L5 -57 M13 -53 L18 -37 L29 -53',shade,null);
    for(const X of [-45,23]){
      ellipse(X,22,14,5,'#f7a5ad99');
      if(blink){stroke('M'+(X-14)+' 5 q14 8 28 -1',ink,5);continue;}
      ellipse(X,0,17,23,ink);ellipse(X,1,14,20,'#fff');ellipse(X-2,2,13,19,kitten?'#504396':'#086378');
      ellipse(X-2,8,12,12,kitten?'#72bfff':'#20ddad');ellipse(X-4,-1,8,15,ink);
      ellipse(X-8,-8,5,6,'white');ellipse(X+4,9,3,3,'white');
      stroke('M'+(X-17)+' -15 q13 -15 32 -2',ink,4);
    }
    ellipse(-12,25,23,12,'#fffdf5');path('M-18 16 Q-12 13 -6 16 L-12 22Z','#f48798',ink,2);
    stroke('M-12 22 Q-16 31 -24 26 M-12 22 Q-6 31 0 26',ink,2.5);
    for(const d of [-1,1])for(let i=0;i<2;i++)stroke('M'+(d*55-7)+' '+(20+i*7)+' l'+(d*44)+' '+(i?9:-7),'#efffff',2);
    c.restore();
  }
  B.keyArt=function(c,t){
    cat(c,854,605,1.13,false,t%5.2<.14,t);
    cat(c,1036,621,.69,true,(t+1.6)%4.3<.13,t+.6);
  };
})(window.BWC);
