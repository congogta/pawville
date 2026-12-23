// Canine cast, drawn at the ground plane beneath the paw pads.
(() => {
  'use strict';
  const palettes = [
    // top coat, shaded coat, light, socks, shaded socks, ears, shaded ears, collar
    ['#ffa33f','#e67729','#ffce6c','#fff9e8','#f8d6ab','#ffa33f','#e67729','#2cc5ab'],
    ['#ffcf63','#f6a83c','#ffec9a','#fff0bd','#ffce7f','#f5a441','#db7728','#ed5356'],
    ['#505779','#353552','#7f89af','#fffcf5','#d9dce8','#555e86','#363758','#fe6764'],
    ['#fffdef','#ecdcc9','#ffffff','#fffdf8','#ecdcc9','#fff9eb','#ecdcc9','#f06fa5'],
    ['#cf7138','#b65431','#f5994f','#fffbec','#ecd6c2','#8e4630','#6f322a','#55bddf'],
    ['#6d3934','#502e2e','#a25d47','#ffad55','#de7439','#5c322f','#42242a','#60d8bb'],
    ['#fffdf5','#e9dfdb','#ffffff','#fffdf5','#e9dfdb','#423d50','#302939','#ec5561'],
    ['#eebb7d','#d4915a','#ffdda4','#ffe2b2','#dd9c67','#604047','#452b37','#59cedc'],
    ['#d88845','#ac5931','#8c7070','#ffbe69','#eaa04e','#55414a','#3f333d','#56d6be'],
    ['#f57734','#cc4b23','#ffb451','#fff3d7','#ffd7a9','#d34b34','#8b3429','#9f75ea'],
    ['#3a4057','#23243c','#727f9d','#fffef7','#dce1ee','#333246','#282839','#ff5e51'],
    ['#f6b155','#d77b32','#ffe395','#fff0bb','#ffda80','#ef963d','#d46c2e','#44c6ec'],
    ['#f7e3b4','#dfc083','#fffbe6','#fff6dc','#ecd6a6','#ecca8c','#c99b5b','#e8574f'],
    ['#fffaf0','#e6d6c4','#ffffff','#fffaf0','#e6d6c4','#d98f4e','#a9632f','#e04b43'],
    ['#a7aebd','#7f879a','#d5dae4','#f4f6fa','#d3d8e2','#828a9d','#5f667a','#ffc23d']
  ];
  const ink = '#4b2b29', pearl = '#fffefd';
  const paths = new Map();
  function shape(s) {
    let v = paths.get(s);
    if(!v) { v = new Path2D(s); paths.set(s,v); }
    return v;
  }

  window.drawDog = function(c,b=0,t=0,speed=0,facing=1,mood='normal') {
    const [fur,shade,light,sock,warm,ear,earDark,band]=palettes[b] || palettes[0];
    // Labradors, bulldogs and greyhounds share a build with an earlier breed.
    const spots=b===6, build=b<12?b:[1,7,6][b-12];
    const corgi=b===0, gold=build===1, husky=b===2, puff=b===3, beagle=b===4, sausage=b===5, spot=build===6, pug=build===7;
    const shepherd=b===8, shiba=b===9, collie=b===10, doodle=b===11;
    const up=corgi || husky || shepherd || shiba;
    const sleep=mood==='sleep', play=mood==='happy';
    const step=t*13.5, trot=sleep?0:speed, hop=Math.abs(Math.sin(step))*trot, wag=Math.sin(t*(play?15:9)+b);
    const idle=Math.sin(t*(sleep?2.9:3.4)+b), slide=sausage?-3:pug?2:0;
    const lift=sleep?8: -hop*3 + (play?-Math.abs(Math.sin(t*9))*3:0);
    const squash=sausage?0.87:1;
    const p=(s,fill,edge,w=2.65)=>{
      const path=shape(s);
      if(fill){ c.fillStyle=fill; c.fill(path); }
      if(edge){ c.strokeStyle=edge; c.lineWidth=w; c.stroke(path); }
    };
    const e=(x,y,w,h,f,edge,l=2.6,rot=0)=>{
      c.beginPath(); c.ellipse(x,y,w,h,rot,0,Math.PI*2);
      if(f){c.fillStyle=f; c.fill();}
      if(edge){c.lineWidth=l; c.strokeStyle=edge; c.stroke();}
    };
    const clip=(s)=>{ c.save(); c.clip(shape(s)); };
    const line=(s,f=ink,l=1.7)=>p(s,null,f,l);
    c.save(); c.lineCap='round'; c.lineJoin='round'; c.scale(facing===-1?-1:1,1);
    c.scale(1,squash);
    c.translate(0,lift);
    // Tail
    c.save(); c.translate(-24+slide,-22); c.rotate(sleep?-.9:wag*(pug?.17:.36)+trot*.16);
    if(shiba) {
      const spiral='M4 3 C-11 11 -24 1 -19 -14 C-15 -26 2 -25 1 -13 Q0 -7 -7 -10 Q-10 -12 -10 -8 Q-10 -4 2 -7';
      p(spiral,fur);clip(spiral);
      p('M-21 -15 Q-15 3 -8 -3 L-11 -14 Q-6 -14 -2 -19 L4 -11 L4 13 L-23 11Z',sock);
      c.restore();line(spiral,ink,2.7);
    } else if(doodle){
      p('M3 4 Q-7 8 -14 3 Q-23 2 -20 -7 Q-25 -13 -19 -16 Q-17 -24 -11 -19 Q-6 -20 -6 -13 Q-1 -13 0 -7',fur,ink);
      p('M-18 -7 Q-14 -1 -11 -3 Q-6 2 0 -1 L2 3 Q-5 7 -12 2 Q-19 2 -18 -7',shade);
      line('M-18 -12 Q-15 -15 -12 -13',light,2.6);
    } else if(husky||pug) {
      p('M1 4 C-10 9 -19 3 -19 -7 C-19 -20 -2 -21 -3 -11 Q-4 -6 -9 -8 Q-12 -5 -9 -4 Q-6 -2 0 -4',sock,ink);
      p('M-16 -13 C-16 -3 -11 2 0 0 L2 4 C-9 8 -21 2 -16 -13',warm);
      p('M-16 -14 Q-14 -19 -6 -16 Q-12 -14 -13 -6 Z',fur);
    } else if(puff) {
      line('M0 1 Q-10 0 -12 -12',ink,8);
      line('M0 1 Q-10 0 -12 -12',fur,3.5);
      p('M-18 -10 C-24 -11 -23 -20 -18 -21 C-15 -28 -7 -25 -7 -21 C0 -19 -4 -9 -8 -10 Q-13 -3 -18 -10Z',fur,ink,2.4);
      p('M-20 -14 Q-14 -9 -7 -14 Q-10 -10 -11 -11 Q-15 -6 -20 -14',shade);
    } else if (sausage||spot) {
      p('M0 5 Q-16 4 -19 -13 C-20 -16 -17 -18 -15 -15 Q-9 -4 2 -3',fur,ink);
      if(spots) p('M-17 -12 L-13 -14 L-10 -9 L-15 -6Z',ear);
    } else {
      const tail=collie?'M3 3 Q-9 10 -17 0 L-20 1 Q-24 -6 -20 -11 Q-23 -16 -19 -21 Q-14 -16 -12 -17 L-11 -14 L-7 -15 Q-8 -9 1 -10 L4 -7Z':'M4 4 Q-13 10 -18 -5 Q-23 -23 -16 -20 C-12 -16 -9 -9 0 -10 L6 -5Z';
      p(tail,fur);
      clip(tail);
      p('M -20 -10 Q-14 -1 -1 -2 L4 6 L-19 6Z',shade);
      p('M-23 -22 L-12 -23 L-10 -10 Q-16 -12 -18 -5 L-24 -4Z',shepherd?ear:sock);
      c.restore(); line(tail,ink,2.6);
    }
    c.restore();
    function paw(x,phase,near,foot){
      c.save();
      const stepAngle=Math.sin(step+phase), swing=trot*stepAngle;
      c.translate(x+(sleep?(foot?5:-1):swing*2.4),-13-(sleep?8:Math.max(0,Math.cos(step+phase))*trot*4+lift)+(near?0:-3));
      if(!near)c.scale(.91,.96);
      c.transform(1,0,swing*.36,1,0,0);
      const sole=near?'M-6 -4 L-6 6 C-6 13 -4 13 2 13 C8 13 9 8 6 6 L5 4 L5 -4':'M-6 -7 L-6 6 C-6 13 -4 13 2 13 C8 13 9 8 6 6 L5 4 L5 -8';
      p(sole,near?fur:shade);
      clip(sole);
      p('M-7 5 Q0 7 6 4 L12 15 L-9 16Z',near?sock:warm);
      c.restore();
      line(sole,ink,2.5);
      if(near)line('M2 12 L2 10.4','#bc7f61',1.3);
      c.restore();
    }
    if(!sleep){paw(-11+slide,Math.PI,false,false); paw(18,0,false,true);}
    // Body and near paws
    c.save();
    c.translate(slide,0); c.scale(sausage?1.16:pug?.94:1,1+idle*.012);
    const body='M-29 -16 C-35 -32 -22 -40 -10 -38 L7 -38 Q27 -36 24 -20 Q22 -7 6 -8 L-20 -8 Q-27 -9 -29 -16Z';
    p(body,fur);
    clip(body);
    p('M-32 -26 Q-27 -12 -8 -16 L25 -19 L25 -2 L-32 -2Z',shade);
    if(shepherd) p('M-32 -32 Q-22 -20 -16 -25 Q-7 -19 -4 -22 L11 -23 L10 -44 L-34 -44Z',ear);
    if(collie) p('M-17 -40 Q-24 -32 -17 -30 L-18 -28 Q-11 -30 -11 -24 Q-6 -18 -1 -20 L13 -38Z',sock);
    if(doodle) line('M-24 -24 Q-19 -28 -16 -25 Q-12 -28 -9 -24',shade,1.7);
    if(beagle) p('M-25 -37 Q-25 -22 -15 -22 Q-7 -21 -6 -16 L8 -21 L12 -40Z','#533334');
    if(spots){ e(-21,-30,4.7,6.5,ear,null,0,.5);e(-12,-23,3.8,3.4,ear);e(-28,-17,2.7,3.8,ear); }
    p('M-19 -10 Q-13 -16 -4 -17 Q-9 -27 0 -34 L28 -36 L28 -6 L-20 -5Z',warm);
    p('M-6 -23 L19 -31 L20 -20 Q15 -11 9 -12 Q-2 -11 -6 -23',sock);
    if(!spot && !beagle) line('M-24 -31 Q-20 -35 -15 -34',light,3);
    c.restore(); line(body,ink,2.7);
    c.restore();
    paw(-21+slide,0,true,false);paw(6,Math.PI,true,true);
    // Blend the upper leg with the flank.
    e(-21+slide,-14,5.95,5.5,shade);
    e(-21+slide,-18,7.35,6.4,fur);
    e(-21+slide,-15,5.3,4,fur);
    e(6,-15,6.1,5,warm);
    if(!sleep) {
      p('M-11 -28 Q6 -21 24 -28 L23 -18 Q6 -10 -10 -19Z',band,ink,2.15);
      c.save();c.translate(1.5,1.2);
      e(13,-16.6,4.7,4.7,'#ffbc27',ink,2);
      e(12.5,-17.5,2.3,2.3,'#ffec88');
      e(11.8,-18.5,.95,.95,pearl);
      c.restore();
    }
    // Oversized head, tilts and bobs independently.
    const headX=12 + (sausage?3:0) + (sleep?1:0);
    const headY= (sleep?-29:up?-42:-43.5) + idle*.68 + hop*.28;
    c.save(); c.translate(headX,headY);
    c.rotate(sleep?.085:idle*.035+Math.sin(step)*trot*.045+(play?-.07:0));
    const base='M-25 -4 C-24 -19 -14 -24 0 -24 C17 -24 25 -15 25 -2 Q30 8 23 15 C15 23 -8 23 -19 17 Q-29 12 -25 -4Z';
    const prick='M-24 -7 C-26 -14 -26 -31 -22 -33 C-18 -36 -9 -27 -6 -22 Q4 -24 10 -21 C13 -26 21 -36 24 -31 Q28 -21 24 -6 Q25 -1 28 4 Q29 6 26 6 Q30 13 20 17 C10 22 -7 23 -19 18 Q-27 15 -27 10 L-25 9 Q-31 9 -28 4 Q-24 -2 -24 -7Z';
    const fluff='M-23 1 C-27 -5 -24 -12 -21 -14 C-22 -21 -15 -25 -10 -24 C-7 -30 3 -30 6 -26 C12 -29 20 -25 20 -19 C29 -17 27 -9 25 -7 Q29 -3 26 4 Q30 11 24 14 Q21 20 15 19 Q11 23 4 21 Q-3 25 -8 21 Q-16 23 -19 18 Q-28 19 -27 12 Q-34 7 -23 1Z';
    const fox='M-24 -6 Q-26 -16 -21 -27 Q-18 -33 -8 -21 Q4 -24 12 -20 Q18 -29 21 -28 Q26 -26 24 -9 C29 -2 30 7 24 13 Q17 21 4 21 Q-16 21 -23 14 Q-31 6 -24 -6Z';
    const ruff='M-25 -5 Q-23 -20 -9 -22 L-10 -26 L-3 -24 Q7 -26 14 -21 Q26 -17 25 -3 L30 4 L27 5 L30 11 Q26 14 21 14 Q9 26 -16 18 L-21 19 L-22 15 Q-29 14 -32 10 L-28 8 L-31 6 Q-25 1 -25 -5Z';
    const face=shiba?fox:collie?ruff:up?prick:puff||doodle?fluff:base;
    const droop='M-15 -18 C-21 -25 -30 -20 -32 -12 C-35 -5 -37 -2 -36 4 Q-35 14 -27 13 Q-20 13 -18 5 Q-14 -9 -15 -18Z';
    const curly='M-14 -14 Q-26 -21 -30 -11 Q-36 -10 -34 -3 Q-41 4 -34 9 Q-34 17 -26 16 Q-17 19 -16 10 Q-10 7 -15 0 Q-10 -6 -14 -14Z';
    const fold='M-13 -20 Q-15 -24 -22 -21 Q-32 -18 -32 -13 Q-31 -4 -26 -2 Q-23 -1 -22 -4 L-20 -12';
    function flap(far){
      c.save();
      if(far)c.scale(-.9,.94);
      c.translate(-17,-17); c.rotate((far?-1:1)*(.035*wag+.14*hop)); c.translate(17,17);
      if(sausage)c.scale(1,1.1);
      const tipped='M-12 -20 C-16 -29 -27 -29 -30 -23 Q-35 -19 -31 -9 L-30 -12 Q-25 -8 -23 -12 L-20 -17';
      const s=collie?tipped:puff||doodle?curly:pug?fold:droop;
      p(s,ear);clip(s);
      p('M-36 -15 C-35 9 -29 14 -16 -4 L-11 21 L-42 20 L-43 -16Z',earDark);
      c.restore();line(s,ink,2.65);
      if(collie) line('M-28 -20 Q-26 -23 -23 -23',light,2.2);
      else if(!pug)line('M-28 -8 Q-27 -13 -23 -14',puff?pearl:doodle?light:gold?'#ffcc6c':spot?'#6f687b':'#bb6d4e',2.6);
      c.restore();
    }
    if(!up)flap(true);
    p(face,fur);
    clip(face);
    p('M-33 -20 C-25 15 -2 11 30 4 L30 26 L-35 26Z',shade);
    if(puff) p('M-24 -8 C-16 11 -1 18 25 -9 L30 -6 Q36 13 14 16 Q-14 22 -21 11Z',sock);
    if(shepherd){
      p('M-26 0 Q-15 -11 -8 -11 Q0 -11 4 -1 Q10 -14 18 -10 L27 -4 L30 -40 L-30 -40Z',ear);
    }
    if(shiba) {
      p('M-21 -12 Q-22 -21 -19 -25 L-12 -19Z M16 -19 L20 -24 Q22 -22 21 -14Z','#fd9a86');
    } else if(up) {
      p('M-19 -10 Q-24 -29 -20 -28 Q-17 -28 -10 -19 Q-16 -16 -19 -10 M14 -19 Q22 -31 22 -25 Q23 -18 21 -12 Q18 -17 14 -19',corgi?'#f46455':'#dd8787');
      p('M-19 -11 Q-21 -15 -20 -19 L-17 -16 L-17 -20 L-14 -17Z M16 -17 L19 -20 L19 -17 L21 -18 L20 -13Z','#ffa58b');
    }
    if(shepherd){
      e(-6,-7,3,1.85,sock);e(16,-7,2.7,1.7,sock);
      p('M-10 14 Q-6 6 0 2 L4 -6 L10 3 Q19 6 20 12 Q17 20 7 22 Q-4 23 -10 14',ear);
      e(5,8,9.8,6.6,'#ab7664');
    } else if(shiba){
      p('M-33 -2 Q-24 4 -14 4 Q-10 8 -5 8 Q0 -2 6 0 Q10 -1 14 7 Q24 4 30 -2 L29 24 L-30 24Z',sock);
      e(-7,-7.5,3.9,2.5,sock,null,0,.18);e(16,-8,3.3,2.25,sock,null,0,-.17);
    } else if(collie){
      p('M-30 7 Q-16 13 -3 7 Q1 6 1 -1 Q4 -12 -1 -26 L9 -27 Q5 -6 11 2 Q16 10 30 4 L28 27 L-30 29Z',sock);
      line('M-11 -8 L-7 -9 M14 -9 L18 -8',light,2.2);
    } else if(doodle){
      p('M-7 5 Q-3 1 1 3 Q5 -2 10 3 Q18 2 18 8 Q22 14 15 16 Q9 21 3 19 Q-2 20 -5 15 Q-12 12 -7 5Z',sock);
      p('M-15 -11 Q-9 -7 -5 -12 Q-1 -9 4 -13 Q11 -9 13 -14 Q18 -12 23 -15',null,shade,2.5);
      line('M-11 -18 Q-8 -22 -5 -19 Q-1 -25 3 -21 M9 -21 Q11 -22 14 -20',light,2.8);
    } else if(corgi||beagle){
      p('M-30 -3 Q-22 6 -14 5 Q-1 5 1 -3 Q3 -8 4 -15 Q5 -18 7 -14 Q8 -2 13 2 Q22 8 29 1 L30 25 L-34 26Z',sock);
      p('M-23 5 Q-22 9 -19 11 L-24 11 Q-22 15 -17 17 Q-29 16 -31 7 Z',warm);
      e(-7,-6.5,3.3,1.8,light,null,0,-.18);e(16,-7,2.7,1.65,light,null,0,.24);
    } else if(husky){
      p('M -30 0 L-25 3 Q-21 2 -20 -2 C-17 -12 -7 -9 -3 -5 Q3 -5 4 1 Q6 -4 11 -6 Q21 -13 24 -4 Q26 1 30 0 L29 26 L-30 24Z',sock);
      p('M-12 -8 Q-8 -9 -4 -7 Q-9 -6 -12 -8 M13 -8 Q17 -12 20 -10 Q18 -7 13 -8',light);
    } else if(spots) {
      e(-9,-18,7.5,6,ear,null,0,-.3); e(-19,11,3.8,3.8,ear);
      e(16,-2,9.2,11.5,ear,null,0,.3);e(3,-16,3.5,3.5,ear);
    } else if(pug) {
      p('M-12 -10 Q-6 -17 4 -12 Q11 -16 18 -13 Q11 -13 5 -8 Q-4 -13 -12 -10',shade);
      e(-7,1,9,8,ear);e(16,1,8.5,8,ear);e(5,10,14,10.5,ear);e(4,6,11,8,'#875454');
    } else {
      if(sausage){
        e(-6,-7.5,3.4,2,sock,null,0,-.12); e(16,-7.5,3,2,sock,null,0,.18);
        p('M-25 5 Q-26 19 -8 22 L17 23 Q25 19 27 4 Q20 8 5 8 Q-15 9 -25 5Z',sock);
      }
      if(!puff) {
        e(.5,8,10,7.5,sock); e(11,8,8,7.4,sock); e(6,12,11,7.5,sock);
      }
    }
    if(collie){
      line('M-14 -17 Q-10 -20 -6 -19',light,2.8);
    } else if(!spot&&!puff&&!doodle){
      line(up?'M-10 -16 Q-8 -18 -3 -18':'M-10 -18 Q-7 -20 -1 -20',light,3.2);
      e(up?1:3,up?-18:-20,1.5,1.4,light);
    }
    c.restore(); line(face,ink,2.75);
    if(!up)flap(false);
    if(puff){
      p('M-18 -8 Q-12 -5 -7 -10 Q-3 -5 4 -9 Q10 -5 14 -10 Q21 -6 22 -12',fur,warm,2.1);
    }
    // Eyes and muzzle
    e(-12.3,8,4.6,2.35,'#ff968e');e(21,7,3.9,2.35,'#ff968e');
    const blink=((t+b*.819)%4.4)>4.255 || sleep || (play&&Math.sin(t*5)>.15);
    function eye(x,y,k,mask) {
      c.save(); c.translate(x,y);c.scale(k,k);
      const d='#321e26';
      if(blink) {
        const s=sleep?'M-4 0 Q0 4 4 0':'M-4 2 Q0 -4 4 2';
        line(s,mask?'#fff2db':d,2.7);
      } else {
        if(mask)e(0,.1,5.5,6.6,'#ffecdb');
        e(0,0,4.65,5.65,d);
        e(.2,2.65,3.15,2.15,husky?'#79c9ef':'#925139');
        e(0,1,3,3,d);
        e(-1.45,-2,1.72,1.8,pearl);
        e(1.6,1.3,.85,.9,pearl);
      }
      c.restore();
    }
    eye(-6,1.5,pug?1.08:1,sausage||pug||collie);eye(16.3,.8,pug?1:.94,sausage||pug||spot||collie);
    c.save(); c.translate(sausage?8:6,5.4); c.rotate(-.035);
    if(!sleep){
      c.save(); c.translate(0,3);c.scale(1,(play?1.16:1)+.07*Math.sin(t*10));
      p('M-5 0 Q-3.2 1.1 0 -1 Q2 .9 5 0 Q4 9 0 9 Q-4 9 -5 0Z','#572c31',ink,1.6);
      p('M-3.4 4 Q0 1.2 3.5 4 Q4.6 10 .1 10 Q-4.5 10 -3.4 4Z','#ff7385',ink,1.45);
      line('M0 4 L0 5.7','#dc445e',1.1);
      line('M-2 7 Q-2 8 -1 8','#ffc1b7',1.1);
      c.restore();
    }
    line('M-7 2 Q-4 6 0 2 Q4 6 7 2','#442027',1.85);
    p('M-3.8 -1.2 C-3.8 -3.5 3.8 -3.5 3.8 -1.2 Q3.6 1.3 0 2.45 Q-3.7 1.3 -3.8 -1.2Z','#392129');
    e(-1.1,-1.3,1.35,.62,'#b68875');
    c.restore(); c.restore(); c.restore();
  };
})();
