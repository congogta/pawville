// Procedural weather layers. All positions and animation phases derive from game time.
(() => {
  'use strict';
  const tau = Math.PI * 2;
  let seed = 12876;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const points = Array.from({length: 1000}, () => ({
    u:rnd(), v:rnd(), a:rnd()*tau, d:rnd(), r:rnd(), s:rnd()
  }));
  const wrap = (x, w) => x - Math.floor(x / w) * w;
  const grad = {
    rainy:['#34569966','#5e7cba32','#3f6aa250'],
    windy:['#adf6f945','#ffeba20d','#ffbd5425'],
    snowy:['#99d6ff77','#c9e5ff30','#b0ddff6b'],
    storm:['#112559a6','#23387355','#1e326a81']
  };
  const cloud = new Path2D('M-260 0 Q-300 7 -255 18 Q-216 21 -192 13 Q-143 41 -88 15 Q-38 28 0 13 Q54 41 120 12 Q177 30 211 16 Q268 36 300 4 L300 -55 H-300Z');
  const bolt = new Path2D('M-9 -8 L26 -8 L-11 59 L23 53 L-23 115 L15 103 L-63 209 L-24 130 L-59 146 L-15 75 L-52 83Z');
  const branch = new Path2D('M-7 61 L31 92 L32 77 L76 139 L42 107 L43 121 L-19 74Z');
  const leaf = new Path2D('M-9 3 Q-10 -8 11 -5 Q6 10 -9 3Z');
  const vein = new Path2D('M-13 5 Q-3 2 5 -2');
  const gust = new Path2D('M-108 4 C-68 7 -40 -4 -14 -11 Q16 -19 22 -7 C33 20 -31 30 -7 -3 C14 -24 68 0 113 -9 M-72 13 Q-50 13 -23 5 M47 3 Q68 10 98 2');
  const crystal = new Path2D();
  for (let i=0;i<6;i++){
    let a=i*tau/6, x=Math.cos(a), y=Math.sin(a);
    crystal.moveTo(0,0);crystal.lineTo(x*7,y*7);
    crystal.moveTo(5*x-1.8*y,5*y+1.8*x);crystal.lineTo(3*x,3*y);crystal.lineTo(5*x+1.8*y,5*y-1.8*x);
  }
  const leaves=[['#ffc955','#b77424'],['#ff974a','#c26521'],['#b8e553','#53802f'],['#6cc383','#396c44'],['#fe9c70','#ba5432']];
  window.drawWeather = (c,mode,t,cam,z,W,H,DPR) => {
    if(!grad[mode]) return;
    const scale=Math.max(.7,Math.min(1.55,Math.sqrt(W*H/1050000)));
    const w=W/scale,h=H/scale,area=w*h/1e6, xcam=cam.x*z/scale,ycam=cam.y*z/scale;
    const storm=mode==='storm';
    c.save();
    c.setTransform(DPR*scale,0,0,DPR*scale,0,0);
    c.lineJoin='round';c.lineCap='round';c.globalAlpha=1;
    const tint=c.createLinearGradient(0,0,0,h);
    grad[mode].forEach((color,i)=>tint.addColorStop(i*.5,color));
    c.fillStyle=tint; c.fillRect(0,0,w,h);
    if (storm || mode==='rainy') {
      if(storm){
        // A small, slowly fading fork of lightning. The sky never flashes.
        const phase=wrap(t,7.6), index=Math.floor(t/7.6), mirror=index%2===0?1:-1;
        if(phase<1.45){
          const alpha=Math.sin(Math.PI*phase/1.45);
          c.save();
          const size=Math.min(h/620,w/540,1.55);
          c.translate(w*(.5+.235*mirror),5);
          c.scale(size*mirror,size);
          c.globalAlpha=alpha*.84;
          c.lineWidth=10;c.strokeStyle='#9be4ff52';c.stroke(bolt);
          c.fillStyle='#b5f5ff';c.fill(branch);c.fill(bolt);
          c.lineWidth=2;c.strokeStyle='#fbfff1';c.stroke(bolt);
          c.restore()
        }
        c.fillStyle='#273775a0';
        for(let i=-1;i<=Math.ceil(w/550);i++){
          c.save(); c.translate(275+i*550+wrap(t*22,550),17); c.fill(cloud); c.restore();
        }
      }
      const n=Math.min(950,Math.floor(area*(storm?455:267)));
      const slant=storm?.59:.24;
      for(let layer=0;layer<3;layer++){
        const depth=.66+layer*.22;
        c.beginPath();
        for(let i=layer;i<n;i+=3) {
          const p=points[i], dy=t*(storm?805:575)*(.77+.38*p.s)*depth;
          const x=wrap((w+80)*p.u-xcam*depth-dy*slant,w+80)-40;
          const y=wrap((h+84)*p.v-ycam*depth+dy,h+84)-42;
          const len=(storm?30:19)*(.65+p.d*.7)*depth;
          c.moveTo(x,y);c.lineTo(x-len*slant,y+len)
        }
        c.strokeStyle=['#8ed7ff8a','#cdedffc4','#edffffde'][layer];
        c.lineWidth=1.5+.43*layer;c.stroke();
      }
      // Raindrop crowns and widening rings.
      for(let i=0;i<Math.min(120,(storm?75:45)*area);i++){
        const p=points[i+169], age=t*(1.34+p.s*.86)+p.a, step=Math.floor(age), u=age-step;
        const x=wrap(p.u*w+step*321-xcam,w+40)-20;
        const y=wrap(p.v*h+step*167-ycam,h+32)-16;
        if(y<h*.24 || u>.75)continue;
        c.globalAlpha=(1-u/.75)*.94;
        const r=(2+u*16)*(.76+p.r*.6);
        c.strokeStyle='#ecffff';c.lineWidth=1.85;
        c.beginPath();c.ellipse(x,y,r,r*.37,0,0,tau);c.stroke();
        if(u<.42) {
          c.beginPath();
          for(const a of [-1,1]){
            const drop=y-Math.sin(u*8.5)*(6+4*p.r);
            c.moveTo(x+a*(1+u*17),drop);c.lineTo(x+a*(3+u*17),drop-2);
          }
          c.stroke();
        }
      }
    }
    if (mode==='snowy'){
      const n=Math.min(900,Math.ceil(area*300));
      const breeze=Math.sin(t*.59)*27;
      for(let layer=0;layer<3;layer++){
        c.beginPath();
        for(let i=layer;i<n;i+=3){
          const p=points[i], depth=.56+.33*layer;
          const x=wrap(p.u*w+((19+17*p.r)*t+Math.sin(t*(.82+p.s)+p.a)*18+breeze-xcam)*depth,w+48)-24;
          const y=wrap(p.v*h+((61+p.d*57)*t-ycam)*depth,h+48)-24;
          const r=(1.75+2.2*p.r)*depth;
          if (layer===2 && p.s<.19){
            c.save(); c.translate(x,y);c.rotate(t*.58+p.a);c.scale(r/4,r/4);
            c.lineWidth=2.8;c.strokeStyle='#86bfec98';c.stroke(crystal);
            c.lineWidth=1.75;c.strokeStyle='#fff';c.stroke(crystal);
            c.restore()
          }else{c.moveTo(x+r,y);c.arc(x,y,r,0,tau)}
        }
        c.fillStyle=['#eefaffab','#f6fdffda','#ffffff'][layer];
        c.strokeStyle='#82beff59';c.lineWidth=1.8;
        c.stroke();c.fill();
      }
    }
    if(mode==='windy'){
      for(let i=0;i<Math.min(18,9*area);i++){
        const p=points[i+86], life=t*.47+p.a;
        const x=wrap(p.u*w+280*t-xcam*.88,w+300)-150;
        const y=wrap(p.v*h-ycam*.88+Math.sin(life)*38,h+120)-60;
        c.save();c.translate(x,y);c.rotate(-.15+.1*Math.sin(life));
        c.scale(.68+p.d*.65,.78+p.d*.4);
        c.globalAlpha=.18+.71*Math.pow(Math.sin(life*Math.PI),2);
        c.lineWidth=4.9;c.strokeStyle='#8ac3ab88';c.stroke(gust);
        c.lineWidth=3;c.strokeStyle='#fffceb';c.stroke(gust);
        c.restore();
      }
      for(let i=0;i<Math.min(90,36*area);i++){
        const p=points[i], depth=.63+p.d*.62;
        const x=wrap(p.u*w+((239+96*p.s)*t-xcam+Math.sin(3*t+p.a)*40)*depth,w+60)-30;
        const y=wrap(p.v*h+(Math.cos(2.74*t+p.a)*42+Math.sin(t*1.8)*22-ycam-25*t)*depth,h+60)-30;
        const [body,edge]=leaves[i%leaves.length];
        c.save();c.translate(x,y);
        c.rotate(t*(1.8+p.r*3.2)+p.a);
        c.scale(depth,depth*(.74+.25*Math.cos(7*t+p.a)));
        c.globalAlpha=.68+.25*p.d;
        c.fillStyle=body;c.strokeStyle=edge;c.lineWidth=1.7;
        c.fill(leaf);c.stroke(leaf);c.stroke(vein);
        c.restore()
      }
    }
    c.restore();
  };
})();
