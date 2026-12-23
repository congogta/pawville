/* Jo, the neighborhood pet sitter */
;(()=>{
  const ink='#492d2d', skin='#f4ad77', shade='#df7554', hair='#91462f', mocha='#612d28', cream='#fff6dc', mint='#3dd0b3', teal='#1c9088', gold='#ffcd39'
  const cache=new Map()
  window.drawSitter=function(c,t=0,action='normal'){
    const breathe=Math.sin(t*3.1), wave=action==='wave'
    const pos=(x,y,a=0,s=1)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(s,s)}
    const end=()=>c.restore()
    function p(d,f,w=0,col=ink){
      let a=cache.get(d)
      if(!a){a=new Path2D(d);cache.set(d,a)}
      if(f){c.fillStyle=f;c.fill(a)}
      if(w){c.lineWidth=w;c.strokeStyle=col;c.stroke(a)}
    }
    function l(d,col=ink,w=2){p(d,null,w,col)}
    function e(x,y,w,h,f,z=0,col=ink,r=0){
      c.beginPath();c.ellipse(x,y,w,h,r,0,2*Math.PI)
      c.fillStyle=f;c.fill()
      if(z){c.lineWidth=z;c.strokeStyle=col;c.stroke()}
    }
    function paw(x,y,z){
      pos(x,y,.13,z)
      p('M-6 4Q-6 2 -2 -2Q0 -4 2 -2Q6 2 6 4C6 8 2 6 0 6C-2 6 -6 8 -6 4Z',mocha)
      for(let s of [-1,1]){
        e(s*7,-2,1.7,2.4,mocha,0,ink,s*.48)
        e(s*2.5,-6,1.9,2.5,mocha,0,ink,s*.12)
      }
      end()
    }
    pos(0,-150)
    c.lineJoin=c.lineCap='round'
    for(const side of [-1,1]){
      pos(side*11,129)
      p('M-7 -15L7 -15L6 9L-6 9Z','#4b78a3',2.9)
      p('M-6 -9L5 -9L5 -4L-5 -2Z','#305581')
      l('M-5 3L5 3','#9bcde7',3.6)
      p('M-7 7Q-2 9 3 7Q14 7 14 17L-8 17Z','#ff875f',2.7)
      l('M1 10H6',cream,2)
      p('M-8 15Q2 16 14 15Q16 20 10 20L-7 20Q-10 20 -8 15Z',cream,2.2)
      end()
    }
    pos(0,breathe*.75)
    // Ponytail and ribbon
    pos(-27,25,breathe*.075)
    p('M1 -3C-34 -9 -21 31 -32 39Q-26 41 -21 38Q-22 45 -29 48Q-14 54 -5 42Q4 19 1 -3Z',hair,3.2)
    p('M-2 1Q-15 6 -14 26Q-16 39 -9 38L-16 47Q-5 44 -2 33Z',mocha)
    l('M-19 17Q-17 6 -11 5','#d47842',3.8)
    e(-4,1,7,12,mint,2.5,ink,-.55)
    end()
    // A friendly wave
    pos(18,88,wave?-.19+.22*Math.sin(t*14):.53+.025*breathe)
    p('M2 -4Q10 -5 13 8L17 -1Q15 -15 20 -11L21 -9Q21 -20 25 -18L26 -14Q31 -19 30 -12Q36 -14 32 -5Q32 0 26 4Q22 22 14 22Q3 22 -2 9Z',skin,2.8)
    p('M7 5Q12 24 23 8Q17 31 4 12Z',shade)
    l('M20 -7Q26 -6 23 0',shade,2.2)
    p('M-5 -7Q4 -11 12 0L16 7L3 15L-7 5Z',cream,2.6)
    l('M4 10L12 5','#edbb88',2.6)
    end()
    // Apron
    p('M-20 84Q-17 75 -4 74Q17 72 21 84L20 115L-21 115Z',cream,3.2)
    p('M-8 75Q-9 86 3 87Q14 86 12 74Z',shade,2.2)
    p('M-21 118L-17 95L-12 90L-15 79L-10 77L-5 89L11 89L14 77L19 80L17 92L20 96L23 119Q6 124 -21 118Z',mint,3.1)
    p('M-16 98L-7 97Q-12 114 18 115Q3 121 -19 117Z',teal)
    l('M-16 116Q0 120 19 117','#a6fff0',2)
    e(10,97,7.8,7.8,gold,2.1)
    paw(10,97,.66)
    // Treat pouch
    pos(-13,109,-.16)
    p('M-4 -6L1 -15Q0 -20 4 -19Q7 -19 7 -16Q12 -18 12 -14Q12 -10 7 -11L4 -4Z','#ffdd97',2.2)
    p('M-11 -5Q-3 -2 9 -5Q12 10 6 11L-6 11Q-13 11 -11 -5Z','#ff8155',2.5)
    l('M-8 0Q0 2 6 0','#bf4c3e',2)
    e(1,5,2.5,2.5,gold,1.5)
    end()
    p('M-19 87Q-33 90 -32 104Q-27 114 -16 107Q-9 109 -5 104Q-1 98 -7 96Q-7 91 -13 94Q-16 95 -17 98L-21 99L-17 91Z',skin,2.9)
    l('M-29 105Q-25 110 -16 105',shade,2.5)
    l('M-13 99L-7 96',shade,1.9)
    p('M-12 80Q-26 73 -32 91L-33 96L-19 100L-11 89Z',cream,2.8)
    l('M-29 92L-19 95','#edbb88',2.6)
    // Face and side-swept bangs
    pos(0,70,breathe*.025-(wave?.075:.025))
    c.translate(0,-70)
    p('M-31 55Q-49 19 -15 7C6 -1 36 8 36 36L33 54Q29 73 -7 73Z',hair,3)
    e(33,56,6,7,skin,2.8)
    p('M-29 53Q-30 18 3 18Q34 17 34 54Q36 76 5 77Q-26 77 -29 53Z',skin,3.15)
    p('M-27 55L-23 25L21 18L32 46Q24 43 16 33Q5 48 -16 48L-23 58Z',shade)
    p('M-24 62Q0 82 29 65Q22 77 -3 75Q-19 73 -24 62Z',shade)
    p('M-24 52C-35 43 -42 61 -29 64Q-24 65 -22 61',skin,2.75)
    l('M-31 55Q-29 52 -26 57',shade,2.5)
    e(-30,64,3.2,3.2,gold,1.8)
    p('M-30 50C-49 25 -24 0 1 5Q33 0 37 33L34 47Q21 40 16 27Q11 41 -7 42L-3 36Q-11 43 -19 43L-23 54Z',hair,3.1)
    p('M-33 40Q-24 43 -15 33Q-10 35 5 25L0 34Q13 31 16 19Q17 30 34 39L33 44Q18 34 16 24Q8 40 -4 40L0 33Q-12 42 -20 42L-24 51L-29 48Z',mocha)
    p('M-24 26Q-15 10 9 12L4 16L14 15Q2 23 -5 23L-1 19Q-14 20 -24 26Z','#db7845')
    e(-26,29,2.6,2.1,'#da7549')
    l('M25 19L30 29',mint,4)
    l('M21 23L26 32',gold,3)
    for(let side of [-1,1]){
      pos(side<0?-9:21,53)
      e(side*5,7.7,6.5,3.2,'#fc8071')
      e(side*4,7,1.2,.8,'#ffe4bc')
      l('M-4 -8Q0 -10 4 -8',mocha,2.1)
      if((t%4.2)>4.05)l('M-4 1Q0 4 4 1',ink,2.8)
      else{
        l(side<0?'M-3 -3L-6 -5':'M3 -3L6 -5',ink,2.1)
        e(0,0,4.6,6.2,'#36232a')
        e(.3,3,3,1.8,'#98583a')
        e(-1,-2.4,1.7,2,'#fff')
        e(1.6,2.5,1,.95,cream)
      }
      end()
    }
    e(6,58,2.1,1.5,shade)
    e(6,57.5,1.4,.72,'#fff1c1')
    p('M0 63Q6 64 12 63Q6 76 0 63Z','#49272e',2.2)
    p('M3 66Q6 64 9 66Q6 70 3 66Z','#ff9295')
    end();end();end()
  }
})();
