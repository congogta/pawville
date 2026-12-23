// Each bunny is anchored between its paws, looking slightly toward its travel direction.
(() => {
  'use strict';
  const colors = [
    ['#f9b55f','#dd8441','#ffdf90','#fff7e2','#f8d4b3','#df8b49','#b26235','#ffe1a3'],
    ['#474258','#33283a','#766f84','#fffdf7','#eae2e9','#474258','#33283a','#766f84'],
    ['#b8bed5','#8e90ac','#e9ecfd','#fffcfa','#dedef0','#b8bed5','#81829e','#dee3fa'],
    ['#fffdf6','#ede1db','#ffffff','#fffdf8','#eee2e0','#59424c','#422c3b','#97747c'],
    ['#a6a3ad','#7d7a88','#cfccd6','#e6e3ea','#c4c0cc','#94909e','#6c6878','#cfccd6']
  ];
  const ink='#4b2b29', eyeInk='#321e26', pearl='#ffffff',paths=new Map();
  function shape(s) {
    let v=paths.get(s);
    if(!v) { v=new Path2D(s); paths.set(s,v) }
    return v;
  }
  window.drawRabbit=function(c,b=0,t=0,speed=0,facing=1,mood='normal'){
    const [coat,shade,glow,cream,warm,ear,earShade,earGlow]=colors[b]||colors[0];
    const lop=b===0,dutch=b===1,fluff=b===2,point=b===3||b===4,rest=mood==='sleep',happy=mood==='happy';
    const tau=Math.PI*2, tick=t*3+b, walk=rest?0:speed;
    const bounce=t*15.8, apex=Math.sin(bounce), lift=Math.max(apex,0)*walk;
    const sway=Math.sin(tick), twitch=Math.pow(Math.max(0,Math.cos(t*2.1+b)),12)*Math.sin(24*t);
    const p=(s,f,l,w=2.65)=>{
      const path=shape(s);
      if(f){c.fillStyle=f;c.fill(path)}
      if(l){c.lineWidth=w;c.strokeStyle=l;c.stroke(path)}
    };
    const e=(x,y,w,h,f,l,s=2.55,rot=0)=>{
      c.beginPath();c.ellipse(x,y,w,h,rot,0,tau);
      if(f){c.fillStyle=f;c.fill()}
      if(l){c.lineWidth=s;c.strokeStyle=l;c.stroke()}
    };
    const line=(s,color=ink,width=1.85)=>p(s,null,color,width);
    function place(x,y,r,fn){ c.save();c.translate(x,y);c.rotate(r);fn();c.restore() }
    function mask(s,fn){c.save();c.clip(shape(s));fn();c.restore()}
    c.save();
    c.scale(facing<0?-1:1,1);
    if(b===4)c.scale(1.16,1.16);
    c.lineJoin='round';c.lineCap='round';
    c.translate(0,-lift*8-(happy?Math.max(Math.sin(t*10),0)*4:0));
    c.scale(1,1+.04*Math.min(0,apex)*walk);
    // Round cotton tail, haunches and feet.
    place(-32,-19+sway*1.2-lift*4,rest?-.4:sway*.13,()=>{
      const pom='M-7 -2 C-9 -7 -4 -11 0 -9 Q6 -11 8 -5 Q12 -1 8 3 Q8 9 1 8 Q-6 11 -7 5 Q-11 1 -7 -2Z';
      p(pom,point?ear:cream,ink,2.3);
      p('M-7 -3 Q-1 4 6 -2 L6 5 Q3 8 0 7 Q-5 9 -6 4 Q-10 1 -7 -3Z',point?earShade:warm);
      line('M-4 -5 Q-3 -7 0 -6',point?earGlow:pearl,2.5);
    });
    const body='M-32 -16 C-33 -32 -19 -40 -6 -35 C1 -38 17 -34 19 -23 Q24 -9 11 -5 Q-2 -1 -23 -5 Q-32 -7 -32 -16Z';
    c.save();c.scale(1,rest?.76+sway*.023:1+sway*.012);
    p(body,coat);
    mask(body,()=>{
      p('M-35 -26 Q-26 -8 -10 -14 L22 -24 L32 -2 L-35 4Z',shade);
      p('M-18 -8 Q-3 -12 -12 -33 L19 -32 L23 0 L-9 0Z',warm);
      p('M-10 -22 Q-6 -7 7 -9 Q14 -9 18 -18 L13 -24Z',cream);
      line('M-26 -27 Q-23 -31 -19 -31',glow,3);
    });
    line(body,ink,2.6);
    c.restore();
    function foot(x,y,near,back){
      const swing=walk*Math.cos(bounce);
      place(x+(back?-4*lift:4*lift),y-lift*(back?1:3),back?lift*.17:-swing*.14,()=>{
        let radius=back?9.5:6.3;
        e(0,0,radius,5.5,point?ear:near?cream:warm,ink,2.25);
        e(-.8,-1,radius-2,3.2,point?earGlow:cream);
        line('M2 4 L2.6 2',point?earShade:'#c38e77',1.3);
      });
    }
    foot(17,-7,false,false);
    foot(-17,-5,true,true);
    foot(4,-5,true,false);
    p('M-27 -9 C-28 -20 -17 -23 -13 -17 Q-10 -13 -15 -9 Q-22 -6 -27 -9',coat,dutch?ink:shade,1.85);
    p('M-27 -9 Q-21 -10 -14 -12 Q-14 -7 -22 -7Z',shade);
    // Long ears pivot from their bases with a small, asymmetric flick.
    const turn=rest?.095:sway*.035+Math.sin(bounce)*walk*.052-(happy?.085:0);
    place(lop?6:8,(rest?-22:-34)+sway*.58+lift*.8,turn,()=>{
      function ears(far){
        const a=far?1:-1;
        const tilt=rest?(lop?-.17:(far?.61:-.88)):lop?-(.08*sway+lift*.42+twitch*.095):(.08*sway+.15*twitch+lift*.18);
        place(a*(lop?14:10),lop?-13:-12,lop?a*tilt:(far?.16:-.31)+tilt*(far?-.7:1),()=>{
          if(far)c.scale(-.91,.97);
          if(lop){
            if(rest)c.scale(1,.9);
            const drop='M2 -1 Q-2 -11 -12 -5 C-22 2 -28 29 -18 31 C-8 35 -7 23 -6 15 Q-5 7 0 4';
            p(drop,ear);
            mask(drop,()=>{
              p('M-23 10 Q-20 36 -8 17 L-7 35 L-24 36Z',earShade);
              p('M-19 20 Q-19 4 -10 1 Q-14 7 -14 17 Q-15 26 -19 24Z','#f3a181');
              line('M-13 0 Q-10 -4 -6 -3',earGlow,3.4);
            });
            line(drop,ink,2.55);
          } else {
            if(fluff)c.scale(1,.8);
            const tall='M-7 0 C-12 -10 -12 -36 -3 -36 C7 -37 11 -9 7 -1Z';
            p(tall,ear);
            mask(tall,()=>{
              p('M-10 -32 Q-11 -15 7 -9 L7 3 L-9 4Z',earShade);
              line('M-7 -25 Q-6 -32 -3 -32',earGlow,2.9);
              p('M-4 -5 C-8 -16 -6 -31 -2 -29 Q4 -27 4 -6Z','#fe9a9d');
              p('M-4 -11 C-6 -19 -4 -26 -2 -26 Q1 -26 1 -11Z','#ffccb6');
            });
            line(tall,ink,2.7);
          }
        });
      }
      ears(true);
      if(!lop) ears(false);
      const face=fluff?
        'M-24 -5 Q-29 -16 -19 -17 Q-19 -24 -10 -23 Q-8 -28 -1 -25 Q1 -30 7 -25 Q15 -26 15 -21 Q24 -22 22 -13 Q30 -10 26 -3 Q33 2 28 6 Q31 13 24 14 Q24 19 16 18 Q10 24 5 21 Q-1 26 -6 21 Q-14 24 -18 18 Q-26 21 -26 13 Q-34 12 -30 5 Q-34 -3 -24 -5Z':
        'M-24 -5 C-22 -18 -12 -22 1 -22 C14 -22 23 -15 23 -4 C29 4 27 15 18 18 C8 22 -12 21 -19 17 C-29 13 -29 3 -24 -5Z';
      p(face,coat);
      mask(face,()=>{
        p('M-28 -17 Q-21 19 27 6 L34 29 L-33 30Z',shade);
        if(fluff) {
          p('M-16 -9 Q-13 -15 -3 -13 Q7 -18 13 -12 Q21 -11 20 -5 Q30 1 21 10 Q16 18 6 14 Q2 19 -5 15 Q-16 17 -19 9 Q-25 6 -19 1 Q-22 -6 -16 -9Z','#dfe2ef');
          p('M-25 9 Q-19 14 -15 13 Q-12 18 -6 16 Q0 22 5 17 Q13 20 17 15 Q24 16 26 10 Q26 17 20 17 Q17 22 11 20 Q5 25 -1 22 Q-7 25 -11 20 Q-16 24 -21 15 Q-26 15 -25 9',cream);
        } else if(point){
          p('M-4 7 Q-4 -4 4 -7 Q12 -8 13 6 Q14 16 6 16 Q-2 17 -4 7Z',ear);
          e(4.5,9,8.2,5.6,'#80606a');
        } else {
          p(dutch?'M-28 1 Q-17 8 -7 7 Q-1 5 1 -6 Q3 -19 5 -23 Q8 -18 10 -4 Q12 6 17 6 Q24 6 28 1 L27 27 L-28 27Z':'M-27 1 Q-19 7 -9 6 Q0 6 2 -7 Q5 -16 8 -6 Q10 6 17 6 Q26 5 30 0 L29 26 L-30 26Z',cream);
          p('M-26 7 Q-10 22 25 13 L21 25 L-23 24Z',warm);
        }
        if(!point){
          e(.4,10,6,5.1,cream);e(9,9.5,5,5,cream);
          line(fluff?'M-16 -15 Q-14 -19 -10 -18':'M-11 -14 Q-8 -17 -4 -17',glow,3);
          e(-.5,-17.5,1.45,1.45,glow);
        }
      });
      line(face,ink,2.7);
      if(lop) ears(false);
      // Eyes, whiskers and heart-shaped nose
      const blink=rest||(t+b*.695)%4.1>3.97||(happy&&Math.sin(t*5)>0);
      for(let a of [-1,1]){
        place(a===1?16:-7,a===1?.2:1,0,()=>{
          if(blink) line(rest?'M-4 0 Q0 4 4 0':'M-4 2 Q0 -4 4 2',dutch?'#ffe9cf':eyeInk,2.4);
          else {
            if(dutch)e(0,0,5.6,6.5,'#ffefcf');
            e(0,0,4.75,5.7,eyeInk);
            e(0,2.6,3.25,2.1,point?'#b64968':'#945437');
            e(0,1,3,3,eyeInk);
            e(-1.45,-2,1.88,1.81,pearl);
            e(1.4,1.45,.94,.95,pearl);
          }
        });
        place(a===1?20:-13,7.1,-.04,()=>{
          if(a<0)c.scale(-1,1);
          else c.scale(.82,1);
          e(0,0,4.8,2.54,'#ff9b9d');
          line('M3 1 L11 -1 M3 3 L11 5','#704745',1.35);
        });
      }
      place(5,6+.27*Math.sin(t*12),-.04,()=>{
        if(happy) {
          p('M-3 3 L3 3 Q3 9 0 9 Q-3 9 -3 3Z','#642c33',ink,1.65);
          e(0,6.3,1.9,1.5,'#ff869b');
        }
        line('M-4.5 3 Q-2 5.8 0 2 Q2 5.5 4.5 3 M0 2 L0 -.2',point?'#fffcdf':ink,1.7);
        p('M-3 -1 Q-2 -3 0 -2 Q3 -3 3 -1 Q3 .3 0 1.8 Q-3 0 -3 -1Z','#ff8d93',ink,1.35);
        e(-.8,-1,.8,.5,'#fff6ed');
      });
    });
    c.restore();
  };
})();
