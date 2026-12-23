// Colors for dress-up. Skin: base, shade, blush, highlight. Hair: base, dark, streak.
const skinTones=[
 ['#ffdcbc','#f0a98a','#ff9c94','#fff4dc'],['#ffc18b','#e9855a','#ff8377','#fff0b9'],['#eeb27c','#cf7f50','#f77f6c','#ffe6b4'],
 ['#d08a55','#ab5a3a','#f47a68','#ffdb9c'],['#a5673f','#7a4130','#ec7260','#f7c48a'],['#7b4a33','#543028','#d9655a','#dda277']
];
const hairTones=[
 ['#3a3038','#251e28','#6b5a68'],['#5f3a2a','#40261f','#94613f'],['#a5602f','#7a3f22','#d99550'],['#e2673a','#ab4128','#ffa35c'],['#f0bd52','#c98a2b','#ffe696'],
 ['#c9ccd8','#9a9eb0','#f4f5fa'],['#ff86b8','#d2558e','#ffc2dd'],['#9d75ec','#6f4bc0','#cbb0ff'],['#41a8ee','#2577bb','#9bdcff'],['#5fc873','#379450','#b2f0a8']
];
const tone=c=>/^#[0-9a-f]{6}$/i.test(c||'')?[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)):null;
// The closest of our colors to a color from an older save, or -1.
function nearest(list,color){
 const a=tone(color);if(!a)return -1;
 const gap=list.map(c=>tone(c).reduce((sum,v,i)=>sum+(v-a[i])**2,0));return gap.indexOf(Math.min(...gap))
}
const tidyLook=(look,owned)=>{
 const pick=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:-1;
 return {skin:pick(look.skin,skinTones.length-1),hair:pick(look.hair,hairTones.length-1),cut:pick(look.cut,4),hat:look.hat==='none'||owned.includes(look.hat)?look.hat:''}
};
/* Hand-drawn neighborhood kids. Local coordinates are in screen pixels, with (0,0) at the feet. */
;(() => {
  const paths = new Map()
  const ink = '#492d2d', eye = '#36232a', cream = '#fff9df', denim = '#4586b2', navy = '#355981'
  const red = '#ff5652', deepRed = '#d52f42', honey = '#ffce45', amber = '#ef9026', lilac = '#bf90f9'
  const skins = [
    ['#ffc18b','#e9855a','#ff8377','#fff0b9'],
    ['#a95e45','#783839','#f87e70','#ffd794'],
    ['#f6b580','#dd7352','#f5796a','#fff1ba'],
    ['#ffcb99','#ee8864','#fe8777','#fff2c9'],
    ['#d78b59','#b55b43','#fc8070','#ffde98']
  ]
  const hairColors = [
    ['#844128','#5a2b27','#bb6b35'],
    ['#43283e','#301f32','#774360'],
    ['#423039','#2f232c','#74505a'],
    ['#ea7143','#ac4436','#ffac59'],
    ['#36304a','#28223b','#605c83']
  ]
  const shirts = [
    [honey,amber,cream], [lilac,'#8959ce','#f4d7ff'], ['#58debc','#218b8c','#e6ffcc'],[cream,'#ffb674','#fffdf6'],['#ff8874','#d84f55','#ffd796']
  ]
  const shoes = [[red,deepRed],['#ff9fbb','#c95182'],['#4883c0','#335785'],['#c48042','#99482a'],['#59cbb9','#207982']]
  const rad = Math.PI / 180
  // Shirt, shade, highlight, contrast fabric, trim and short sleeves.
  const wardrobe = [null,
    ['#31c9da','#1385ad','#d1ffff','#245681','#173864',true],
    ['#ff9168','#e54a43','#ffde99','#496ec4','#384586',true],
    ['#a88afa','#7754c5','#e9dcff','#ff83be','#c14c8f',false],
    ['#64d979','#249563','#dff77b','#216e70','#204759',false],
    ['#fa6587','#b83165','#ffccaf','#ffcf46','#dc7529',true],
    ['#3977c8','#2b4993','#91dbff','#f39e34','#aa5136',false],
    ['#ffc535','#e1742d','#fff7af','#9d59b3','#713f9b',true],
    ['#53658e','#303b6c','#99b6ec','#4ae0ae','#208583',false]
  ]
  window.drawKid = function (g, style=0, t=0, speed=0, facing=1, action='normal', outfit=0, look=null) {
    const s = Math.max(0, style | 0) % skins.length
    const [skin, shade, blush, light] = skinTones[look?.skin] || skins[s]
    const [hair, darkHair, streak] = hairTones[look?.hair] || hairColors[s]
    // The haircut can come from a different kid. Hats replace the cap or beanie that came with it.
    const h = look?.cut >= 0 ? look.cut % 5 : s, top = look?.hat || ''
    const change = wardrobe[outfit]
    const [shirt, seam, shine, contrast, trim, shortSleeves] = change || shirts[s]
    const [shoe, suede] = change ? [contrast,trim] : shoes[s]
    const wave = action==='wave', cheer = action==='cheer', dance=action==='dance', love=action==='love'
    const beat = Math.sin(t*10.2), breath=Math.sin(t*3.35 + s)
    const step = Math.sin(t*13.8)*speed, stridePhase = Math.cos(t*13.8)*speed
    const hop = cheer ? -Math.abs(Math.sin(t*6))*13 : 0
    const bob = -Math.abs(step)*2.6 + .68*breath + hop - (dance?Math.abs(beat)*2.2:0)
    const lean = dance?beat*7:0
    function paint(p,c,w,col) {
      if(c) {g.fillStyle=c; g.fill(p)}
      if(w) {g.strokeStyle=col; g.lineWidth=w;g.stroke(p)}
    }
    function path(d,c,w=0,col=ink) {
      let p=paths.get(d)
      if(!p) paths.set(d,p=new Path2D(d))
      paint(p,c,w,col)
    }
    function oval(x,y,a,b,c,w=0,col=ink,rot=0) {
      g.beginPath(); g.ellipse(x,y,a,b,rot,0,Math.PI*2)
      if(c){g.fillStyle=c;g.fill()}
      if(w){g.strokeStyle=col;g.lineWidth=w;g.stroke()}
    }
    function line(d,col=ink,w=2){path(d,null,w,col)}
    function pos(x,y,r=0,z=1,h=z){g.save();g.translate(x,y);if(r)g.rotate(rad*r);g.scale(z,h)}
    function end(){g.restore()}
    function paw(x,y,a,z,c) {
      pos(x,y,a,z)
      path('M-6 3C-6 1 -2 -3 0 -3C2 -3 6 1 6 3C6 8 1 5 0 5C-1 5 -6 8 -6 3Z',c)
      oval(-7.5,-2,1.8,2.45,c,0,ink,-.5)
      oval(-2.8,-6,2,2.6,c,0,ink,-.24)
      oval(2.8,-6,2,2.6,c,0,ink,.24)
      oval(7.5,-2,1.8,2.45,c,0,ink,.5)
      end()
    }
    function star(x,y,r,z,c) {
      pos(x,y,r,z)
      path('M-1 -5 Q0 -7 1 -5 L2 -2 5 -2Q7 -2 5 0 L3 2 3.6 5Q4 7 2 6 L0 4 -3 6Q-5 7 -4 4 L-3 2 -6 0Q-8 -2 -5 -2 L-2 -2Z',c)
      end()
    }
    function heart(x,y,r,z,c,w=0) {
      pos(x,y,r,z)
      path('M0 -2 C-5 -10 -13 -3 -7 3 L-1 8 Q0 9 1 8 L7 3 C13 -3 5 -10 0 -2 Z',c,w)
      end()
    }
    // Legs and sneakers
    function leg(side) {
      const stride=(dance ? beat:step)*side
      const lift = dance ? 6*Math.max(0,Math.cos(t*10.2)*side) : 6*Math.max(0,stridePhase*side)
      pos(side*(10-8*speed)+stride*7*speed,109+hop-(dance?1.5:0)+Math.max(stride,0)*speed*3,-(stride*(dance?28:38)+side*(cheer?18:0)))
      path('M-6 -2 L-5 13Q0 17 5 13 L6 -2Z',skin,2.7)
      path('M-5 2L5 3L5 7L-5 6Z',shade)
      pos(0,-lift,(dance?11:stride>0?28:6)*stride + lift*2.2)
      path('M-5.8 9L-6 15L6 15L6 9Q0 10 -5.8 9Z',cream,1.4)
      path('M-7 14 Q-1 13 3 13 Q12 12 13 20 L13 21 Q12 24 7 24 L-5 24 Q-10 24 -7 14 Z',shoe,2.7)
      path('M-6 15 L-1 15L0 19 L-6.5 19Z',suede)
      line('M 0 15 L 4 15',cream,2)
      path('M4 20Q6 16 10 17 Q12 17 12 20Z',cream)
      path('M-8 19Q0 20 13 19Q15 24 10 24L-6 24Q-9 24 -8 19Z',cream,2)
      end();end()
    }
    // Arm origin at shoulder. The far arm extends past the cheek when waving.
    function arm(side) {
      const raised = wave && side>0
      const angle = raised ? -119+Math.sin(t*16)*16 : cheer ? -side*121 :
        dance ? -side*64+beat*45 : love ? -side*45 : -side*(22+breath*3-11*speed)+step*side*52
      pos(side*(raised||cheer?20:16-6*speed),87,angle,side,1)
      const short=change ? shortSleeves : s===2||s===3
      if(short) path('M-5 8 L-5 21 Q-7 29 1 29 Q7 28 5 19 L5 8Z',skin,2.8)
      else path('M-5 19 Q-8 27 -3 29 Q4 32 6 26 Q8 20 4 19Z',skin,2.8)
      path('M-4.8 22 Q-5.7 28 .5 28 Q4 28 5.1 24Q0 27 -4.8 22Z',shade)
      if(short) {
        path('M-6 3 Q-5 -7 2 -6 Q9 -5 8 11 Q2 14 -6 11Z',shirt,2.75)
        line('M-4 9 Q1 10 6 8',seam,2)
      }else{
        path('M-7 4Q-7 -6 1 -6 Q8 -5 8 8 L8 14 Q10 17 6 20 L6 22 Q0 24 -6 22 L-6 19Q-8 16 -7 13 Z',shirt,2.8)
        path('M-5 3Q-1 6 -2 13Q-1 17 6 17Q5 19 -5 18Z',seam)
        line('M-5 19 Q0 20 6 19',ink,1.9)
        line('M4 5 L5 10',shine,2.7)
      }
      end()
    }
    function freshClothes() {
      // Outfits move with the same torso and sleeves as the original art.
      if (s===1) {
        path('M-15 80Q0 76 14 79L22 112Q16 117 11 114Q6 119 0 116Q-6 119 -11 116Q-18 118 -21 113Z',contrast,3)
        line('M-17 110 Q0 116 18 109',shine,2.5)
      } else {
        path('M-16 99 L16 99 L18 112Q13 117 2 114 L0 110 L-2 115Q-12 117 -17 113Z',contrast,3)
        path('M-15 100L15 100L16 109Q9 106 -14 110Z',trim)
        line('M-14 112 L-6 113 M5 112 L15 111',shine,1.6)
      }
      path('M-15 81Q-5 76 14 80L18 96Q21 103 17 106Q2 109 -16 107Q-21 106 -18 98Z',shirt,3.2)
      path('M-14 83L-6 85Q-11 96 -8 101Q1 104 17 101L16 105Q-16 108 -17 104Z',seam)
      switch(outfit){
        case 1: // Sailor stripes and knotted scarf
          line('M-14 89Q1 93 14 89 M-15 96Q0 100 16 96 M-15 103Q1 107 16 103',cream,3.6)
          path('M-13 80L2 86L15 80L9 89L4 91L7 100L1 97L-1 90Z',red,1.9)
          break
        case 2: // Overalls
          path('M-11 80L-6 80L-5 90L9 90L10 80L15 80L14 94L18 104Q5 108 -17 106L-12 93Z',contrast,2)
          oval(-8,91,2,2,honey,1.1);oval(12,91,2,2,honey,1.1)
          path('M-4 95H9V100Q2 106 -4 100Z',trim,1.5)
          line('M-2 96L7 96',shine,1.6)
          break
        case 3: // Heart hoodie
          path('M-16 82Q-13 92 0 87Q14 92 16 81L1 83Z',contrast,2.1)
          line('M-9 88L-10 96M11 88L13 96',cream,2.1)
          heart(2,96,0,.91,cream);heart(2,96,0,.62,contrast)
          break
        case 4: // Varsity jacket
          path('M-13 81Q2 86 14 81L6 90L-3 90Z',contrast,1.75)
          line('M1 87V105 M-15 102Q0 106 16 102',cream,2.8)
          for(let i=0;i<3;i++)oval(1,89+i*6,1.5,1.5,trim)
          star(10,93,6,.71,honey)
          break
        case 5: // Two-tone daisy tee
          path('M-16 99Q-9 94 1 100T17 98L16 104Q1 108 -16 105Z',contrast)
          pos(3,92,-9)
          for(let i=0;i<6;i++){g.rotate(Math.PI/3);oval(0,-5.5,3,4,cream)}
          oval(0,0,3.8,3.8,honey,1.2);end()
          break
        case 6: // Quilted vest
          path('M-14 81Q-10 86 1 85Q13 86 14 81L13 90L18 102Q16 108 1 105Q-12 108 -17 104L-12 91Z',contrast,2)
          line('M-12 91Q1 94 13 91M-14 98Q2 102 15 98',trim,2.1)
          line('M1 86V105',cream,3.2)
          oval(1,90,2.4,3,shine,1.4)
          break
        case 7: // Paw print sports jersey
          line('M-13 83L-5 88M15 83L10 88 M-15 103Q1 106 16 103',cream,3.4)
          paw(2,94,-8,1.05,trim)
          break
        case 8: // Mountain pullover
          path('M-16 102L-6 89L0 95L8 86L17 101Q6 106 -16 102Z',contrast)
          path('M1 94L8 86L13 95L8 93L6 95Z',cream)
          oval(-9,85,3.4,3.4,honey)
          break
      }
    }
    function torso() {
      if(change)return freshClothes()
      if (s!==1) {
        path('M-16 99 L16 99 L18 112Q13 117 2 114 L0 110 L-2 115Q-12 117 -17 113Z',s===2?'#c98656':s===3?'#248570':denim,3)
        path('M-15 100L15 100L16 109Q9 106 -14 110Z',s===2?'#935138':s===3?'#155961':navy)
        line('M-14 112 L-6 113 M5 112 L15 111',s===2?'#f4bd73':s===3?'#64d3a2':'#83d1df',1.5)
      }
      if(s===0) {
        // Canvas backpack and rolled pocket
        pos(-5,0)
        path('M-15 80Q-31 76 -31 91L-31 101Q-31 108 -18 106L-10 100Z','#2f9990',3)
        path('M-30 91Q-37 91 -34 103Q-31 107 -24 104L-25 92Z','#51c7b6',2.6)
        line('M-33 96 L-27 96',ink,1.8)
        line('M-28 85 L-29 88','#b7ffe7',2.4)
        end()
      }
      if(s===1) {
        path('M-15 80Q-1 77 14 79Q20 103 23 112Q16 116 11 114Q7 119 1 116Q-5 119 -10 116Q-18 118 -21 113Q-15 94 -15 80Z',shirt,3.1)
        path('M-14 84 L-6 87 L-6 96 Q-6 105 -11 111L-11 114 L-19 112Z',seam)
        line('M-18 110 Q-4 115 20 109',shine,3.1)
        path('M-14 94Q-2 98 16 94L17 100 Q2 103 -15 99Z','#fff3ac',2)
        heart(5,91,0,.48,'#ff619c')
      }else{
        path('M-15 81 Q-5 76 14 80 L18 96 Q21 103 17 106 Q2 109 -16 107 Q-21 106 -18 98Z',shirt,3.2)
        path('M-14 83L-5 85Q-10 93 -8 101Q-1 104 17 101L16 105Q-16 108 -17 104Z',seam)
        if(s===0) {
          path('M-14 80L-10 82L-12 93L-16 92Z','#3ca89f',2)
          path('M-8 101L-4 96 L10 96L14 101Q6 104 -8 101Z',amber)
          line('M-7 101L-3 97 M10 97L14 101','#ba6429',1.55)
          path('M-14 80Q-3 90 5 88 Q13 88 17 81 L13 78Z',amber,2.1)
          line('M0 88 L-1 94 M9 88 L10 93',ink,2.9)
          line('M0 88 L-1 93 M9 88 L10 92',cream,1.7)
        } else if(s===3) {
          path('M-17 102 Q-11 98 -8 91 L-11 81 L-6 80 L-3 89L10 89L12 80L16 81 L15 90L19 101 L18 107 Q4 104 -17 109Z','#43b895',2.2)
          oval(-5,91,2,2,honey,1.2);oval(12,91,2,2,honey,1.2)
          path('M-2 95L10 95 Q11 103 4 103 Q-3 103 -2 95Z','#258977',1.75)
        } else if(s===2) {
          star(4,94,8,1.16,cream)
          star(4,94,8,.75,honey)
        } else {
          line('M-14 99Q4 103 17 98',cream,4)
          path('M-15 82 Q4 95 14 81 L9 78 L-12 79Z',seam,2)
          line('M3 88 L1 94 M10 87L10 93',cream,2)
        }
      }
    }
    function puff(x,y,side) {
      pos(x,y,side*breath*3,side,1)
      path('M-16 -1 Q-20 -10 -11 -12 Q-6 -20 1 -16 Q9 -20 14 -12 Q22 -10 19 0Q24 7 16 12 Q13 20 3 16 Q-3 21 -9 15 Q-17 15 -16 7 Q-22 2 -16 -1Z',hair,3)
      path('M-11 1 Q-5 11 4 6 Q13 12 18 2Q19 8 14 10 Q10 17 3 14Q-4 18 -8 13 Q-15 12 -14 6Z',darkHair)
      path('M-10 -6Q-7 -16 1 -11Q9 -15 12 -6Q5 -8 3 -6Q0 -10 -3 -7Q-7 -8 -10 -6Z',streak)
      oval(13,-2,2,1.6,streak)
      end()
    }
    function cap() {
      path('M-38 36 Q-40 15 -23 6 Q-14 0 -1 2 Q20 0 31 17 Q37 26 35 34 L31 40 Q12 30 -7 38 Q-28 40 -34 43Q-39 43 -38 36Z',change?shirt:red,3.3)
      path('M-36 39Q-39 15 -15 5Q-27 16 -24 33L-4 29L30 28L32 35Q15 35 -7 40Q-15 42 -36 39Z',change?seam:deepRed)
      path('M-14 9Q0 -1 15 7 Q23 12 26 20Q13 12 4 13 Q-7 16 -16 23Q-15 15 -9 9Z',change?shine:'#ff7370')
      line('M-14 31Q-14 12 -5 4M25 28Q23 11 6 4',change?seam:'#bb3537',1.7)
      line('M-33 27Q-31 19 -26 15',change?shine:'#ff9690',3.3)
      oval(-22.5,12,2.1,1.6,change?shine:'#ffa680')
      oval(-1,2,5.1,2.4,change?seam:deepRed,2.4)
      oval(-21,25,2.1,2.1,change?seam:'#b23235')
      paw(6,19,-7,1.01,cream)
      // Curved cap bill
      path('M-18 36 Q-4 27 23 27 Q41 26 48 35 Q52 41 42 43 L31 43Q16 36 -14 41Q-20 41 -18 36Z',change?trim:'#a42d36',3.1)
      path('M-17 36Q-3 27 22 27Q42 27 48 35Q42 33 21 34Q5 34 -17 39Z',change?shirt:red,2.15)
      line('M-8 34 Q8 29 22 30',change?shine:'#ff9980',2)
    }
    function hat() {
      path('M-37 36Q-40 14 -21 7Q7 -5 26 12Q35 18 36 35Z',change?shirt:'#469ed3',3.3)
      path('M-35 30Q-36 15 -15 8Q-23 17 -19 27Z',change?seam:'#3365a8')
      line('M-20 18Q-9 7 12 11',change?shine:'#92dfff',4)
      line('M-24 26Q-24 12 -10 6 M-7 23 Q-6 11 -2 6 M16 24 Q16 12 10 7',change?seam:'#25649d',2)
      path('M-39 34Q-39 30 -33 29 Q9 19 34 27 Q40 28 40 36Q41 42 36 42 Q3 36 -34 46 Q-41 48 -39 34Z',change?contrast:'#60c7ea',3)
      path('M-37 34Q-32 30 -22 30 L-21 42 L-36 44Z',change?trim:'#3b8aba')
      line('M-31 35L-30 41M-24 33L-23 40M-17 32L-16 38M-9 31L-8 37M0 29L1 36M9 29L10 35 M32 30L33 37',change?trim:'#2c83a4',2.3)
      path('M15 28 Q16 25 26 27 L27 38L15 37Z',cream,2)
      star(21,32,10,.59,'#ed823c')
    }
    function beforeFace(){
      if(h===1){
        puff(-31,20,-1);puff(29,18,1)
        oval(-27,28,8.5,12,honey,2.5,ink,-.6)
        oval(24,21,10,8,honey,2.5)
      }
      if(h===3){
        path('M-34 31 Q-39 57 -45 66 Q-39 68 -36 66 Q-36 74 -41 76 Q-31 83 -23 78 Q-19 87 -3 83 Q29 88 41 74 Q35 70 35 62 Q38 65 43 63 Q39 58 37 29Z',darkHair,3)
      }
      path('M-35 57Q-46 25 -24 13Q-7 0 16 10Q38 17 36 49L33 62Q27 78 -6 76Q-27 75 -35 57Z',hair,3.2)
      path('M-34 51L-30 32 Q-27 53 2 56L3 74Q-25 75 -34 51Z',darkHair)
    }
    function face(){
      oval(33.8,59,7.3,7.8,shade,2.7)
      path('M-30 56 Q-31 28 -3 28 Q30 25 34 42Q38 52 36 60 Q36 72 25 77Q14 83 -6 80 Q-30 78 -30 56Z',skin,3.2)
      path('M-27 49 L-18 34 Q7 24 30 36 L34 48 Q30 48 25 43 Q16 48 4 47 L5 44 Q0 48 -14 49 Q-14 58 -23 60 Q-24 68 -17 73 Q-25 71 -28 62Z',shade)
      path('M-26 64Q-19 77 4 77Q23 78 32 69Q24 81 1 79Q-21 78 -26 64Z',shade)
      path('M-24 54C-33 46 -43 57 -35 66Q-29 71 -23 65L-21 59Z',skin)
      line('M-24 54C-33 46 -43 57 -35 66Q-29 71 -23 65',ink,2.8)
      line('M-33 60Q-30 56 -27 61',shade,2.9)
      if(s===1)oval(-31,67,2.8,2.8,honey,1.6)
      const blink = (t*1.04+s*.88)%4.1>3.95
      const happy = cheer || love || dance
      for (const side of [-1,1]){
        const x = side<0?-8:23
        pos(x,56.5,side*1.8,side,1)
        oval(5,7.8,6.9,3.3,blush)
        oval(3,7.1,1.2,.75,light)
        if(s===3) {
          oval(-2,7,.95,.95,darkHair);oval(1,9,1,1,darkHair);oval(4,7,1,1,darkHair)
        }
        if(blink||happy){
          line(happy?'M-4 1 Q0 -6 4 1':'M-4 0 Q0 3 4 0',eye,3)
        }else{
          if (s===1||s===3)line('M3 -3Q6 -3 6.5 -5.5',eye,2.1)
          oval(0,-.5,4.85,6.75,eye)
          oval(0,2.8,3.2,2.35,s===4?'#836fb4':'#955034')
          oval(0,0,3.6,4.5,eye)
          oval(-side*1.3,-3.2,1.85,2.15,'#fff')
          oval(side*1.7,2.7,1.1,1.05,cream)
        }
        line('M-4 -9Q0 -11 3 -9',darkHair,2.35)
        end()
      }
      if(s===2){
        oval(-8,56,11,10,0,3,eye)
        oval(23,56,10,10,0,3,eye)
        line('M3 55Q8 53 13 55M-19 54L-29 52',eye,2.8)
        line('M-16 54L-13 50 M16 54L18 51','#fff9',2)
      }
      oval(8,61,2.3,1.8,shade)
      oval(8,60.3,1.6,.84,light)
      if (happy||wave||s===0) {
        pos(8,67,0,happy?1.2:1,happy?1.3:1)
        path('M-5 -1 Q0 0 5 -1 Q4 5 0 5 Q-4 5 -5 -1Z',eye,1.85,eye)
        path('M-3 2Q0 .1 3 2 Q0 6 -3 2Z','#ff8a8e')
        end()
      }else line('M2 67Q8 73 13 66',ink,2.5)
    }
    function bangs(){
      if(h===0 || h===4){
        path('M-36 35 Q-40 46 -35 53 L-32 49Q-31 57 -24 58 L-24 49Q-21 52 -18 52 Q-19 45 -13 41Q-9 46 -4 46L-5 40 Q3 45 13 43L10 38Q21 43 25 40L24 37L35 44L32 31L0 23Z',hair,2.75)
        path('M-31 44Q-28 41 -24 42 L-27 47Z M-20 43 L-13 38 L-19 39Z M0 39 L8 38 L7 41Z',streak)
        if(top){}else if(h===0)cap();else hat()
      }else if(h===1){
        path('M-36 52Q-43 32 -31 24Q-32 12 -17 12Q-8 1 4 6Q17 2 22 12Q36 10 36 24Q45 34 35 47 Q28 48 25 38 Q15 42 13 33 Q11 41 -3 40 Q-10 50 -17 44 Q-17 54 -27 53 Z',hair,3)
        path('M-33 44Q-23 50 -18 35 Q-11 42 -5 35 Q4 36 12 27Q19 37 27 31Q27 43 37 39Q34 50 26 36 Q18 41 13 31 Q8 40 -4 38 Q-10 48 -19 41Q-20 54 -34 50Z',darkHair)
        path('M-27 27Q-27 16 -16 18Q-10 10 -2 14 Q7 10 14 17 Q6 16 3 20Q-2 16 -9 21 Q-14 19 -18 25Q-21 23 -27 27Z',streak)
        oval(-29,32,3,2.5,streak)
        oval(19,20,3.5,2,streak,0,ink,.35)
        pos(-28,23,-26)
        path('M0 -3 Q-13 -14 -13 -4 Q-15 11 -8 8L0 3Q14 14 13 3 Q15 -13 6 -8Z',change?shirt:'#ff86b2',2.5)
        line('M-8 -1L6 1',change?seam:'#d34272',2)
        oval(0,0,4.6,5.4,honey,2)
        end()
      }else if(h===2){
        path('M-32 53Q-40 48 -37 37L-42 39Q-41 28 -31 22 Q-35 19 -35 15Q-25 19 -18 10Q-10 2 -2 5L-5 1Q7 -1 13 7Q15 3 21 3 L19 9Q36 11 37 28L42 25Q44 38 35 42L27 32Q24 40 11 41L13 35Q3 44 -12 42 L-9 37 Q-17 45 -22 44 L-25 54Z',hair,3.1)
        path('M-34 46Q-29 45 -27 32Q-21 34 -14 28 L-15 32Q-6 32 5 25L1 31Q14 31 20 25L19 29Q24 29 28 24L37 36L35 40L26 30Q25 36 14 39L17 32Q7 40 -9 40L-6 34Q-16 41 -23 42L-26 51L-31 50Z',darkHair)
        path('M-24 25Q-21 19 -13 16Q-16 17 -16 20Q-3 9 9 13Q4 15 5 17Q13 14 22 18Q7 18 0 23L-2 20L-11 25L-12 22Z',streak)
        oval(-28,28,2,1.8,streak)
      }else{
        path('M-32 53 Q-47 24 -25 13 Q-14 2 3 6 Q17 2 28 12 Q41 21 36 47 Q19 43 17 26 Q14 41 1 43 L3 39 Q-5 46 -18 44 Q-21 51 -25 54Z',hair,3)
        path('M-35 42Q-26 41 -23 30L-24 36 Q-10 37 2 30L1 34Q11 31 17 21 Q24 37 36 39L35 44Q20 41 17 23 Q15 36 4 40L6 36Q-6 43 -19 42 Q-21 49 -26 52L-32 51Z',darkHair)
        path('M-27 27Q-23 13 -7 13L-9 16Q0 10 11 13Q2 15 -2 22L-8 20 L-17 26 L-18 22Z',streak)
        oval(-30,31,3,1.6,streak,0,ink,-.8)
        pos(-23,32,-5)
        for(let i=0;i<5;i++){g.rotate(2*Math.PI/5);oval(0,-6.8,5.2,5.5,change?shirt:cream,1.8,ink)}
        oval(0,0,6,6,honey,2.5)
        end()
      }
    }
    g.save()
    g.lineJoin=g.lineCap='round'
    g.scale(facing<0?-1:1,1)
    g.translate(0,-134)
    leg(1);leg(-1)
    pos(0,bob)
    pos(lean*.55,0)
    arm(1);torso();arm(-1)
    end()
    pos(lean,75,breath*1.5 + 2*step + (love?-8:0) + (dance?beat*8:0))
    g.translate(0,-75)
    beforeFace();face();bangs();if(top&&top!=='none')drawHat(g,top,t)
    end()
    end()
    if(love){
      for(let i=0;i<3;i++){
        const f=(t*1.2 + i/3)%1
        const a=i===1?-1:1
        heart(a*(41+f*12),43-71*f,18*a,Math.sin(Math.PI*f)*1.2,'#ff5877',2.5)
      }
    }
    g.restore()
  }
})();
