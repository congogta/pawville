// Neighborhood facades. The front step is anchored on the ground at (0, 0).
(() => {
'use strict'
const houses = [
    // roofing, eave, wall, base trim, door, shutters, blooms
    ['#FC7155','#FF9B71','#D94A46','#AF4240','#FFF2BE','#F5D698','#E6A054','#58D6C4','#209992','#228B86','#FF6573','#FFB84B'],
    ['#50C7CE','#95EBDD','#268EA2','#247388','#FFD79D','#F4AC7B','#DF8560','#FF8368','#CC4C4C','#87DFD8','#FF5979','#FFEA67'],
    ['#8476CF','#B7A3F6','#6858AD','#51457D','#FFEADE','#F9C4BF','#E69191','#FC8E63','#D65055','#A38BE6','#FA588B','#FFC947'],
    ['#5B9ADB','#97D9FF','#456DBC','#37548B','#FFF2CB','#FFDFB0','#EAB06C','#51C5BC','#278989','#FFC85D','#FF6869','#FFCA48'],
    ['#F4574B','#FF9C86','#C9392F','#93302B','#FFFDF4','#F1E3CF','#D9A98A','#4AA0F5','#2469B8','#58D6C4','#FF6573','#FFD45D'],
    ['#FFB72E','#FFE08A','#E08A1C','#A85F1C','#FFF6DA','#F6DDA8','#E39B5C','#4A90F0','#274A86','#FF7A59','#FF6573','#58D6C4'],
    ['#8A6FC0','#BBA3EA','#6C529F','#503C7C','#E9584C','#C8413B','#A98A72','#FFFDF0','#C8413B','#FFFDF0','#FFC947','#FF8FB2'],
    ['#4D6FB8','#8FB4F2','#37569A','#273F78','#FFFBEF','#F0E3CF','#CDB9A6','#E8A33C','#A8661C','#5B86D6','#FF6D97','#FFD45D']
]
window.drawHouse = function(c, type=0){
  const [roof,shine,tile,under,wall,siding,foundation,door,darkDoor,shutter,bloom,bud] = houses[type] || houses[0]
  const ink='#653E36', walnut='#8E583C', trim='#FFFDF0', buff='#FFDFAB'
  c.save()
  c.lineCap='round'
  c.lineJoin='round'
  c.translate(0,-250)
  function paint(fill,line,width=2.7){
    if (fill) { c.fillStyle=fill; c.fill() }
    if (line) { c.strokeStyle=line; c.lineWidth=width; c.stroke() }
  }
  function r(x,y,w,h,rad,f,l,s){
    c.beginPath(); c.roundRect(x,y,w,h,rad); paint(f,l,s)
  }
  function e(x,y,w,h,f,l,s,rot=0){
    c.beginPath(); c.ellipse(x,y,w,h,rot,0,Math.PI*2); paint(f,l,s)
  }
  function path(shape,f,l,s=2.7){
    const p=new Path2D(shape)
    if (f) { c.fillStyle=f; c.fill(p) }
    if (l) { c.strokeStyle=l; c.lineWidth=s; c.stroke(p) }
  }
  function line(x,y,a,b,f,s=2.7){ c.beginPath(); c.moveTo(x,y); c.lineTo(a,b); paint(null,f,s) }
  function local(x,y,fn,sx=1,sy=sx){
    c.save(); c.translate(x,y); c.scale(sx,sy); fn(); c.restore()
  }
  function paw(x,y,s,fill){
    local(x,y,()=>{
      path('M-11 6Q-10 3 -7 1 Q0 -9 7 1 Q15 10 8 11 Q0 9 -8 11 Q-12 11 -11 6Z',fill)
      for (const a of [-1,1]){
        e(a*10.8,-3.5,3.2,4.5,fill,null,0,0.4*a)
        e(a*4,-9,3.3,4.4,fill,null,0,0.18*a)
      }
    },s)
  }
  function bounds(x,y,w,h,radius,fn){
    c.save(); c.beginPath(); c.roundRect(x,y,w,h,radius); c.clip(); fn(); c.restore()
  }
  function brick(x,y,f){
    r(x,y,13,6,2,f)
    r(x+7,y+8,13,6,2,f)
  }
  function bush(x,y,s=1){
    local(x,y,()=>{
      const shape='M-32 -3 Q-36 -15 -25 -17 Q-25 -25 -16 -26 Q-8 -42 4 -29 Q17 -33 21 -21 Q33 -19 30 -8 Q37 1 22 3 L-20 3Q-29 4 -32 -3Z'
      path(shape,'#4F9C59','#486041',2.5)
      path('M-29 -6 Q-34 -12 -23 -16 Q-23 -25 -15 -24 Q-8 -39 4 -27 Q17 -32 19 -19 Q27 -19 28 -13 Q24 -15 20 -12 Q14 -20 11 -13 Q6 -9 -3 -10 Q-5 -16 -10 -14 Q-17 -10 -23 -11Z','#8DCD56')
      path('M-17 -21Q-13 -25 -10 -23 Q-7 -33 2 -27Q-7 -28 -7 -20Q-13 -23 -17 -21','#E3EE85')
      e(-17,-14,3,1.9,'#C3E957',null,0,.6)
      e(8,-20,4,2.1,'#C0E957',null,0,-.6)
      e(-5,-4,3,1.4,'#6DC85A')
      e(17,-8,4,2,'#6DC85A',null,0,-.9)
    },s)
  }
  function flower(x,y,s,color){
    local(x,y,()=>{
      for (let i=0;i<5;i++) { c.rotate(2*Math.PI/5); e(0,-4,3.7,3.8,color) }
      e(0,0,3.1,3.1,color===trim?'#FFB848':'#FFF697')
    },s)
  }
  function windowbox(x,y){
    local(x,y,()=>{
      bush(-15,-9,.58); bush(14,-8,.63)
      r(-29,-11,58,15,4,'#C77041',ink,2.2)
      r(-28,-5,56,4,2,'#E89655')
      line(-18,-6,-18,3,walnut,1.6)
      line(15,-6,15,3,walnut,1.6)
      r(-32,-13,64,7,3,'#FFA964',ink,2)
      line(-28,-11,-9,-11,'#FFD185',1.6)
      for (const a of [-1,1]) {
        e(28*a,-13,4.3,8.7,'#77BF40','#4D7639',1.5,a*.72)
        e(9*a,-16,4.3,7,'#B3D951','#4D7639',1.5,a*.42)
      }
      flower(-21,-18,.86,bloom); flower(-10,-14,.77,trim); flower(0,-20,.92,bud)
      flower(13,-14,.86,bloom); flower(23,-19,.7,trim)
    })
  }
  function steps(x,y,w){
    r(x-w*.5-5,y-6,w+10,16,5,'#D79D73',ink,2.4)
    r(x-w*.5-5,y-4,w+10,9,4,'#FFDFB5',ink,2)
    r(x-w*.5,y-8,w,10,3,'#C78A60',ink,2)
    r(x-w*.5,y-12,w,9,3,'#FFF8DC',ink,2)
    line(x-w*.5+6,y-8,x-6,y-8,'#FFFFFF',3)
  }
  function glass(x,y,w,h,rad,grid=true){
    bounds(x,y,w,h,rad,()=>{
      r(x,y,w,h,rad,'#8BDEEF')
      r(x,y,w,h*.43,0,'#59BBD6')
      r(x,y,w,7,0,'#5B90B7')
      line(x+4,y+h,x+w*.68,y,'#C6F6FF',8)
      line(x+13,y+h,x+w*.68+9,y,'#C6F6FF',3.5)
      if (grid) {
        line(x+w*.5,y,x+w*.5,y+h,'#926350',6.8)
        line(x,y+h*.47,x+w,y+h*.47,'#926350',6.8)
        line(x+w*.5,y,x+w*.5,y+h,trim,4)
        line(x,y+h*.47,x+w,y+h*.47,trim,4)
      }
    })
    r(x,y,w,h,rad,null,ink,2.4)
  }
  function windowPane(x,y,w,h,withShutters=false,flowerBox=false){
    local(x,y,()=>{
      let half=w*.5
      r(-half-1,2,w+3,h+4,10,'#9955333A')
      if(withShutters) for(const a of [-1,1]) local(a*half,0,()=>{
        r(-3,4,16,h-6,3,shutter,ink,2.4)
        for(let i=11;i<h-3;i+=8) line(1,i,10,i,'#72443177',2)
        line(9,7,9,h-8,'#FFFDE665',2)
      },a,1)
      r(-half,0,w,h,8,buff,ink)
      r(-half+1.5,1.5,w-5,h-5,7,trim)
      glass(-half+6,6,w-12,h-12,4)
      r(-half-4,h-5,w+8,8,3,buff,ink,2)
      r(-half-3,h-4,w+5,3,1,trim)
      if (flowerBox) windowbox(0,h+1)
    })
  }
  function frontDoor(y,h,w=68,double=false){
    local(0,y,()=>{
      let k=w/2
      r(-k,0,w,h,[k,k,2,2],buff,ink,3)
      r(-k+1.5,1.5,w-5,h-4,[k-3,k-3,2,2],trim)
      r(-k+7,7,w-14,h-7,[k-7,k-7,1,1],darkDoor,ink,2.6)
      r(-k+10,11,w-19,h-15,[k-10,k-10,1,1],door)
      if(double){
        r(-k+11,11,w-22,28,[28,28,3,3],'#FFCF61',ink,2)
        paw(0,27,.74,ink)
        for (const a of [-1,1]) {
          glass(a*(w-19)*.25-9,42,18,30,4,false)
          r(a*(w-19)*.25-9,76,18,h-83,3,darkDoor)
          r(a*(w-19)*.25-8,78,16,h-85,3,door)
          e(a*5.5,h*.76,3.8,3.8,'#FFD750',ink,1.9)
        }
        line(0,40,0,h-3,ink,2.3)
      } else {
        for(let i=-1;i<2;i++) line(i*13,20,i*13,h-3,darkDoor,1.5)
        line(-k+12,32,-k+12,h-9,'#FFFFFF55',2.7)
        e(0,31,15,15,'#FFE297',ink,2.3)
        e(0,31,11,11,'#74CDE0',ink,1.8)
        path('M-9 31 Q-7 19 5 22 L-8 35Z','#DAF6FF')
        line(0,21,0,41,trim,2.5)
        line(-10,31,10,31,trim,2.5)
        e(k-16,h*.67+1,5.8,6.3,'#85421B88')
        e(k-16,h*.67,5.3,5.3,'#FCA133',ink,2)
        e(k-17,h*.67-1,3.2,3.2,'#FFEE67')
        r(-11,h-15,22,7,3,'#FDCE68',ink,1.7)
        line(-7,h-12,7,h-12,walnut,1.8)
      }
    })
  }
  function chimney(x,y){
    local(x,y,()=>{
      r(-18,8,36,84,3,'#F8895F',ink)
      r(6,9,10,80,1,'#D25647')
      for(let i=0;i<4;i++){
        line(-16,20+i*11,16,20+i*11,'#B44C3D',2.1)
        let d=i%2 ? -6 : 6
        line(d,20+i*11,d,30+i*11,'#B44C3D',2)
      }
      r(-22,1,44,15,4,'#D95B43',ink)
      r(-20,2.5,40,7,3,'#FFAA7A')
      line(-16,4,3,4,'#FFE8BC',2)
      r(-15,23,6,6,2,'#FFB484')
    })
  }
  function shingles(x,y,w,h,taper,rows,tileW){
    // broad eaves cast a soft, reflected shadow across the plaster
    local(x,y,()=>{
      let k=w*.5
      let a=k-taper
      const roofline='M'+(-k+3)+' '+(h-5)+' Q'+(-k)+' '+(h-6)+' '+(-k+3)+' '+(h-14)+' L'+(-a)+' 8 Q'+(-a+2)+' 2 '+(-a+8)+' 2 H'+(a-8)+' Q'+(a-2)+' 2 '+a+' 8 L'+(k-3)+' '+(h-14)+' Q'+k+' '+(h-6)+' '+(k-3)+' '+(h-5)+'Z'
      r(-k+17,h-12,w-34,28,9,'#8D512B44')
      r(-k+10,h-13,w-20,21,6,buff,ink,2.5)
      r(-k+12,h-8,w-24,11,4,trim)
      r(-k+5,h-19,w-10,23,7,under,ink)
      const shape=new Path2D(roofline)
      c.save(); c.clip(shape)
      r(-k,0,w,h,0,tile)
      let step = (h-6)/rows
      for(let i=rows;i>=1;i--){
        let b=i*step, tw=tileW*(.8+.2*i/rows)
        for(let n=-Math.ceil(k/tw)-1; n<=Math.ceil(k/tw);n++){
          let tx=n*tw+(i%2 ? -tw/2:0)
          local(tx,b,()=>{
            let p='M0 -'+(step+6)+' L0 -6 Q1 0 '+(tw*.5)+' 0 Q'+(tw-1)+' 0 '+tw+' -6 L'+tw+' -'+(step+6)+'Z'
            local(0,3.4,()=>path(p,under))
            path(p,i===1 ? shine : roof,tile,1.9)
            // glints on the lower bevel
            if (i>1) {
              path('M3 -8 Q4 -3 11 -3 L'+(tw-6)+' -4 Q6 -3 4 -13Z',shine)
              if((n+i*13)%4===0) line(tw*.35,-8,tw*.62,-8,shine,2.5)
            }
          })
        }
      }
      line(-a+3,9,-k+7,h-10,shine,4)
      c.restore()
      path(roofline,null,ink,3.1)
      r(-a-3,-1,2*a+6,13,6,roof,ink,2.6)
      line(-a+2,3,a-1,3,shine,4)
      for (let xx=-a+25;xx<a-7;xx+=31) line(xx,1,xx,10,tile,2)
    })
  }
  function wallPanel(y,h,w){
    let k=w*.5
    r(-k,y,w,h,8,wall,ink,3.3)
    for(let i=y+12;i<y+h-10;i+=15) line(-k+2,i,k-2,i,siding,2)
    r(-k-1,y+h-14,w+2,14,4,foundation,ink,2.8)
    line(-k+2,y+h-11,k-2,y+h-11,buff,3.3)
    for(let i=-k+17;i<k-7;i+=24) line(i,y+h-8,i,y+h-2,walnut,1.7)
    for (let a of [-1,1]){
      let x=a*(k-7)
      r(x-6,y,12,h-14,2,buff,walnut,2.1)
      r(x-4,y+1,6,h-17,1,trim)
    }
  }
  function medallion(x,y,s=1){
    local(x,y,()=>{
      e(0,0,20,20,buff,ink,2.7)
      e(0,-1.5,18.5,17.5,trim)
      e(0,0,15.5,15.5,'#FFC445',walnut,2)
      e(0,-1.2,14.8,13.3,'#FFDE6B')
      paw(0,1,.85,ink)
    },s)
  }
  function gable(x,y,k,h,style){
    local(x,y,()=>{
      let edge='M'+(-k)+' '+h+' L-6 4 Q0 -2 6 4 L'+k+' '+h
      local(0,11,()=>path(edge,null,ink,19))
      local(0,11,()=>path(edge,null,buff,14))
      local(0,9,()=>path(edge,null,trim,11))
      path(edge,null,ink,20)
      path(edge,null,under,14.5)
      local(0,-3,()=>path(edge,null,roof,12))
      for (const a of [-1,1]) {
        line(a*5,0,a*(k-5),h-8,shine,3.6)
        for(let i=1;i<4;i++){
          let dx=k*i/4, dy=h*i/4
          line(a*(dx-3),dy+1,a*(dx+3),dy-6,tile,2)
        }
      }
      if (style==='paw') medallion(0,h*.79+6,.94)
      if (style==='attic') {
        e(0,h*.76+7,19,19,trim,ink,2.5)
        glass(-14,h*.76-7,28,28,14)
      }
    })
  }
  function porch(x,y,w,h){
    local(x,y,()=>{
      const k=w/2
      path('M'+(-k)+' '+h+' V57 L0 4 L'+k+' 57 V'+h+'Z',wall,ink)
      for(let i=36;i<h;i+=14){
        let l=Math.min((i-5)*k/53,k)-1
        line(-l,i,l,i,siding,2.2)
      }
      for(const a of [-1,1]) {
        const xp=a*(k-6)
        r(xp-6,60,12,h-60,2,buff,walnut,2)
        r(xp-4,62,6,h-69,2,trim)
        r(xp-8,h-13,16,14,3,buff,ink,2.3)
        r(xp-8,h-18,16,7,2,trim,ink,2)
      }
    })
  }
  function lamp(x,y){
    local(x,y,()=>{
      r(-4,-6,8,21,4,ink)
      r(-6,-3,12,15,4,'#FFE460',ink,2.2)
      r(-4,-2,4,9,2,trim)
      path('M-8 -2 L0 -10 L8 -2Z','#934F38',ink,2.1)
    })
  }
  function flowersAtBase(){
    for (let a of [-1,1]){
      local(0,0,()=>{
        bush(145,234,.84); bush(121,238,.61); bush(56,240,.47)
        flower(137,224,.92,bud); flower(151,218,.7,trim)
        flower(123,229,.66,bloom)
        flower(58,235,.53,trim)
      },a,1)
    }
  }
  function cottage(){
    wallPanel(112,125,288)
    brick(-132,215,siding); brick(107,147,siding)
    chimney(-103,2)
    shingles(0,23,340,111,38,5,37)
    for(let a of [-1,1]) windowPane(a*92,153,53,59,true,true)
    porch(0,73,104,162)
    frontDoor(153,81)
    gable(0,73,63,60,'paw')
    steps(0,238,86)
    flowersAtBase()
  }
  function awning(x,y,w){
    local(x,y,()=>{
      const colors=['#FA7760',trim]
      let k=w/2, a=w/7
      r(-k+5,11,w-10,24,6,'#8E443635')
      for (let i=0;i<7;i++){
        const x=-k+i*a, u=(x+a)*.87, v=x*.87
        path('M'+x+' 16L'+v+' 0 H'+u+' L'+(x+a)+' 16 V20 A'+(a/2)+' 8 0 0 1 '+x+' 20Z',colors[i%2],ink,2)
        line(x+1,16,x+a-1,16,i%2?buff:'#DC473A',4)
      }
      r(-k*.87-2,-3,w*.87+4,6,3,'#FFB553',ink,2)
    })
  }
  function beachHome(){
    wallPanel(113,124,288)
    chimney(100,2)
    shingles(0,24,334,106,37,5,37)
    porch(-83,36,110,201)
    gable(-83,36,67,64,'attic')
    windowPane(-83,128,66,82,false,true)
    awning(-83,114,87)
    r(-136,221,105,15,3,foundation,ink,2)
    r(-137,219,106,6,2,trim,ink,2)
    windowPane(92,148,55,60,true,true)
    brick(37,210,foundation)
    frontDoor(145,89,65)
    shingles(0,109,82,26,11,1,25)
    medallion(0,119,.84)
    steps(0,238,80)
    local(45,174,()=>lamp(0,0),.71)
    flowersAtBase()
  }
  function balcony(x,y,w){
    local(x,y,()=>{
      const k=w*.5
      r(-k+9,-2,w-18,20,7,'#78294433')
      r(-k,-6,w,12,4,'#F6B9A0',ink,2.6)
      r(-k,-9,w,8,3,trim,ink,2.3)
      for (let i=0;i<8;i++){
        let x=-k+6+(w-12)*i/7
        r(x-2,-29,5,20,2,buff,ink,1.75)
      }
      r(-k-2,-35,w+4,8,3.5,roof,ink,2.3)
      line(-k+1,-32,k-2,-32,shine,2.3)
      for(const a of [-1,1]) e(a*(k-6),-39,5,5,'#FFD45D',ink,2)
    })
  }
  function apartment(){
    wallPanel(9,227,296)
    shingles(0,-65,341,91,24,4,38)
    r(-153,114,306,11,4,foundation,ink)
    r(-154,111,308,8,3,trim,ink)
    for(const a of [-1,1]){
      windowPane(a*92,44,58,76)
      balcony(a*92,122,83)
      windowPane(a*92,144,56,65,true,true)
      local(a*45,175,()=>lamp(0,0),.83)
    }
    windowPane(0,42,57,57,true)
    windowbox(0,103)
    frontDoor(142,92,72)
    awning(0,121,105)
    steps(0,238,88)
    medallion(0,9,1.05)
    flowersAtBase()
  }
  function pillar(x,y,h){
    local(x,y,()=>{
      r(-9,0,18,h,4,trim,ink,2.5)
      r(1,3,6,h-6,2,buff)
      r(-4,4,2,h-8,1,buff)
      for(let i of [0,h-17]){
        r(-11,i,22,17,3,buff,ink,2.3)
        r(-13,i+3,26,8,3,trim,ink,2.3)
      }
    })
  }
  function villa(){
    wallPanel(113,123,302)
    wallPanel(28,85,225)
    shingles(0,-24,267,68,23,3,31)
    for(const a of [-1,1]){
      windowPane(a*76,60,42,49)
      windowPane(a*104,140,53,70)
    }
    shingles(0,95,342,37,18,2,39)
    for(const a of [-1,1]){
      pillar(a*142,129,106)
      awning(a*104,134,57)
    }
    porch(0,63,114,171)
    frontDoor(129,106,80,true)
    for(const a of [-1,1]){
      pillar(a*55,120,110)
      local(a*70,180,()=>lamp(0,0),.69)
    }
    gable(0,63,74,52,'paw')
    steps(0,238,124)
    for(const a of [-1,1]){
      local(0,0,()=>{
        bush(144,234,.85)
        bush(115,237,.66)
        bush(86,238,.52)
        flower(135,220,.8,bud); flower(150,216,.65,trim)
        flower(118,229,.7,bloom); flower(89,231,.55,bud)
      },a,1)
    }
    e(0,62,7.5,7.5,'#FFCA43',ink,2.6)
    e(-1,61,4,4,'#FFE995')
  }
  // Rescue HQ: a red-roofed station with a siren on top and a big friendly sign.
  function station(){
    wallPanel(113,123,302)
    wallPanel(24,90,230)
    r(-13,-51,26,30,5,'#C9D4DE',ink)
    path('M-19 -49 V-60 a19 19 0 0 1 38 0 V-49Z','#FF5A4D',ink,3)
    path('M-11 -58 a11 11 0 0 1 8 -9',null,'#FFC9B8',4)
    r(-24,-50,48,9,4,trim,ink,2.4)
    shingles(0,-24,272,66,23,3,31)
    for(const a of [-1,1]) windowPane(a*82,58,40,47)
    shingles(0,95,342,37,18,2,39)
    local(-104,136,()=>{
      r(-36,0,72,100,5,'#8E3F38',ink,3)
      r(-31,5,62,95,3,'#EAF4F7',ink,2)
      for(let i=1;i<5;i++) line(-31,5+i*19,31,5+i*19,'#A9C4CF',2.4)
      for(const x of [-19,0,19]) r(x-7,10,14,10,2,'#73CBE2',ink,1.7)
      path('M-5 38H5V48H15V58H5V68H-5V58H-15V48H-5Z','#FF5A4D',ink,2.2)
    })
    windowPane(104,140,53,70)
    awning(104,134,57)
    porch(0,63,114,171)
    frontDoor(129,106,80,true)
    for(const a of [-1,1]){ pillar(a*55,120,110); local(a*70,180,()=>lamp(0,0),.69) }
    gable(0,63,74,52,'')
    e(0,106,25,25,buff,ink,2.9); e(0,105,22,21,trim)
    path('M-6 90H6V99H15V111H6V120H-6V111H-15V99H-6Z','#FF5A4D',ink,2.2)
    // the sign
    r(-104,34,208,32,11,'#8E3F38',ink,3); r(-101,32,202,30,10,'#FFD45D',ink,2.6); line(-92,38,92,38,'#FFF1A8',3)
    c.font='700 21px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=5;c.strokeStyle='#fff8dc';c.strokeText('RESCUE HQ',0,49);c.fillStyle='#B5322C';c.fillText('RESCUE HQ',0,49)
    steps(0,238,124)
    for(const a of [-1,1]) local(0,0,()=>{ bush(146,237,.7); bush(121,239,.52); flower(138,224,.8,bud); flower(150,221,.65,trim); flower(122,230,.6,bloom) },a,1)
  }
  // The race hall beside the track.
  function raceHall(){
    wallPanel(112,125,288)
    for(const a of [-1,1]){
      r(a*128-3,-34,6,66,2,trim,ink,2.4)
      local(a*128+3,-33,()=>{ for(let i=0;i<4;i++)for(let j=0;j<3;j++){c.fillStyle=(i+j)%2?'#fff':'#3B2A30';c.fillRect(i*8,j*7,8,7)} r(0,0,32,21,2,null,ink,2.2) })
    }
    shingles(0,23,340,111,38,5,37)
    for(let a of [-1,1]){ windowPane(a*94,153,53,59,true,true); awning(a*94,143,66) }
    porch(0,73,104,162)
    frontDoor(153,81)
    gable(0,73,63,60,'')
    e(0,124,24,24,buff,ink,2.8); e(0,123,21,20,'#7FD4F5')
    path('M-9 112H9Q9 127 0 129Q-9 127 -9 112Z','#FFD23F',ink,2); path('M-9 115H-14Q-14 123 -7 124M9 115H14Q14 123 7 124',null,ink,2.2); r(-2.5,129,5,5,1,'#FFB01F',ink,1.6); r(-7,133,14,5,2,walnut,ink,1.6)
    r(-84,44,168,36,12,'#274A86',ink,3); r(-81,42,162,33,11,'#4A90F0',ink,2.6); line(-70,48,70,48,'#A9D4FF',3)
    c.font='700 23px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.lineJoin='round';c.strokeStyle='#22396B';c.strokeText('PET RACES',0,60);c.fillStyle='#FFE05A';c.fillText('PET RACES',0,60)
    steps(0,238,86)
    flowersAtBase()
  }
  // Country Ranch: a big red barn with a hay loft.
  function ranch(){
    wallPanel(104,134,312)
    path('M-150 108 V58 L-92 -6 L0 -44 L92 -6 L150 58 V108Z',wall,ink,3.3)
    for(let i=-20;i<104;i+=15){const k=i<-6?(i+44)*2.42:i<58?92+(i+6)*.9:150;line(-k+4,i,k-4,i,siding,2)}
    for(const [col,w] of [[ink,24],[under,18],[roof,13]]) path('M-166 64 L-98 -14 L0 -56 L98 -14 L166 64',null,col,w)
    path('M-158 54 L-96 -17 L-4 -57',null,shine,3.6)
    r(-31,2,62,58,4,trim,ink,2.8); r(-25,8,50,46,2,'#7A3B2E',ink,2)
    path('M-23 54 V36 Q-14 26 -5 32 Q4 22 12 31 Q21 28 23 38 V54Z','#FFD45D',ink,2); line(-15,40,-9,50,'#D99A2A',2); line(2,34,4,48,'#D99A2A',2); line(14,38,12,50,'#D99A2A',2)
    e(0,-24,15,15,trim,ink,2.6); paw(0,-22,.86,ink)
    for(const a of [-1,1]) local(a*37,122,()=>{
      r(-36,0,72,116,3,trim,ink,3); r(-29,7,58,102,2,darkDoor,ink,2)
      line(-27,9,27,107,trim,7); line(27,9,-27,107,trim,7); r(-31,53,62,8,1,trim,ink,1.8)
    })
    for(const a of [-1,1]) windowPane(a*112,140,46,54,false,true)
    for(const a of [-1,1]) local(a*84,132,()=>lamp(0,0),.8)
    steps(0,238,152)
    for(const a of [-1,1]) local(0,0,()=>{
      r(118,212,44,28,8,'#FFCF57',ink,2.6); line(128,214,128,238,'#D99A2A',3); line(150,214,150,238,'#D99A2A',3); e(162,226,10,13,'#FFE08A',ink,2.4); e(162,226,4,6,null,'#D99A2A',2)
      bush(98,240,.5); flower(92,232,.7,bud); flower(104,226,.66,trim)
    },a,1)
  }
  // Hilltop Mansion: two wings, a colonnade and a clock tower.
  function mansion(){
    for(const a of [-1,1]) local(a*106,0,()=>{
      wallPanel(74,164,116)
      windowPane(-24,96,34,48); windowPane(24,96,34,48)
      windowPane(-24,164,34,50,false,true); windowPane(24,164,34,50,false,true)
      shingles(0,16,138,62,18,3,15)
      r(-66,70,132,10,4,buff,ink,2.4); r(-64,69,128,5,2,trim)
    })
    wallPanel(40,198,136)
    shingles(0,-16,156,58,20,3,17)
    // clock tower
    r(-29,-78,58,66,4,wall,ink,3); for(let i=-66;i<-16;i+=12) line(-26,i,26,i,siding,2)
    path('M-40 -76 L0 -128 L40 -76 Q0 -66 -40 -76Z',roof,ink,3.2); path('M-28 -80 L-3 -114',null,shine,4)
    line(0,-128,0,-150,ink,4); path('M1 -150 L24 -143 L1 -135Z','#FFC947',ink,2.2)
    e(0,-46,18,18,buff,ink,2.8); e(0,-47,14.6,14,trim); line(0,-47,0,-56,ink,2.6); line(0,-47,7,-43,ink,2.6); e(0,-47,2,2,ink)
    for(const x of [-42,0,42]) windowPane(x,58,30,46)
    // colonnade
    path('M-78 132 L0 98 L78 132Z',trim,ink,3); path('M-62 129 L0 102 L62 129Z',siding); medallion(0,119,.62)
    r(-80,130,160,13,4,buff,ink,2.6); r(-78,130,156,6,2,trim)
    frontDoor(150,86,62,true)
    for(const x of [-68,-40,40,68]){ r(x-6,142,12,92,3,trim,ink,2.4); r(x+1,146,3.4,84,1,siding); r(x-9,140,18,7,2,buff,ink,2); r(x-9,228,18,9,2,buff,ink,2) }
    steps(0,238,150)
    for(const a of [-1,1]) local(0,0,()=>{
      path('M92 238 Q86 214 104 198 Q122 214 116 238Z','#57AE58','#486041',2.6); path('M97 232 Q95 214 105 204 Q108 216 104 232Z','#9BD85E')
      bush(144,238,.72); bush(166,240,.5); flower(136,226,.8,bloom); flower(150,222,.72,trim); flower(162,231,.66,bud)
    },a,1)
  }
  ;[cottage,beachHome,apartment,villa,station,raceHall,ranch,mansion][type]()
  c.restore()
}
})()
