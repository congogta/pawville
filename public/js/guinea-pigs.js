// Guinea pigs, positioned on the ground between their tiny pink feet.
(() => {
  'use strict';
  const ink='#4b2b29', pearl='#fffefa', milk='#fffbed', warm='#efd6bc';
  const coats=[
    ['#f89b40','#da662c','#ffcc75','#d97433'],
    ['#594046','#382c36','#916355','#4c3438'],
    ['#ffe1a6','#edb971','#fff8de','#e9a55f'],
    ['#9699b9','#6a6d8d','#cbd1e6','#757797']
  ];
  const cache=new Map();
  function path(s) {
    if(!cache.has(s))cache.set(s,new Path2D(s));
    return cache.get(s);
  }
  const bodies=[
    'M-36 -22 C-36 -39 -23 -48 -6 -47 Q19 -47 22 -29 Q27 -4 1 -4 L-17 -4 Q-37 -4 -36 -22Z',
    'M-36 -23 Q-40 -24 -34 -32 Q-39 -33 -31 -37 Q-31 -44 -19 -45 L-21 -48 Q-14 -50 -6 -47 Q19 -47 22 -29 Q27 -4 1 -4 L-17 -4 Q-25 -3 -28 -7 L-28 -5 Q-37 -8 -35 -16 Q-41 -14 -36 -23Z',
    'M-36 -25 Q-39 -33 -32 -36 Q-32 -43 -24 -43 Q-19 -51 -10 -47 Q18 -51 22 -29 Q27 -4 1 -4 L-17 -4 Q-22 -2 -27 -6 Q-36 -5 -35 -14 Q-40 -19 -36 -25Z',
    'M-38 -11 C-34 -17 -41 -44 -14 -47 Q17 -52 24 -30 Q32 -2 20 -4 Q13 -2 7 -5 Q1 -2 -8 -4 Q-16 -2 -21 -5 Q-34 -2 -33 -10 Q-38 -7 -38 -11Z'
  ];
  const faces=[
    'M-26 -1 Q-24 -23 1 -24 Q23 -24 25 -3 C32 13 19 23 2 23 C-19 23 -32 16 -26 -1Z',
    'M-25 -3 Q-25 -17 -10 -21 Q-15 -28 -4 -24 Q-3 -31 4 -24 Q12 -29 12 -21 Q23 -18 25 -3 Q32 3 26 6 Q32 12 22 14 Q24 19 15 19 Q10 24 0 22 Q-11 25 -17 19 Q-25 21 -23 15 Q-35 13 -27 7 Q-33 5 -25 -3Z',
    'M-25 -4 Q-28 -11 -20 -15 Q-19 -22 -11 -21 Q-6 -28 1 -24 Q10 -28 15 -21 Q23 -21 23 -13 Q29 -11 25 -4 Q31 -1 27 5 Q31 12 24 14 Q25 20 16 20 Q9 26 4 23 Q-5 27 -11 22 Q-22 24 -22 18 Q-32 16 -28 8 Q-34 1 -25 -4Z',
    'M-30 14 C-24 9 -31 -25 2 -24 Q23 -25 25 -4 Q25 9 29 15 Q29 18 24 18 Q23 24 13 22 Q4 25 -10 23 Q-17 25 -21 21 Q-32 22 -30 14Z'
  ];
  window.drawGuinea=function(c,b=0,t=0,speed=0,facing=1,mood='normal') {
    b=b&3;
    const [fur,shade,glow,ear]=coats[b], tri=b===1, teddy=b===2, long=b===3;
    const nap=mood==='sleep', joy=mood==='happy';
    const phase=t*19, run=nap?0:speed, idle=Math.sin(t*(nap?2.6:4.4)+b);
    const scurry=Math.abs(Math.sin(phase))*run, pop=joy?Math.max(0,Math.sin(t*8)):0;
    const jump=scurry*2+pop*7;
    function p(s,f,edge,w=2.6) {
      const a=path(s);
      if(f){c.fillStyle=f;c.fill(a);}
      if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(a);}
    }
    const line=(s,k=ink,w=1.6)=>p(s,null,k,w);
    const clip=s=>{c.save();c.clip(path(s));};
    function e(x,y,a,d,f,edge,w=2.4,rot=0) {
      c.beginPath(); c.ellipse(x,y,a,d,rot,0,Math.PI*2);
      c.fillStyle=f; c.fill();
      if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}
    }
    c.save();
    c.lineCap=c.lineJoin='round';
    c.scale(facing<0?-1:1,1);
    c.translate(0,-jump);
    if(nap)c.scale(1,.87);
    function toes(x,ph,far){
      c.save();
      c.translate(x+Math.sin(phase+ph)*run*3,-4-(far?3:0)-Math.max(0,Math.cos(phase+ph))*4*run+scurry*1.5);
      e(0,-1,6.4,5.15,far?'#d88376':'#ffb599',ink,2.3);
      line('M.5 2.8 L.8 1.15 M2.86 2.05 L3.04 .74','#bf695d',1.1);
      c.restore();
    }
    if(!nap){toes(-14,Math.PI,true);toes(21,0,true);toes(-24,0,false);toes(5,Math.PI,false);}
    else c.translate(0,3);
    c.save();
    c.scale(1,1+idle*.018);
    const body=bodies[b];
    p(body,fur);
    clip(body);
    p('M-40 -25 Q-26 -9 -17 -18 L11 -13 L16 1 L-42 1Z',shade);
    p('M-22 -51 Q-14 -39 -19 -27 Q-23 -12 -15 -2 L27 0 L26 -53Z',milk);
    p('M-31 -16 Q-19 -13 -9 -23 L23 -19 L23 3 L-26 4Z',warm);
    if(tri){
      p('M-35 -38 Q-25 -44 -22 -31 L-20 -35 Q-16 -21 -25 -23 L-21 -18 Q-28 -14 -35 -20 Q-31 -26 -39 -25Z','#f4913b');
      p('M-33 -37 L-25 -30 L-29 -31 L-24 -26 L-34 -31Z','#ffc36a');
    }
    if(long){
      p('M-25 -37 Q-27 -16 -31 -6 Q-22 -13 -25 -37 M-16 -34 Q-10 -12 -18 -4 Q-14 -15 -16 -34',shade);
      line('M-29 -31 Q-32 -24 -31 -19',glow,2.5);
    }else{
      line('M-30 -31 Q-29 -36 -24 -38',glow,3.4);
      e(-20,-40,1.65,1.6,glow);
    }
    c.restore();line(body,ink,2.7);c.restore();
    c.translate(10,(nap?-27:-31)+idle*.58-pop*1.2);
    c.rotate(nap?.09:idle*.029+Math.cos(phase)*run*.048-pop*.105);
    function flap(far) {
      c.save();
      c.translate(far?18:-19,far?-17:-15);
      c.scale(far?-.88:1,far?.91:1);
      c.rotate(-.1+Math.sin(t*5+b)*.06+scurry*.21+pop*.29);
      const outline='M5 -1 C3 -10 -8 -13 -10 -6 Q-13 1 -7 6 Q-3 10 1 7';
      p(outline,ear,ink,2.5);
      p('M1 0 Q-1 -7 -6 -6 Q-10 -6 -8 0 Q-7 3 -4 4 Q-6 -1 1 0','#ff9b92');
      line('M-4 3 Q-5 0 -1 0','#a5574a',1.4);
      c.restore();
    }
    flap(true);
    const face=faces[b];
    p(face,fur);
    clip(face);
    if(tri){
      p('M0 -31 Q8 -10 6 -1 Q17 8 32 3 L28 -31Z','#f39840');
      p('M-21 -19 Q-6 -18 -11 -11 Q-20 -11 -21 -19','#bd7040');
    }
    if(teddy){
      p('M-32 0 Q-11 -5 3 2 Q16 -7 31 -2 L34 26 L-34 26Z','#fff0c3');
      line('M-14 -13 Q-9 -9 -5 -14 Q-2 -10 2 -13',shade,1.9);
    }else{
      p('M-32 1 Q-16 10 -6 5 Q1 3 1 -7 C0 -16 2 -24 6 -26 Q10 -24 9 -12 Q9 -1 13 3 Q20 10 31 4 L35 27 L-32 28Z',milk);
    }
    p('M-34 4 Q-19 18 -1 17 Q16 20 31 8 L32 30 L-34 30Z',teddy?'#f2c985':long?'#dcdceb':warm);
    if(long) {
      p('M-32 -7 L-17 -14 Q-20 -4 -12 18 L-18 14 Q-17 20 -11 25 L-34 22Z',fur);
      p('M-26 -1 Q-28 14 -31 15 L-22 15 L-26 20 L-16 21 Q-24 12 -26 -1',shade);
      line('M-21 1 Q-21 8 -18 11',glow,2.5);
    }
    c.restore();line(face,ink,2.7);
    flap(false);
    if(long) {
      p('M-16 -18 Q-7 -29 8 -24 Q15 -23 17 -18 Q11 -19 6 -14 Q-2 -8 -12 -10 L-8 -14 Q-16 -12 -19 -9 Q-21 -14 -16 -18',milk,ink,2.1);
      line('M-11 -17 Q-6 -20 1 -20',warm,2);
    }else {
      line(tri?'M-9 -18 L-6 -16 M-4 -20 L-2 -17':'M-10 -18 Q-6 -20 -3 -19',glow,2.8);
    }
    e(-14,8,4.8,2.6,'#ff9992'); e(21,7.5,3.4,2.3,'#ff9992');
    const closed=nap || ((t+b*.83)%4.35>4.19) || (joy&&Math.sin(t*8)>-.22);
    function eye(x,y,s,mask){
      c.save();c.translate(x,y);c.scale(s,s);
      const iris='#321e26';
      if(closed)line(nap?'M-4 0 Q0 4 4 0':'M-4 1 Q0 -5 4 1',mask?milk:iris,2.65);
      else{
        if(mask)e(0,0,6,6.8,milk);
        e(0,0,5.2,6,iris);
        e(.2,2.5,3.85,2.75,'#a75838');
        e(0,1,3.8,3.45,iris);
        e(-1.65,-2.2,1.96,1.98,pearl);
        e(1.45,1.3,1.03,1.03,pearl);
      }
      c.restore();
    }
    eye(-8,-.3,1,tri);eye(16.7,-1,.93,false);
    line('M-17 8 L-31 6 M-17 11 L-30 13 M23 8 L31 6 M23 10 L32 11','#694137',1.38);
    c.translate(5.4,4+Math.sin(t*11)*.3);
    if(joy){
      p('M-4 3 Q0 1 4 3 Q4 10 0 10 Q-4 10 -4 3Z','#6a3735',ink,1.7);
      e(0,7.4,2.55,1.8,'#ff8898');
    }
    line('M-6 2 Q-3 6 0 2 Q3 5 6 2 M0 0 L0 2',ink,1.95);
    p('M-3.1 -1.8 C-3 -3.5 3.2 -3.3 3.1 -1.8 Q3 -.3 0 .7 Q-3 -.6 -3.1 -1.8Z','#e87b75',ink,1.6);
    e(-1,-1.7,.95,.49,'#ffd3bc');
    c.restore();
  };
})();
