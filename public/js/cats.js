/* Neighborhood kittens */
;(() => {
  'use strict'
  const coats=[
    // base, shade, highlight, points, point shadow, socks, sock shade, iris, ribbon
    ['#ffe5b6','#ebb987','#fff9d9','#764239','#502b31','#70413a','#57302e','#58d5ff','#4bcbba'],
    ['#ff9a39','#ea6424','#ffc85e','#ca4923','#a93720','#fff6dc','#fbd09b','#74d689','#56c6c5'],
    ['#fff8eb','#e5d8d3','#ffffff','#938188','#6c565f','#fffcf6','#dfd3cc','#68cfff','#f274a3'],
    ['#97a6c6','#66789d','#c6d1eb','#69799c','#495977','#93a4c6','#66789d','#ffad38','#ff6666'],
    ['#c99a62','#9a6a3c','#efcb96','#6f4526','#54331c','#fff1d8','#e3c6a0','#8fdc6a','#4a9cf0'],
    ['#4a4658','#2f2c3c','#77728c','#34313f','#23212d','#45414f','#2c2936','#ffd53d','#f25a7e'],
    ['#f1e4d2','#d6bfa5','#fffaf0','#d9b995','#b8926b','#fffaf0','#dcc8b0','#ff9d3a','#a07cf0']
  ]
  const ink='#492a2b', pupil='#2c1e29', white='#fffefa'
  const memo=new Map()
  function shape(d){
    let p=memo.get(d)
    if(!p){p=new Path2D(d);memo.set(d,p)}
    return p
  }
  window.drawCat=function(c,b=0,t=0,speed=0,facing=1,mood='normal'){
    const [fur,shade,shine,point,low,sock,sockShade,iris,band]=coats[b]||coats[0]
    const siam=b===0, ginger=b===1, rag=b===2||b===6, blue=b===3||b===4||b===5, fluffy=rag||ginger
    const sleep=mood==='sleep', happy=mood==='happy'
    const phase=t*14, run=sleep?0:speed, step=Math.sin(phase)*run, lift=Math.abs(step)
    const breath=Math.sin(t*(sleep?2.9:3.5)+b*.71)
    const wag=Math.sin(t*(sleep?1.9:happy?8:4.1)+b)
    const hop=sleep?7:-lift*2.5-(happy?Math.abs(Math.sin(t*9))*3:0)
    function p(d,f,l=0,w=2.7){
      const a=shape(d)
      if(f){c.fillStyle=f;c.fill(a)}
      if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke(a)}
    }
    function line(d,l=ink,w=1.8){p(d,null,l,w)}
    function e(x,y,rx,ry,f,l=0,w=2.5,r=0) {
      c.beginPath();c.ellipse(x,y,rx,ry,r,0,2*Math.PI)
      if(f){c.fillStyle=f;c.fill()}
      if(l){c.strokeStyle=l;c.lineWidth=w;c.stroke()}
    }
    function pos(x,y,r=0,sx=1,sy=1){c.save();c.translate(x,y);c.rotate(r);c.scale(sx,sy)}
    function end(){c.restore()}
    function clip(d){c.save();c.clip(shape(d))}
    pos(0,hop,0,facing<0?-1:1)
    c.lineCap=c.lineJoin='round'
    // S-curved tail behind the back, with a wide plume for longer coats.
    pos(-22,-19,sleep?-1.1+wag*.08:wag*.22+step*.12,1,sleep?.81:1)
    const tail=fluffy?'M1 6Q-15 5 -20 -9L-17 -8Q-26 -21 -18 -34Q-17 -29 -15 -29Q-13 -37 -6 -35Q2 -32 -2 -25C-8 -22 -7 -16 -3 -15L-5 -14Q-3 -9 5 -9Z':'M2 5C-19 5 -22 -22 -15 -33C-11 -40 -3 -34 -6 -29Q-15 -10 3 -6Z'
    p(tail,siam||rag?point:fur);clip(tail)
    p('M-24 -33C-16 -31 -22 -1 6 -2L6 10L-25 9Z',siam||rag?low:shade)
    if(ginger||blue){
      p('M-26 -40L3 -40L4 -23Q-8 -28 -24 -24ZM-24 -19Q-15 -23 -5 -20L-6 -16Q-15 -18 -23 -14ZM-22 -9Q-16 -12 -4 -13L-4 -9Q-17 -6 -21 -4Z',point)
    }
    line('M-12 -29Q-10 -33 -8 -31',siam?'#ac6854':rag?'#c6b3b2':ginger?'#ff8752':shine,2.5)
    end();line(tail,ink,2.7);end()
    function paw(x,front,near){
      const direction=front===near?1:-1
      const swing=step*direction
      const y=sleep?-20:-13-(near?0:2)-Math.max(0,Math.cos(phase)*direction)*4*run+lift*1.7
      pos(x+(sleep?(front?10:-2):swing*2.5),y,0,near?1:.93,1)
      c.transform(1,0,swing*.33,1,0,0)
      const foot='M-5 -5L-5 5Q-8 13 0 13L5 13Q12 12 6 5L5 -5Z'
      p(foot,near?fur:shade)
      clip(foot)
      p('M-8 3Q-1 6 7 2L13 18L-11 18Z',near?sock:sockShade)
      end()
      line(foot,ink,2.5)
      if(near)line('M3 12L3 10.5',siam?low:blue?low:'#ce976c',1.4)
      end()
    }
    if(!sleep){paw(-11,false,false);paw(18,true,false)}
    pos(0,0,0,1,1+breath*.015)
    const body='M-28 -15C-33 -29 -23 -39 -11 -37Q11 -39 20 -26Q28 -8 8 -8L-16 -8Q-25 -7 -28 -15Z'
    p(body,fur)
    clip(body)
    p('M-33 -28Q-25 -12 -12 -16L20 -31L32 0L-33 0Z',shade)
    if(ginger||blue) p('M-29 -31L-20 -38Q-20 -26 -22 -24L-24 -29L-27 -27ZM-17 -40L-10 -38Q-15 -26 -17 -27Q-16 -33 -17 -40Z',point)
    if(rag)p('M-29 -34Q-25 -22 -21 -23Q-16 -25 -16 -22Q-9 -17 -9 -36Z',point)
    if(siam)line('M-24 -28Q-23 -32 -16 -33',shine,3)
    end();line(body,ink,2.6)
    end()
    paw(-21,false,true)
    paw(6,true,true)
    e(-21,-14,5.3,4.2,shade)
    e(-21,-17,5.5,5.6,fur)
    e(6,-14,5,4,fur)
    if(!sleep) {
      if(fluffy)p('M-8 -27Q-13 -20 -14 -16L-10 -17Q-10 -12 -5 -10L-5 -13Q0 -7 7 -8L6 -11Q15 -8 21 -16L24 -15Q25 -20 20 -26Z',sock,ink,2.2)
      p('M-10 -27Q6 -20 23 -26L22 -19Q6 -12 -9 -20Z',band,ink,2.2)
      e(12,-15.5,4.7,4.7,'#ffbb20',ink,2)
      e(11,-17,2.4,1.75,'#fff49a')
      line('M8 -14Q13 -13 16 -15',ink,1.4)
      e(12.5,-14.2,1.4,1.4,ink)
    }
    // Head. Each breed has its own ear shape and facial markings.
    pos(11,sleep?-30+breath*.52:-43+breath*.76,sleep?.08:breath*.043+step*.045+(happy?-.13:0))
    const face=siam?'M-23 -7Q-28 -37 -24 -35Q-21 -36 -9 -21Q-2 -23 10 -21Q21 -34 24 -33Q27 -31 23 -8Q27 -2 26 5C25 18 10 22 -1 22Q-21 22 -26 9Q-29 1 -23 -7Z':
      blue?'M-25 -7Q-29 -31 -23 -30Q-19 -30 -10 -21Q1 -24 12 -21Q23 -31 25 -28Q28 -26 25 -8Q32 4 25 13C17 24 -11 25 -22 17Q-35 9 -25 -7Z':
      ginger?'M-24 -9L-27 -35L-24 -31L-22 -35L-19 -30Q-16 -29 -10 -22L-2 -23L-6 -26Q2 -26 5 -22L12 -21Q17 -29 21 -30L24 -35L25 -30L28 -32L25 -9Q27 -3 31 1L28 1Q27 5 28 9Q28 13 20 17L24 17Q11 23 -2 21Q-14 22 -22 17L-18 16Q-27 15 -28 10L-27 5L-31 2L-27 2Q-27 -3 -24 -9Z':
      'M-24 -9Q-27 -33 -22 -33Q-20 -33 -9 -22Q-2 -24 10 -21Q21 -33 24 -31Q28 -29 24 -9L30 0L27 1Q30 13 20 16L23 17Q5 26 -19 18L-16 17Q-30 15 -27 6L-31 3Q-26 -1 -24 -9Z'
    p(face,fur)
    clip(face)
    p('M-33 -10C-23 17 -6 19 31 5L32 29L-36 30Z',shade)
    if(siam||rag){
      p('M-32 -39L-6 -34L-8 -21Q-20 -16 -24 -4L-34 -6ZM10 -21Q20 -18 25 -5L32 -5L33 -37L9 -36Z',low)
    }
    const inner='M-21 -12Q-24 -32 -20 -27L-14 -20Q-19 -16 -21 -12ZM16 -19Q24 -30 23 -24L22 -13Q19 -17 16 -19Z'
    pos(0,0,0,1,blue?.89:1)
    p(inner,'#fb8d91',siam?ink:rag?low:ginger?'#b94728':low,1.7)
    p('M-21 -12L-22 -18L-20 -16L-19 -20L-17 -17ZM19 -16L21 -20L21 -17L23 -18L22 -13Z','#ffbba6')
    end()
    if(siam){
      p('M-19 3C-18 -9 -10 -9 -5 -12Q3 -17 8 -13C17 -7 24 -10 24 3Q24 17 6 20Q-13 18 -19 3Z',point)
      p('M-17 3Q-13 -6 -3 -4Q3 -1 6 6Q13 -8 22 -3Q20 9 6 12Q-13 12 -17 3Z',low)
      e(5,10,10,7,'#a6634f')
    }else if(rag){
      p('M-27 0Q-24 -21 -10 -22L16 -23Q27 -14 27 2L25 6Q13 11 7 7L4 2Q-19 13 -27 0Z',point)
      p('M-15 10Q-2 8 2 -8Q5 -18 8 -7Q11 7 23 9L19 16L-4 19Z',fur)
    }else{
      p('M-14 -24L-7 -25Q-9 -19 -5 -12Q-12 -14 -14 -24ZM-3 -23L5 -25Q2 -20 2 -11Q-3 -14 -3 -23ZM9 -23L15 -22L11 -14Q8 -19 9 -23Z',point)
      p('M-31 -6Q-23 -5 -17 -1Q-22 0 -32 -1ZM-32 1Q-23 4 -18 4Q-22 7 -30 7ZM29 -4L23 -1Q25 -1 30 -1Z',point)
      if(ginger)p('M-25 8Q-12 12 0 6Q5 -2 9 6Q21 10 30 5L28 23L-18 24Q-19 15 -25 8Z',sock)
      else e(5,10,12,7,'#bccae1')
    }
    line('M-15 -13Q-12 -17 -9 -17',rag?'#c6b3b2':shine,3)
    e(-5,-18,1.5,1.35,rag?'#c6b3b2':shine)
    end();line(face,ink,2.7)
    const blink=(t+b*.177)%4.6>4.45 || sleep || (happy&&Math.sin(t*5)>.1)
    for(const side of [-1,1]){
      const near=side<0
      pos(near?-7.5:17,near?1:.3,0,near?1:.92,near?1:.95)
      if(blink){
        line(sleep?'M-5 0Q0 5 5 0':'M-5 2Q0 -5 5 2',siam?white:pupil,2.6)
      }else{
        if(siam||rag)e(0,.2,6.35,7.15,'#fff6dd')
        e(0,0,5.75,6.5,pupil)
        e(0,1,4.65,4.65,iris)
        e(.1,-.7,3.8,5,pupil)
        e(-1.8,-2.5,2,2.15,white)
        e(2,1.8,1.15,1.2,white)
      }
      end()
      e(near?-14:23,near?8:7,4.4,2.1,'#ff8a8c')
    }
    // Little whiskers extend beyond the cheeks.
    line('M-19 7L-34 5M-18 10L-33 14M24 7L35 5M24 10L34 14',ink,1.45)
    pos(5.6,5,-.04)
    if(happy) {
      p('M-4 4L0 2L4 4Q4 10 0 10Q-4 10 -4 4Z','#f56f82',ink,1.8)
      line('M-2 7Q0 6 2 7','#ffbec5',1.4)
    }
    line('M-6 3Q-3 7 0 2Q3 7 6 3M0 2L0 0',pupil,2)
    p('M-3 -1Q0 -2 3 -1Q3 1 0 2Q-3 1 -3 -1Z',siam?'#ff9e94':'#f68583',pupil,1.4)
    end();end();end()
  }
})();
