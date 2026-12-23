const Scenery=(()=>{
let c,seed=0;const ink='#634333',T=Math.PI*2,rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const pick=a=>a[Math.floor(rand()*a.length)];
function paint(p,f,s,w){if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w||3;c.stroke(p)}}
function o(x,y,a,b,f,s,w,r=0){let p=new Path2D;p.ellipse(x,y,a,b,r,0,T);paint(p,f,s,w)}
function b(x,y,a,d,r,f,s,w){let p=new Path2D;p.roundRect(x,y,a,d,r);paint(p,f,s,w)}
function path(d,f,s,w){paint(new Path2D(d),f,s,w)}
function line(d,s,w){path(d,null,s,w)}
function at(x,y,scale,fn,rot=0){c.save();c.translate(x,y);c.scale(scale,scale);c.rotate(rot);fn();c.restore()}
function shadow(x,y,w,h){o(x+3,y+2,w,h,'#32643c38')}
function paw(x,y,z,col,r=0){at(x,y,z,()=>{path('M-11 5 Q-9 0 -4 -3 Q0 -6 4 -3 Q8 -1 11 5 C15 15 4 10 0 10 C-6 10 -15 14 -11 5',col);for(let i of [-1,1]){o(12*i,-5,3.45,4.7,col,null,0,i*.45);o(4.5*i,-11,3.6,4.9,col,null,0,i*.12)}},r)}
function flower(x,y,size=1,col='#fffdeb'){
 at(x,y,size,()=>{o(0,2,7.5,5,'#44864b75');for(let j=0;j<5;j++)o(4.7*Math.sin(T*j/5),-4*Math.cos(T*j/5),3.7,3.6,col);o(0,0,3.2,3.1,'#ffb727');o(-.8,-1,1.4,1,'#ffea62')})
}
function tuft(x,y,size=1,col='#6cbc53'){
 at(x,y,size,()=>path('M-9 0Q-14 -6 -10 -6Q-6 -6 -4 -2 Q-5 -11 -1 -10Q2 -10 2 -2Q8 -8 10 -6Q13 -4 8 0Q0 -1 -9 0',col))
}
function plant(x,y,size=1,rose=false){
 at(x,y,size,()=>{shadow(0,-2,22,7);
 for(const i of [-1,1,0,-.6,.65]){
 const u=i*1.1;
 o(Math.sin(u)*12,-Math.cos(u)*11-1,6,13,i>0?'#459a56':'#61bc4e','#477744',1.7,u);
 o(Math.sin(u)*14-1.3,-Math.cos(u)*12-2,2.7,8,i>0?'#83d44b':'#9add53',null,0,u)}
 if(rose){flower(0,-26,1.2,rose);flower(13,-14,.95,rose);flower(-10,-11,.92,'#fffdec')}
 })
}
const greens=[['#3b7649','#469f54','#69c549','#94db4d','#c8ed65'],['#327549','#399457','#55b951','#77d453','#9ee85f'],['#477338','#61a84a','#98ce46','#b5e350','#e0f470'],['#357353','#369362','#4cbc70','#72d976','#abef86']];
function leaves(x,y,z,pal){
 const [rim,shade,mid,light,shine]=pal;
 at(x,y,z,()=>{
 path('M-46 -19 C-56 -40 -39 -62 -22 -61 C-12 -83 20 -79 26 -59 Q50 -57 49 -29 C66 -7 33 12 16 5 Q-4 16 -23 5 Q-48 6 -46 -19Z',shade,rim,3.6);
 path('M-44 -22Q-51 -52 -20 -59C-10 -82 21 -74 24 -57 C44 -56 53 -27 41 -18 Q33 -10 21 -14 C13 2 -10 1 -17 -12 Q-36 -5 -44 -22',mid);
 path('M-43 -38 Q-41 -58 -21 -59 C-9 -80 18 -74 23 -57 Q38 -53 39 -43 Q38 -33 25 -39 Q13 -21 -5 -31 Q-19 -20 -27 -32 Q-42 -25 -43 -38',light);
 path('M-36 -45Q-35 -54 -24 -55Q-16 -54 -21 -50Q-26 -46 -32 -43Q-37 -42 -36 -45',shine);
 o(-8,-61,8,4,shine,null,0,-.4);o(4,-64,3,2.7,shine);
 line('M7 -17 q5 -6 12 -5 m-41 -17 q5 -5 11 -3 M31 -32 q4 4 9 0',light,3.5);
 o(-33,-22,3.5,2.6,light);o(-24,-24,2.4,1.9,light);
 })
}
function tree(kind=0,mask=15){
 const pal=greens[kind%4];
 shadow(8,-2,87,25);shadow(0,0,43,12);
 path('M-30 0Q-14 -19 -20 -49L-46 -88L-24 -90L-4 -63 L18 -112L45 -91L19 -47 Q13 -19 31 1 Q21 5 11 2 Q0 12 -13 2 Q-25 6 -30 0Z','#a9663f','#654733',3.7);
 path('M-20 -4 Q-8 -24 -18 -80 L-1 -76Q-8 -32 2 4 L-11 -4Z','#d78c51');line('M8 -42Q1 -22 12 -8 M-13 -30L-12 -21','#80492f',3);
 leaves(-37,-58,1.25,pal); leaves(34,-58,1.3,pal);
 leaves(-1,-82,1.65,pal);
 if(kind===0||kind===1){
 for(const [i,[x,y]] of fruitPoints.entries()){if(!(mask&(1<<i)))continue;
 at(x,y,1,()=>{o(2,5,13,12,'#34633784');line('M0 -5l-1 -10','#734129',3);
 o(-5,-12,7,4,'#d7ea57','#568637',1.4,.38);
 path('M0 -8 C-14 -14 -17 3 -8 10 Q0 14 8 10 C18 2 13 -13 0 -8Z',kind?'#ffc445':'#ff5654','#85422d',2.3);
 path('M-10 3Q2 12 11 -1Q10 12 -1 10Q-9 10 -10 3',kind?'#ea8127':'#d7353e');
 o(-5,-3,3,2,'#fff6cd',null,0,-.62)})
 }}
 tuft(-24,4,1.1,'#559e44');tuft(29,6,1.1,'#4b9b44');flower(-36,2,.86)
}
function bush(kind){
 shadow(0,1,62,12);leaves(-23,0,.75,greens[kind%4]);leaves(19,1,.86,greens[kind%4]);
 if(kind===1 || kind===0){
 for(const [x,y] of [[-35,-29],[-16,-17],[12,-41],[29,-22],[40,-34],[4,-15]])flower(x,y,.93,kind?'#ff9fa7':'#fff9db')
 }
}
function fence(n=5){
 let w=n*26;shadow(0,2,w/2+12,8);
 for(const y of [-36,-15]){b(-w/2,y,w,11,3,'#dcaf74','#91623c',2.3);b(-w/2,y+1,w,4,2,'#ffefc0')}
 for(let i=0;i<=n;i++)at((i-n/2)*26,0,1,()=>{
 path('M-9 0 L-9 -42 L-2 -51 Q0 -53 2 -51 L9 -42 L9 0Q1 3 -9 0Z','#fff4ce','#966642',2.3);
 path('M4 -45L8 -41V0H-8V-5H4Z','#efcb94');
 line('M-5 -39L-5 -19','#fffdf1',3);o(0,-29,1.7,1.7,'#c99461')
 })
}
function doghouse(){
 shadow(0,0,93,15);
 path('M-70 -3V-80L-15 -134H26L74 -75V-6L39 2H-67Z','#bf6d3f',ink,3.6);
 path('M-70 0V-75L-14 -125L44 -75V0Z','#ffcc72',ink,3.4);
 for(let i=0;i<4;i++){let y=-70+19*i;line('M-68 '+y+'H42','#ec9e55',2);line('M45 '+y+'l26 -6','#914a2e',2)}
 b(-74,-9,120,12,3,'#edac56',ink,3);path('M47 -8L76 -15V-4L47 3Z','#bc703a',ink,2);
 path('M-14 -135L28 -139Q33 -139 37 -134L90 -76L56 -66Z','#d04031',ink,3.5);
 for(let i=1;i<5;i++)line('M'+(15*i-3)+' '+(-134+i*15)+'l31 -5','#ed6650',4);
 path('M-84 -80L-23 -137Q-15 -143 -8 -137L60 -75Q65 -65 53 -62L-15 -120L-76 -64Q-87 -60 -88 -72Z','#ff6646',ink,3.6);
 line('M-81 -77L-19 -133Q-15 -136 -10 -132L48 -78','#ffab63',4);
 path('M-49 1V-32A35 35 0 0 1 21 -32V1Z','#ffedb0',ink,3);
 path('M-40 1V-32A26 26 0 0 1 12 -32V1Z','#59322d',ink,3);
 path('M-40 0Q-24 -9 12 -8V0Z','#90523d');
 at(-15,-87,1,()=>path('M-17 -6A7 7 0 1 0 -25 0A7 7 0 1 0 -17 6H17A7 7 0 1 0 25 0A7 7 0 1 0 17 -6Z','#fffae0',ink,2.3),-.14);
 plant(69,6,1.1,'#ffacaa');plant(-68,8,.82)
}
function bowl(){
 shadow(0,0,33,7);path('M-24 -18H24L30 -1Q0 11 -30 -1Z','#46c9ea',ink,2.8);
 o(0,-17,24,7.6,'#acfbff',ink,2.5);o(0,-16,19,4.6,'#248acf');
 line('M-23 -4Q-10 1 22 -3','#3b93dc',3);paw(0,-7,.42,'#fffbea')
}
function pool(){
 shadow(0,0,156,21);
 o(0,-45,154,76,'#2999d3','#316689',4);
 o(0,-59,154,77,'#75e7fa','#316689',4);
 path('M-152 -47C-151 42 148 55 152 -47C142 43 -143 26 -152 -47','#40bbf4');
 o(0,-59,133,60,'#2896df','#2483ae',3);
 o(0,-50,130,51,'#41d8fb');o(0,-47,121,47,'#66edfd');
 line('M-109 -60l30 -3m-17 15l9 -1m48 24l21 -1m68 5l29 -6M-41 -77l30 1M84 -58L100 -60M-124 -13Q-72 19 2 12 M-120 -101Q-43 -143 68 -120','#cbfffa',4.5);
 let ring=(rad,col,w)=>{for(let i=0;i<8;i++){let p=new Path2D;p.ellipse(57,-70,rad,rad*.5,-.14,i*T/8,(i+1.04)*T/8);paint(p,null,col||((i%2)?'#fffbe2':'#ff644c'),w)}};
 o(58,-62,45,24,'#198dd675');ring(34,'#44688d',21);ring(34,'#e9894d',17);at(0,-6,1,()=>{ring(34,'#80524a',22);ring(34,null,17)});
 for(let x of [-70,-23]){line('M'+x+' 20v-36q0 -24 8 -26q12 -5 13 18','#3d7086',11);line('M'+x+' 20v-36q0 -24 8 -26q12 -5 13 18','#fffcec',6)}
 for(let y of [16,0,-16]){line('M-69 '+y+'l45 5','#346789',9);line('M-69 '+y+'l45 5','#fffff5',5)}
}
function ball(){
 shadow(2,0,22,6);o(0,-16,19,19,'#ee6251',ink,2.6);
 at(0,-16,1,()=>{path('M-17 -3Q0 -12 17 -3V3Q0 -4 -17 3Z','#fff6da');o(-10,-8,4,3,'#ffcc87');path('M-15 8Q0 19 16 5Q2 28 -15 8','#ca4948')},.6)
}
function sign(){
 shadow(0,1,30,7);
 b(-9,-100,19,101,4,'#cd7840',ink,3.4);b(-6,-98,6,95,4,'#f5b659');
 path('M-49 -92H38L60 -73L38 -54H-49Q-53 -54 -53 -60V-86Q-53 -92 -49 -92Z','#e8984f',ink,3.6);
 line('M-49 -85 H36L49 -74 M-44 -60H23','#ffcb70',3);paw(-7,-72,1.04,'#fff5c9',.14);
 for(let x of [-42,37])o(x,-73,2.6,2.6,'#9b532e');
 path('M-31 -49H36Q40 -49 40 -45V-26H-29L-46 -37Z','#48c0ab',ink,3);
 line('M-24 -44h57','#9ce4ba',3);line('M-14 -35h28m-23 -4l-7 4 7 4','#fffadd',3);
 plant(-20,2,.75);tuft(3,2,.9);flower(15,0)
}
function hydrant(){
 shadow(0,0,31,7);
 b(-18,-62,36,62,8,'#f34743','#763c30',3);b(-12,-55,7,50,2,'#ff9471');
 b(-24,-9,48,11,3,'#db3c31','#763c30',3);
 b(-29,-43,58,17,3,'#ff6046','#763c30',3);
 o(0,-34,12,12,'#e84837','#763c30',2.6);o(0,-34,6,6,'#ff9264','#943a28',2);
 b(-6,-82,12,12,4,'#fa5938',ink,3);
 o(0,-59,20,17,'#ff6046','#763c30',3);o(-9,-68,5,3,'#ffb576',null,0,-.6);
 b(-24,-60,48,8,3,'#ff915d','#763c30',3)
}
function bench(){
 shadow(0,1,85,15);
 for(let x of [-55,44]){b(x,-66,11,68,3,'#4b827a',ink,3);b(x+3,-24,11,30,3,'#477672',ink,3)}
 for(let y of [-72,-52]){
 b(-77,y,154,18,5,'#dc8643',ink,3);
 line('M-71 '+(y+4)+'h140','#ffbf61',3);
 for(let x of [-51,50])o(x,y+9,2.5,2.5,'#9b5330')}
 path('M-75 -30H75L83 -18V-11H-83V-18Z','#eb984f',ink,3);
 line('M-79 -18H79',ink,2);line('M-71 -26H71','#ffd787',3);
 for(let x of [-71,71]){b(x-4,-37,9,26,4,'#5f9896',ink,2);b(x-7,-41,14,8,4,'#8cc3a5',ink,2)}
}
/* Beach, woods and backyard extras. */
function frond(x,y,rot,flip,z,dark,light){
 at(x,y,z,()=>{if(flip)c.scale(-1,1);
 path('M0 -3Q26 -34 62 -29Q95 -22 106 20Q96 9 87 8Q90 20 84 30Q75 13 66 7Q67 19 60 27Q51 9 41 3Q40 13 33 19Q24 6 0 6Z',dark,'#2f6b46',3.2);
 path('M4 -2Q28 -29 61 -24Q88 -17 98 8Q80 -8 60 -9Q30 -13 4 -2Z',light);line('M12 -1Q46 -19 84 3','#d9f48a',2.2)
 },rot)
}
const nutPoints=[[14,-128],[40,-124],[24,-112],[48,-140]];
function palm(kind=0,mask=15){
 shadow(16,-1,58,15);
 path('M-14 2Q-17 -48 3 -102Q11 -126 18 -146L40 -139Q28 -112 22 -88Q9 -44 17 2Q2 9 -14 2Z','#c98a4f','#654733',3.7);
 path('M-8 2Q-10 -46 8 -100L17 -124L23 -122Q8 -82 2 -42Q0 -18 3 4Z','#ecb673');
 for(const [x,y] of [[-13,-18],[-13,-38],[-9,-58],[-2,-78],[5,-98],[12,-117]])line('M'+x+' '+y+'q12 8 24 1','#8d5a34',2.8);
 const g=[['#3f9b58','#7ed25a'],['#349063','#62cf80'],['#5aa04a','#a3dc56']][kind%3];
 frond(28,-141,.5,true,1.02,g[0],g[1]);frond(28,-141,-.5,false,1.02,g[0],g[1]);
 for(const [i,[x,y]] of nutPoints.entries())if(mask&(1<<i)){o(x,y,10.5,11,'#9a5a34','#5b3625',2.6);o(x-3,y-4,4,3,'#d08e5c',null,0,-.5);o(x+1,y+3,1.5,1.6,'#5b3625')}
 frond(27,-145,.12,true,1.08,g[0],g[1]);frond(29,-145,-.12,false,1.08,g[0],g[1]);
 frond(26,-148,.62,false,.9,g[0],g[1]);frond(30,-148,-.62,true,.9,g[0],g[1]);
 frond(27,-149,-.95,false,.72,g[0],g[1]);frond(29,-149,.95,true,.72,g[0],g[1]);
 tuft(-22,4,1,'#a7c65a');tuft(27,5,.9,'#93b84e')
}
function pine(kind=0){
 const [rim,shade,mid,light]=[['#2c6449','#37835a','#4faa62','#83cf6a'],['#2a5d55','#327a6c','#46a184','#7fcf9c'],['#3e6a3a','#4f8c47','#74b251','#a9d866']][kind%3];
 shadow(5,-2,68,20);
 path('M-14 2L-11 -46H11L15 2Q0 9 -14 2Z','#a9663f','#654733',3.5);path('M-9 3L-7 -44H-1L-2 5Z','#d78c51');
 for(const [y,w,h] of [[-30,78,76],[-80,64,70],[-126,50,64],[-168,35,56]])at(0,y,1,()=>{
 path(`M0 ${-h}Q${w*.3} ${-h*.42} ${w} -5Q${w*.88} 10 ${w*.62} 2Q${w*.48} 17 ${w*.25} 5Q0 19 ${-w*.25} 5Q${-w*.48} 17 ${-w*.62} 2Q${-w*.88} 10 ${-w} -5Q${-w*.3} ${-h*.42} 0 ${-h}Z`,shade,rim,3.4);
 path(`M-2 ${-h+7}Q${-w*.28} ${-h*.4} ${-w+8} -7Q${-w*.8} 2 ${-w*.6} -5Q${-w*.42} 6 ${-w*.2} -3Q${w*.05} 5 ${w*.22} -7Q${w*.05} ${-h*.5} -2 ${-h+7}Z`,mid);
 path(`M-4 ${-h+16}Q${-w*.28} ${-h*.42} ${-w*.7} -14Q${-w*.46} -9 ${-w*.32} -17Q${-w*.14} -12 ${-w*.05} -22Q${-w*.02} ${-h*.5} -4 ${-h+16}Z`,light)});
 tuft(-26,4,1.05,'#5a9a48');tuft(24,6,1,'#4b8b44')
}
const berryPoints=[[-26,-24],[-4,-38],[20,-27],[4,-14]];
function berry(kind=0,mask=15){
 shadow(0,1,60,12);leaves(-20,0,.72,greens[1]);leaves(20,1,.8,greens[3]);
 for(const [i,[x,y]] of berryPoints.entries())if(mask&(1<<i))for(const [dx,dy] of [[-6,0],[6,-1],[0,7]]){o(x+dx,y+dy,6.2,6.2,'#7a4fd0','#3f2a78',2.1);o(x+dx-2,y+dy-2,2,1.6,'#c9b2ff')}
}
const shades=[['#ff6f59','#fff6de'],['#4aa0f5','#fff6de'],['#ffc93c','#fffdf0'],['#46c08a','#fff6de'],['#f47ab4','#fff6de']];
function umbrella(kind=0){
 const [a,w]=shades[kind%5];
 path('M-86 4L-40 -14L42 -2L-2 20Z',shades[(kind+2)%5][0],ink,2.6);path('M-70 -2L-54 -8L28 5L12 12Z',w);
 shadow(26,2,66,13);line('M22 2L8 -124',ink,10);line('M22 2L8 -124','#fff6de',5);
 path('M-68 -86Q-50 -154 2 -154Q66 -152 84 -96Q70 -108 56 -96Q44 -108 28 -94Q14 -106 -6 -91Q-20 -102 -36 -88Q-50 -98 -68 -86Z',w,ink,3.4);
 path('M-66 -87Q-48 -152 2 -153Q-28 -132 -36 -89Q-50 -99 -66 -87Z',a);path('M-6 -92Q-10 -136 3 -153Q26 -132 28 -95Q14 -106 -6 -92Z',a);path('M56 -97Q42 -136 5 -153Q66 -150 83 -97Q70 -108 56 -97Z',a);
 path('M-68 -86Q-50 -154 2 -154Q66 -152 84 -96Q70 -108 56 -96Q44 -108 28 -94Q14 -106 -6 -91Q-20 -102 -36 -88Q-50 -98 -68 -86Z',null,ink,3.4);
 line('M-46 -112Q-34 -136 -14 -143','#ffffffb0',4.5);o(3,-156,6,6,'#ffd23f',ink,2.6)
}
function castle(){
 shadow(0,1,66,13);const s='#f3cd84',l='#ffe6ac',d='#d9a75c';
 const tower=(x,w,h)=>{b(x-w/2,-h,w,h+2,4,s,ink,3);b(x-w/2+3,-h+3,w*.42,h-4,3,l);for(let i=0;i<3;i++)b(x-w/2-2+i*(w+4)/3,-h-9,(w+4)/3-3,12,2,s,ink,2.6);line(`M${x+w*.12} ${-h*.5}v8`,d,4)};
 tower(0,38,82);tower(-42,30,60);tower(42,30,60);b(-50,-36,100,38,5,s,ink,3);b(-46,-33,60,14,4,l);
 path('M-12 2V-14A12 12 0 0 1 12 -14V2Z','#a76c3c',ink,2.6);line('M0 -91V-116',ink,3);path('M1 -116L24 -108L1 -99Z','#ff5a4d',ink,2.4);
 for(const x of [-34,34])o(x,-18,4,5,d);o(-60,0,7,5,'#ff9fb8',ink,2);o(62,2,6,4,'#fff6de',ink,2)
}
function tower(){
 shadow(0,1,72,14);
 for(const a of [-1,1]){line(`M${a*52} 0L${a*36} -78`,ink,12);line(`M${a*52} 0L${a*36} -78`,'#fff6de',6.5)}
 for(let i=0;i<4;i++)b(-40+i*3,-14-i*17,80-i*6,8,3,'#ffe2a2',ink,2.6);
 b(-54,-94,108,17,5,'#ff6a55',ink,3.2);line('M-48 -89H46','#ffb39f',4);
 b(-40,-138,80,46,7,'#ff8a72',ink,3.2);b(-35,-134,70,15,5,'#ffb39f');o(0,-114,14,14,'#fffbea',ink,2.8);path('M-4 -124h8v6h6v8h-6v6h-8v-6h-6v-8h6z','#ff5a4d');
 for(const a of [-1,1]){b(a*45-4,-168,8,78,3,'#fff6de',ink,2.6)}
 path('M-68 -160Q0 -206 68 -160Q56 -152 45 -160Q34 -152 22 -160Q10 -152 0 -160Q-10 -152 -22 -160Q-34 -152 -45 -160Q-56 -152 -68 -160Z','#ffd23f',ink,3.4);line('M-46 -168Q-20 -184 12 -183','#fff3b0',4.5);
 line('M0 -184V-206',ink,3.4);path('M1 -206L28 -198L1 -188Z','#ff5a4d',ink,2.5)
}
function surf(kind=0){
 shadow(0,1,44,8);
 for(const [x,r,a,w] of [[-22,-.12,'#ff7ab0','#fff6de'],[18,.1,'#3fc7bd','#ffe26a']])at(x,0,1,()=>{path('M0 2C-20 -28 -20 -92 0 -122C20 -92 20 -28 0 2Z',a,ink,3.4);path('M-3 -4C-14 -34 -14 -86 -2 -112C-5 -84 -5 -36 -3 -4Z','#ffffff66');line('M0 -6V-112',w,5);path('M-13 -72Q0 -62 13 -72V-58Q0 -48 -13 -58Z',w)},r)
}
function boat(){
 shadow(0,2,104,17);path('M-102 -46Q-88 6 -46 8H50Q88 6 108 -54Q4 -20 -102 -46Z','#ff7a5c',ink,3.6);path('M-96 -38Q-82 -4 -48 1H48Q80 0 98 -38Q2 -10 -96 -38Z','#fff6de');path('M-90 -26Q-78 -2 -46 2H48Q76 1 91 -24Q2 -2 -90 -26Z','#ff7a5c');
 path('M-102 -46Q4 -20 108 -54Q60 -66 2 -60Q-60 -58 -102 -46Z','#a9653b',ink,3.2);path('M-80 -46Q2 -30 84 -50Q40 -58 0 -54Q-46 -54 -80 -46Z','#7d4527');b(-24,-56,38,12,4,'#e8a25c',ink,2.6);line('M40 -76L-66 -28',ink,9);line('M40 -76L-66 -28','#f3cd84',4.6);paw(8,-8,.7,'#fff6de')
}
function rock(kind=0){
 shadow(0,1,50,11);path('M-46 0Q-52 -26 -30 -36Q-20 -56 6 -50Q30 -50 36 -28Q52 -18 46 0Q0 10 -46 0Z',kind?'#b7a48f':'#a9adc0',ink,3.2);path('M-40 -6Q-42 -24 -25 -31Q-15 -48 6 -43Q-8 -34 -12 -20Q-26 -18 -40 -6Z',kind?'#ddcbb2':'#d3d7e6');line('M14 -30l9 7m-3 10l9 3',kind?'#8d7a66':'#7f849a',3);tuft(-36,4,.9,kind?'#a7c65a':'#5fae4c');tuft(38,4,.8,kind?'#93b84e':'#5fae4c')
}
function log(){
 shadow(0,1,76,12);b(-70,-38,132,39,18,'#a9663f',ink,3.6);b(-62,-34,112,13,7,'#d08f59');line('M-40 -16h34m14 6h26m-60 4h20','#7d4527',3);o(60,-18,16,19.5,'#f0c68a',ink,3.2);o(60,-18,9.5,12,null,'#c98f55',2.6);o(60,-18,3.6,4.6,'#c98f55');path('M-44 -37Q-34 -48 -22 -41Q-12 -49 -2 -38Q-20 -32 -44 -37Z','#7cc653','#3f7f3e',2.4);at(26,-38,.62,()=>shroomOne('#ff6a5a'))
}
function shroomOne(col){path('M-9 2Q-6 -14 -8 -24H8Q6 -14 9 2Q0 7 -9 2Z','#fff1d2',ink,3.2);path('M-30 -20C-30 -58 30 -58 30 -20Q0 -8 -30 -20Z',col,ink,3.4);path('M-24 -24C-22 -46 -4 -50 4 -47Q-12 -40 -14 -22Z','#ffffff44');o(-11,-32,6,5,'#fffbea');o(9,-39,5,4.2,'#fffbea');o(18,-25,4,3.4,'#fffbea')}
function shrooms(kind=0){const col=['#ff6257','#a873dd','#55b5ee'][kind%3];shadow(0,1,44,9);at(-25,-2,.8,()=>shroomOne(col));at(25,0,.66,()=>shroomOne(col));at(0,4,1.18,()=>shroomOne(col));tuft(-14,6,.8,'#5fae4c')}
function tent(kind=0){
 const [a,l,d]=[['#ff9550','#ffc08a','#d96a2c'],['#58b4ee','#9bdcff','#2f82bd']][kind%2];
 shadow(0,3,104,18);path('M-98 2Q-34 -44 -8 -128L6 -128Q34 -44 98 2Q0 16 -98 2Z',a,ink,3.8);path('M-88 0Q-32 -44 -7 -118Q-16 -42 -44 5Q-70 5 -88 0Z',l);path('M50 5Q28 -42 4 -120Q34 -46 88 0Q70 5 50 5Z',d);
 path('M-30 7Q-8 -30 -2 -88Q8 -30 30 7Q0 11 -30 7Z','#6c3d3c',ink,3);path('M-30 7Q-8 -30 -2 -88Q-4 -28 -16 8Z','#fff1d2',ink,2.6);line('M-1 -126V-150',ink,3.6);path('M0 -150L26 -141L0 -132Z','#ffd23f',ink,2.6);
 for(const x of [-1,1])line(`M${x*92} 0l${x*18} 7`,ink,3)
}
function stop(){
 shadow(0,1,24,6);b(-5,-104,10,106,3,'#7a86a0',ink,3);b(-2,-102,4,100,1,'#b4bdd0');b(-34,-160,68,62,15,'#3f8fe8',ink,3.6);b(-29,-156,58,16,8,'#8cc3ff');
 b(-22,-146,44,30,8,'#ffd23f',ink,2.8);b(-17,-141,15,12,3,'#e6f8ff',ink,2);b(2,-141,15,12,3,'#e6f8ff',ink,2);line('M-20 -124H20','#f0a52a',3.4);o(-12,-114,5.4,5.4,'#523124');o(12,-114,5.4,5.4,'#523124');o(-12,-114,2,2,'#fff6de');o(12,-114,2,2,'#fff6de');tuft(-12,3,.8);tuft(12,4,.7)
}
function bus(){
 shadow(0,2,158,16);b(-150,-138,296,126,24,'#ffc21f',ink,4.5);b(-144,-133,284,30,15,'#ffe27a');b(-150,-62,296,16,0,'#ff6a55',ink,3);
 for(let i=0;i<4;i++){b(-130+i*56,-116,46,44,8,'#bdeeff',ink,3.4);line(`M${-122+i*56} -84l18 -24`,'#ffffff',5)}
 b(98,-118,38,98,8,'#8fdcf5',ink,3.4);line('M117 -116V-22',ink,3);b(-60,-156,120,24,9,'#fff6de',ink,3.4);c.font='700 18px Fredoka, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#b5322c';c.fillText('PAW BUS',0,-143);
 paw(-104,-28,1.05,'#fff6de');for(const x of [-92,78]){o(x,-10,26,26,'#523124');o(x,-10,13,13,'#e6eaf2',ink,3);o(x,-10,4.5,4.5,'#523124')}o(144,-36,7,9,'#fff6de',ink,3)
}
function fountain(){
 shadow(0,3,118,21);path('M-112 -34Q-108 16 0 18Q108 16 112 -34Z','#cdd3e4',ink,3.8);o(0,-34,112,34,'#e8ecf6',ink,3.6);o(0,-34,97,27,'#3aa9e6','#2b7fb4',3);o(0,-30,93,23,'#6fd6fa');line('M-70 -32q16 -8 32 0m40 10q18 -8 34 0m-14 -18q12 -5 24 0','#d9f8ff',4);
 path('M-14 -30Q-10 -70 -17 -92H17Q10 -70 14 -30Q0 -24 -14 -30Z','#dfe4f0',ink,3.4);o(0,-94,54,16,'#e8ecf6',ink,3.4);o(0,-96,44,11,'#6fd6fa','#2b7fb4',2.4);b(-9,-128,18,34,6,'#dfe4f0',ink,3);paw(0,-60,.86,'#9aa5c2');
 for(const a of [-1,1]){line(`M${a*4} -130Q${a*34} -164 ${a*42} -100`,'#a8ecff',6);line(`M${a*46} -92Q${a*74} -100 ${a*78} -40`,'#a8ecff',6);line(`M${a*22} -84Q${a*34} -78 ${a*34} -36`,'#c9f6ff',5)}
 o(0,-140,13,12,'#c9f6ff');o(0,-146,7,7,'#fff');for(const [x,y] of [[-58,-130],[56,-126],[-86,-66],[88,-70],[-20,-160],[22,-156]])o(x,y,4,5,'#d9f8ff')
}
function gnome(){
 shadow(0,1,22,6);path('M-19 0Q-24 -34 0 -36Q24 -34 19 0Q0 6 -19 0Z','#4aa0f5',ink,3);b(-19,-14,38,7,2,'#7a4527',ink,2.2);b(-5,-16,10,11,2,'#ffd23f',ink,2);o(0,-42,15,13,'#ffcba0',ink,2.8);path('M-15 -41Q-16 -14 0 -10Q16 -14 15 -41Q8 -32 0 -33Q-8 -32 -15 -41Z','#fffbf0',ink,2.6);path('M-19 -46Q-10 -62 4 -92Q8 -64 19 -46Q0 -38 -19 -46Z','#ff5a4d',ink,3);line('M-10 -52Q-4 -62 1 -72','#ff9b86',4);o(-5,-44,1.9,2.6,'#523124');o(5,-44,1.9,2.6,'#523124');o(0,-39,4,3.2,'#ff9f86',ink,1.6)
}
function bed(){
 shadow(0,2,96,13);b(-92,-15,184,18,8,'#a9663f',ink,3.2);b(-86,-13,172,6,3,'#d78c51');b(-86,-24,172,14,7,'#7a4a30',ink,2.6);
 for(let i=0;i<9;i++){const x=-76+i*19,y=-40-(i%2)*11;line(`M${x} -20Q${x+2} ${y+12} ${x} ${y+4}`,'#4a9a4c',4);o(x+7,-26,7,4,'#7cc653','#3f7f3e',1.6,-.5);flower(x,y,1.55,['#ff7fa8','#ffd84a','#fffdeb','#b58cff','#ff9a5a'][i%5])}
}
function statue(){
 shadow(0,1,52,10);b(-46,-20,92,22,5,'#c9cede',ink,3.2);b(-38,-40,76,22,5,'#e8ecf6',ink,3.2);line('M-30 -34H26','#fff',4);at(0,-40,1.12,()=>{
 path('M-26 0Q-34 -26 -18 -46Q-26 -74 -2 -82Q24 -84 26 -62Q30 -56 36 -54Q38 -44 24 -42Q22 -30 26 0Z','#ffcf3d',ink,3.4);path('M-20 -4Q-26 -26 -11 -44Q-18 -68 0 -76Q-6 -56 0 -42Q-10 -24 -8 -3Z','#fff0a0');path('M-14 -74Q-32 -72 -28 -46Q-16 -42 -12 -60Z','#e8a01f',ink,3);o(12,-62,3,4,'#7a4a12');o(34,-54,4.4,3.6,'#7a4a12');line('M12 0V-24','#d9921f',3.4);path('M-24 -6Q-46 -12 -40 -34',null,ink,10);path('M-24 -6Q-46 -12 -40 -34',null,'#ffcf3d',5)});
 paw(0,-9,.8,'#8a93b0')
}
const bulbs=['#ff7a6a','#ffd84a','#7adf8a','#6ac8ff','#ff9ad0'];
function lights(n=8){
 const w=n*40;for(const x of [-w/2,w/2]){b(x-5,-122,10,124,3,'#a9663f',ink,3);o(x,-125,7,7,'#ffd23f',ink,2.6)}
 let d='M'+(-w/2)+' -112';for(let i=0;i<n/4;i++)d+=`q80 44 160 0`;line(d,ink,3.4);
 for(let i=1;i<n;i++){const q=(i%4)/4,y=-112+88*q*(1-q)*1;if(i%4)o(-w/2+i*40,y+9,6.6,8.6,bulbs[i%5],ink,2.3);if(i%4)o(-w/2+i*40-2,y+6,2,2.6,'#fff')}
}
function hay(){shadow(0,1,54,11);b(-50,-50,100,52,12,'#ffcf57',ink,3.4);b(-44,-46,88,15,7,'#ffe99a');line('M-24 -48V0M22 -48V0','#c9822a',5);line('M-40 -26l12 5m18 -8l14 4m16 8l12 -5m-58 16l10 2m30 -4l12 3','#dd9d30',3)}
function towel(kind=0){const [a,w]=shades[kind%5];path('M-52 6L-30 -20L56 -12L34 16Z',a,ink,2.6);path('M-34 1L-18 -18L-4 -17L-21 4Z',w);path('M8 9L24 -14L38 -13L22 12Z',w)}
const arts={tree,bush,sign,plant,doghouse,pool,bowl,ball,bench,fence,house:t=>drawHouse(c,t),hydrant,palm,pine,berry,umbrella,castle,tower,surf,boat,rock,log,shrooms,tent,stop,bus,fountain,gnome,bed,statue,lights,hay,towel};
const dims={tree:[230,244,36],bush:[132,94,22],sign:[132,123,18],plant:[70,63,13],doghouse:[202,176,23],pool:[334,190,43],bowl:[80,41,11],ball:[55,58,14],bench:[186,105,24],fence:[350,76,16],house:[372,358,20],hydrant:[80,110,19],palm:[250,236,30],pine:[186,254,30],berry:[132,94,22],umbrella:[200,196,34],castle:[150,140,22],tower:[164,228,20],surf:[110,142,14],boat:[232,102,26],rock:[120,76,18],log:[170,86,20],shrooms:[120,86,20],tent:[236,180,28],stop:[86,182,16],bus:[330,184,26],fountain:[250,186,30],gnome:[62,110,12],bed:[214,90,22],statue:[112,150,18],lights:[340,150,10],hay:[128,72,18],towel:[130,46,22]};
const cache=new Map();
// The signs on Rescue HQ and the race hall use the game's own lettering, so redraw them once it has loaded.
document.fonts?.load('700 21px Fredoka').then(()=>{for(const id of [...cache.keys()])if(/^house[45]|^bus/.test(id))cache.delete(id)});
function sprite(key,arg,mask){
 let id=key+arg+'-'+mask;if(cache.has(id))return cache.get(id);
 let [w,h,dy]=dims[key];if(key==='fence')w=arg*26+32;
 let a=document.createElement('canvas');a.width=w*2;a.height=h*2;c=a.getContext('2d');c.scale(2,2);c.translate(w/2,h-dy);c.lineJoin=c.lineCap='round';
 if(key==='house')shadow(1,-3,173,21);
 arts[key](arg,mask);
 const v={a,w,h,dy};cache.set(id,v);return v;
}
function draw(ctx,p){
 let {a,w,h,dy}=sprite(p.k,p.a,canPick(p)?ripeMask(p):undefined);ctx.drawImage(a,p.x-w*p.s/2,p.y-(h-dy)*p.s,w*p.s,h*p.s)
}
// The coast wanders in and out. Everything east of this line is water.
const shore=y=>2722+52*Math.sin(y/265+.6)+24*Math.sin(y/92);
const eastGates=[17,652],southGates=[-989,15,967],woodsGate=1690;
const near=(v,list,r)=>list.some(g=>Math.abs(v-g)<r);
// Where you can walk outside the props: the town, the beach, the woods and the lanes between them.
function open(x,y){
 if(Math.abs(x)<=1650&&Math.abs(y)<=1045)return true;
 if(x>=1985)return y>=-1045&&y<=2055&&x<=shore(y)+34;
 if(y>=1325)return x>=-1650&&y<=2055&&(x<=1650||Math.abs(y-woodsGate)<74);
 return x>1600?Math.abs(y-eastGates[0])<74||Math.abs(y-eastGates[1])<74:y>1000&&near(x,southGates,74)
}
const woodsPath='M-989 1230C-989 1400 -900 1490 -760 1560S-480 1630 -300 1650S100 1650 300 1640S700 1560 960 1600S1500 1690 1940 1690M15 1230C10 1400 -20 1500 0 1650M967 1230C985 1400 910 1500 940 1600M-760 1560C-930 1740 -820 1930 -500 1965S300 2005 600 1950S930 1790 945 1600';
const camp={x:-430,y:1775},pond={x:1290,y:1905,w:215,h:92};
function lane(d,bands){for(const [w,col] of bands){c.lineWidth=w;c.strokeStyle=col;c.stroke(d)}}
function beachGround(){
 const X=1900,Y=-1270,w=1200,h=3540,g=document.createElement('canvas');g.width=w;g.height=h;c=g.getContext('2d',{alpha:false});c.translate(-X,-Y);c.lineJoin=c.lineCap='round';seed=71;
 c.fillStyle='#fbdc96';c.fillRect(X,Y,w,h);
 for(let i=0;i<520;i++)o(X+rand()*w,Y+rand()*h,40+rand()*90,12+rand()*26,pick(['#ffe6a8','#f8d58a','#ffe9b4','#f6d186']));
 for(let i=0;i<1500;i++){const x=X+rand()*w,y=Y+rand()*h;if(i%4)b(x,y,3+rand()*9,2.6,2,pick(['#eebf72','#fff3c9','#e9b96a']));else{o(x,y,3.4,2.2,'#e3b064');o(x+8,y+3,2.2,1.6,'#e3b064')}}
 // Grass runs into the sand along the town side.
 const edge=(off,col)=>{const p=new Path2D;p.moveTo(X-30,Y-20);for(let y=Y-20;y<=Y+h+40;y+=20)p.lineTo(X+78+off+16*Math.sin(y/57)+9*Math.sin(y/23),y);p.lineTo(X-30,Y+h+40);p.closePath();c.fillStyle=col;c.fill(p)};
 edge(9,'#dfb665');edge(0,'#84c452');edge(-12,'#a9dc62');
 for(let i=0;i<240;i++)tuft(X+rand()*76,Y+rand()*h,.6+rand()*.5,pick(['#87ca54','#77bd52','#d4ee75']));
 for(const y of [...eastGates,woodsGate])lane(new Path2D(`M1870 ${y}H2130`),[[190,'#d8b66d'],[182,'#f2c979'],[168,'#ffe3a1']]);
 // Boardwalk
 b(2052,Y-10,132,h+20,0,'#a9713f');for(let y=Y;y<Y+h;y+=24){b(2057,y+1,122,21,3,pick(['#e9b271','#e2a662','#efbd80']));line(`M2064 ${y+5}h${40+rand()*56}`,'#ffd9a0',2.4);for(const x of [2064,2172])o(x,y+12,2,2,'#8d5a34')}
 for(const x of [2050,2186])line(`M${x} ${Y}V${Y+h}`,'#7f4f2c',5);
 // Wet sand, foam and the sea
 const sea=(off,col)=>{const p=new Path2D;p.moveTo(X+w+30,Y-20);for(let y=Y-20;y<=Y+h+40;y+=16)p.lineTo(shore(y)+off,y);p.lineTo(X+w+30,Y+h+40);p.closePath();c.fillStyle=col;c.fill(p)};
 sea(-34,'#eec98a');sea(-14,'#dfb777');sea(0,'#f4fdff');sea(9,'#a6ecf6');sea(40,'#74daf3');sea(104,'#4fc3ee');sea(186,'#38abe4');sea(280,'#2f97d6');
 for(let i=0;i<360;i++){const y=Y+rand()*h,x=shore(y)+34+rand()*360;if(x<X+w)line(`M${x} ${y}q${10+rand()*12} -6 ${24+rand()*20} 0`,pick(['#c9f6ff','#8fe2f8','#ffffff88']),2.4+rand()*2)}
 // Shells and starfish
 for(let i=0;i<54;i++){const y=Y+120+rand()*(h-240),x=2230+rand()*(shore(y)-2290);
  if(i%3===0)at(x,y,.9,()=>{for(let k=0;k<5;k++){c.rotate(T/5);path('M-4 0Q0 -17 4 0Z','#ff9560','#b8562c',1.8)}o(0,0,4.6,4.6,'#ffb486')},rand()*6);
  else at(x,y,.8,()=>{path('M0 8Q-17 -2 -9 -11Q0 -18 9 -11Q17 -2 0 8Z',pick(['#ffc6d6','#fff1d2','#e4ccff']),'#a86f7f',2);line('M0 6L-6 -9M0 6V-12M0 6L6 -9','#c98a9b',1.6)},rand()*2-1)}
 return {g,x:X,y:Y,w,h}
}
function woodsGround(){
 const X=-1900,Y=1270,w=3800,h=1000,g=document.createElement('canvas');g.width=w;g.height=h;c=g.getContext('2d',{alpha:false});c.translate(-X,-Y);c.lineJoin=c.lineCap='round';seed=93;
 const fade=c.createLinearGradient(0,Y,0,Y+190);fade.addColorStop(0,'#a9dc62');fade.addColorStop(1,'#83c458');c.fillStyle=fade;c.fillRect(X,Y,w,h);
 for(let i=0;i<700;i++){const y=Y+90+rand()*h;o(X+rand()*w,y,40+rand()*100,14+rand()*32,pick(['#8bcb5b','#7bbc54','#77b850','#90cf60']))}
 for(let i=0;i<2300;i++){const x=X+rand()*w,y=Y+rand()*h;if(i%3===0)tuft(x,y,.6+rand()*.6,pick(['#66ab49','#5fa246','#a4d95f']));else if(i%3===1)o(x,y,4.6,2.6,pick(['#69ad4b','#a4d95f']),null,0,-.4);else b(x,y,3+rand()*12,3,3,'#6eb24d')}
 // Fallen leaves
 for(let i=0;i<260;i++)at(X+rand()*w,Y+130+rand()*h,.5+rand()*.4,()=>{path('M-14 3C-9 -8 5 -9 15 -3C13 5 0 10 -14 3',pick(['#e8a24a','#d97f3e','#c9b84a']));line('M-12 3Q0 1 11 -2','#9a6a34',1.6)},rand()*6);
 const main=new Path2D(woodsPath);main.addPath((()=>{const p=new Path2D;p.ellipse(camp.x,camp.y,205,92,0,0,T);return p})());
 const bands=[[158,'#6aad48'],[149,'#b88c52'],[142,'#d6aa66'],[130,'#ecca8a'],[118,'#e6c07c']],ring=new Path2D;ring.ellipse(camp.x,camp.y,205,92,0,0,T);
 for(const [lw,col] of bands){c.lineWidth=lw;c.strokeStyle=col;c.stroke(main);c.fillStyle=col;c.fill(ring)}
 c.lineWidth=108;for(let i=0;i<4200;i++){const x=X+rand()*w,y=Y+rand()*h;if(c.isPointInStroke(main,x-X,y-Y)||c.isPointInPath(ring,x-X,y-Y)){b(x,y,4+rand()*14,3+rand()*3,3,pick(['#d4a862','#f4d79c','#dcb26c']));if(i%5===0)at(x,y,.5,()=>path('M-14 3C-9 -8 5 -9 15 -3C13 5 0 10 -14 3',pick(['#d97f3e','#c9b84a'])),i)}}
 // Pond
 o(pond.x,pond.y+6,pond.w+17,pond.h+15,'#5c9c45');o(pond.x,pond.y+3,pond.w+10,pond.h+9,'#c79d5e');o(pond.x,pond.y,pond.w,pond.h,'#2f8fc4','#2a6d92',4);o(pond.x,pond.y+6,pond.w-10,pond.h-10,'#46b4e2');o(pond.x-10,pond.y+10,pond.w-44,pond.h-30,'#6fd0ef');
 for(const [x,y] of [[-120,-20],[60,-42],[110,24],[-30,40]])line(`M${pond.x+x} ${pond.y+y}q16 -8 34 0`,'#d3f5ff',4);
 for(const [x,y,z] of [[-90,38,1],[-52,54,.8],[96,-28,.9],[142,-6,.7],[30,56,.8]])at(pond.x+x,pond.y+y,z,()=>{path('M0 0L22 -9A24 12 0 1 1 22 9Z','#5cbd55','#33743f',2.6);if(z>.85){for(let k=0;k<5;k++)o(-4+6*Math.sin(k*1.26),-6-4*Math.cos(k*1.26),5,4,'#ffc2dc','#c96a96',1.2);o(-4,-6,3,2.6,'#ffd84a')}});
 return {g,x:X,y:Y,w,h,main}
}
function outskirts(add,walls){
 const beach=beachGround(),woods=woodsGround();
 // Sunny Beach
 for(let x=1960;x<2700;x+=112)add('palm',x,-1150+(x%3)*17,1.12,x%3);
 for(const [x,y,k] of [[2008,-880],[2012,-560,1],[2006,-250,2],[2010,330],[2006,900,1],[2012,1240,2],[2008,1480],[2010,2000,1],[2262,-930,1],[2300,-330],[2250,470,2],[2330,1120],[2262,1880,1],[2560,-960,2],[2570,1960]])add('palm',x,y,1.06,k||0);
 for(const [x,y,k] of [[2360,-740,0],[2520,-480,1],[2390,190,2],[2560,400,3],[2400,760,4],[2540,1000,0],[2420,1390,1],[2560,1640,2],[2420,1740,3]])add('umbrella',x,y,1,k);
 add('tower',2590,20,1.1);add('castle',2450,-200,1);add('castle',2540,1260,.9);add('castle',2380,560,.8);
 add('surf',2240,-150,1.05);add('surf',2238,800,1.05);add('surf',2240,1590,1.05);add('boat',2600,-740,1);add('boat',2590,1480,1);
 for(const [x,y,s] of [[2650,-1010,1.5],[2590,-1030,1],[2660,2060,1.5],[2600,2075,1.1],[2480,-1040,.9]])add('rock',x,y,s,1);
 add('stop',2226,96,1);add('bench',2224,300,.8);add('bench',2224,-430,.8);add('ball',2470,300,1.1);add('ball',2400,-560,1);
 for(let x=1970;x<2660;x+=105)add('palm',x,2215+(x%4)*9,1.15,x%3);
 // Whispering Woods
 const clear=(x,y,r)=>{c=woods.g.getContext('2d');c.lineWidth=118+r*2;return !c.isPointInStroke(woods.main,x+1900,y-1270)&&Math.hypot((x-camp.x)/1.9,y-camp.y)>112+r&&Math.hypot((x-pond.x)/1.8,y-pond.y)>128+r&&!(Math.abs(x-pond.x)<pond.w+70&&y>pond.y&&y<pond.y+275)&&!(Math.abs(x-camp.x)<235&&y>camp.y&&y<camp.y+250)&&!keep.some(k=>Math.hypot(k[0]-x,k[1]-y)<92)};
 const keep=[...homesInWoods,[-690,1890],[160,1845],[620,1790],[1500,1560],[-1300,1720]];
 seed=205;
 for(let y=1385;y<2160;y+=118)for(let x=-1800+(y%236?0:88);x<1810;x+=176){
  const px=x+(rand()-.5)*60,py=y+(rand()-.5)*44,roll=rand(),kind=Math.floor(rand()*3);
  if(near(px,southGates,150)&&py<1420||px>1560&&py>1590&&py<1880)continue;
  if(roll<.8&&clear(px,py,44))add(roll<.5?'pine':'tree',px,py,1.02+rand()*.26,roll<.5?kind:2+kind%2);
  else if(roll>.72&&clear(px,py,20))add('bush',px,py,.9,2+kind%2)
 }
 for(const [x,y] of [[-1180,1590],[-560,1500],[-140,1500],[250,1770],[560,1470],[760,1880],[1180,1500],[-1010,1900],[1520,1830]])if(clear(x,y,-6))add('berry',x,y,1.12,0);
 for(const [x,y,k] of [[-1040,1480,0],[-250,1560,1],[190,1540,2],[480,1880,0],[820,1480,1],[1130,1760,2],[-660,2050,1],[1010,2030,0],[1460,1990,2],[-1480,1660,0]])add('shrooms',x,y,1,k);
 add('tent',camp.x-168,camp.y-112,1,0);add('tent',camp.x+176,camp.y-108,1,1);add('log',camp.x-150,camp.y+78,.95);add('log',camp.x+152,camp.y+82,.95);add('log',420,1840,1.05);add('log',-1260,1900,1);
 add('rock',pond.x-226,pond.y+58,1);add('rock',pond.x+214,pond.y+66,1.1);add('rock',-60,2060,1.1);add('stop',90,1730,1);
 walls.push([pond.x-pond.w+8,pond.y-pond.h+4,pond.x+pond.w-8,pond.y+pond.h-6],[camp.x-46,camp.y-26,camp.x+46,camp.y+16]);
 for(let x=-1880;x<1950;x+=98)add(x%3?'pine':'tree',x,2292+rand()*20,1.2,2+Math.floor(rand()*2));
 for(let y=1420;y<2270;y+=104)add('pine',-1846+rand()*30,y,1.25,Math.floor(rand()*3));
 for(let y=1400;y<2270;y+=100)if(y<1560||y>1880)add('pine',1850+rand()*24,y,1.2,Math.floor(rand()*3));
 return [beach,woods]
}
// Places in the woods where pets live, kept free of trees.
const homesInWoods=[[-1420,1520],[-1120,1770],[-720,1720],[-250,1880],[-60,1760],[330,1720],[660,1690],[1080,1700],[1490,1690],[-860,2020],[180,2010],[820,2040],[-1540,1960],[1560,1960],[-430,1900],[1000,1460]];
function city(yard=-1,decor=[]){
 let home=yard>=0;seed=home?10:25;
 const W=home?2200:3800,H=home?1600:2540;
 let g=document.createElement('canvas');g.width=W;g.height=H;c=g.getContext('2d',{alpha:false});
 c.translate(W/2,H/2);c.lineJoin=c.lineCap='round';
 c.fillStyle='#a9dc62';c.fillRect(-W/2,-H/2,W,H);
 for(let i=0;i<W*H/9700;i++){
 let x=(rand()-.5)*W,y=(rand()-.5)*H;
 let col=pick(['#b0e368','#b6e66e','#a0d859','#9cd758','#98d755']);
 o(x,y,rand()*100+38,rand()*34+14,col);
 o(x-56,y+18,rand()*60+20,rand()*20+13,col);
 }
 for(let i=0;i<W*H/1600;i++){
 let x=(rand()-.5)*W,y=(rand()-.5)*H;
 const col=pick(['#87ca54','#85ca4e','#77bd52','#d4ee75','#c7eb6c']);
 if(i%5===0)tuft(x,y,.63+rand()*.5,col);
 else if(i%5===1){o(x,y,5,2.8,col,null,0,-.4);o(x+10,y+1,3,2,col)}
 else {b(x,y,rand()*13+3,rand()*4+2,3,col)}
 }
 for(let i=0;i<W*H/13300;i++){
 let x=(rand()-.5)*W,y=(rand()-.5)*H;
 let col=pick(['#fffbea','#ffef62','#fffdf6','#ff9eaa']);
 for(let j=0;j<3;j++)flower(x+rand()*40,y+rand()*20,.42+rand()*.58,col)
 }
 const props=[],walls=[];
 function add(k,x,y,s=1,a=0){props.push({x,y,k,s,a});let [w,h]=({house:[155,104],doghouse:[75,58],tree:[36,25],bush:[39,12],sign:[20,15],bench:[80,27],hydrant:[22,15],fence:[a*13+9,9],pool:[137,56],palm:[15,11],pine:[28,20],berry:[38,13],umbrella:[24,10],castle:[52,16],tower:[52,20],surf:[34,8],boat:[86,18],rock:[42,14],log:[62,14],shrooms:[24,10],tent:[78,30],stop:[12,9],fountain:[104,26],gnome:[14,9],bed:[84,11],statue:[42,14],hay:[46,16]})[k]||[0,0];if(w)walls.push([x-s*w-12,y-s*(2*h)+(['tree','fence','pine','palm','umbrella','tower','surf'].includes(k)?h:0)-4,x+s*w+12,y+12]);}
 function trees(x,y,s=1,t=0){add('tree',x,y,s,t);add('bush',x+58*s,y+8*s,s*.76,(t+1)%4);add('plant',x-58*s,y+10,1.25,'#ff9b90')}
 function cottage(x,y,n){
 add('house',x,y,1,n);
 for(let j of [-1,1]){add('fence',x+124*j,y+62,1,5);add('plant',x+63*j,y+66,.85,'#ffaaab')}
 for(let i=0;i<4;i++){
 let u=x+(i%2?3:-4),v=y+i*24+10;
 b(u-38,v,76,20,8,'#caa269');b(u-38,v-3,76,19,8,'#ffe2a2','#d5ac69',1.4);line('M'+(u-30)+' '+(v+1)+'h38','#fff3bd',2)
 }
 }
 // Trees all around the edge. In town they leave gaps for the lanes to the beach and the woods.
 for(let i=-W/2;i<W/2+95;i+=98){add('tree',i,98-H/2+rand()*44,1.2,i%3?1:2);const y=H/2+15+rand()*19,kind=pick([2,3,1]);if(home||!near(i,southGates,118))add('tree',i,y,1.25,kind)}
 for(let j=-H/2;j<H/2;j+=96){for(let i of [-1,1]){const x=i*(W/2-40+rand()*34),kind=pick([1,2,3]);if(home||i<0||!eastGates.some(g=>j>g-100&&j<g+240))add('tree',x,j,1.3,kind)}}
 if(!home){
 const main=new Path2D('M-1700 62 C-1320 0 -1160 -52 -780 26 S-255 -6 -40 16 S288 2 489 14 S976 55 1177 21 S1433 -32 1700 17 M-80 -1080 C-210 -805 55 -648 0 -428 S22 -81 0 42 C-19 248 -94 372 -11 579 S78 884 15 1070 M-961 -1068 C-844 -820 -973 -390 -945 0 S-862 620 -989 1070 M899 -1070 C1045 -723 853 -225 925 9 S875 748 967 1070 M-1615 -638 Q-551 -577 0 -648 T1650 -621 M-1650 668 Q-1000 577 0 645 T1630 664');
 let extra=new Path2D;extra.ellipse(0,29,251,152,0,0,T);main.addPath(extra);
 const bands=[[222,'#84c452'],[212,'#d8b66d'],[205,'#f2c979'],[190,'#ffe3a1'],[178,'#ffdfa0']];
 const lanes=new Path2D(eastGates.map(y=>'M1600 '+y+'H1960').join('')+southGates.map(x=>'M'+x+' 1040V1330').join(''));
 for(let [w,col] of bands){c.lineWidth=w;c.strokeStyle=col;c.stroke(main);c.fillStyle=col;c.fill(extra);c.lineWidth=w*.9;c.stroke(lanes)}
 c.save();c.lineWidth=170;
 for(let i=0;i<10500;i++){
 let x=(rand()-.5)*3430,y=(rand()-.5)*2100;
 if(c.isPointInStroke(main,x+W/2,y+H/2)||c.isPointInPath(extra,x+W/2,y+H/2)){
 let clr=pick(['#f4c782','#fff1bc','#f7d08b','#ffebaf']);
 b(x,y,rand()*18+4,3+rand()*4,4,clr);
 if(i%3===1)o(x-6,y+7,3,2,clr)
 }}
 c.restore();
 for(let [x,y,r] of [[-104,91,.85],[249,-14,1.77],[-460,32,1.8],[531,84,.9],[16,-273,.37],[-29,320,.16],[1006,85,-1],[-905,252,-2],[600,-652,1]]){
 at(x,y,1,()=>{paw(-9,0,.84,'#edba76',-.25);paw(10,-30,.8,'#edba76',.19);paw(-8,-60,.74,'#edba76',-.14)},r)}
 cottage(-376,-201,1);cottage(374,-207,4);
 trees(-674,-153,1.24,1);trees(635,-120,1.32,0);
 trees(-712,-337,1,2);trees(695,-325,1,3);
 trees(-178,-234,.89,0);trees(164,-225,.94,2);
 add('bush',-562,-119,.95,1);add('bush',-467,-120,.73,3);
 add('bush',236,-124,.75,1);add('bush',518,-116,1,0);
 add('sign',-174,-96,.97);add('hydrant',441,-88,.89);
 add('plant',178,-106,1.2,'#fff887');add('plant',-295,-100,1.05,'#ff949d');
 add('plant',-523,-99,1,'#ffffff');add('plant',308,-125,.9,'#fff761');
 add('fence',-632,218,1,8);
 add('fence',393,232,1,6);add('fence',643,230,1,8);
 trees(-708,265,1.12,2);trees(712,246,1.05,1);
 add('doghouse',-463,329,1.04);add('bowl',-416,362,.9);add('house',-262,404,.86,5);add('plant',-396,412,1,'#fff887');add('ball',-505,392,.79);
 add('pool',494,382,1);add('plant',335,313,1.1,'#ff8898');
 add('bush',-604,331,1.25,0);add('bush',-564,350,.8,1);
 add('bush',642,349,1.26,1);add('bush',701,340,.9,0);
 add('bench',225,291,.94);add('plant',147,300,1.1,'#ff9397');
 trees(-663,493,1.22,1);trees(722,525,1.25,0);
 add('bush',-420,489,1,1);add('bush',-492,470,1.05,2);
 add('bush',209,495,.95,1);add('bush',297,477,1.23,0);
 add('plant',256,420,1.2,'#fff279');
 for(let j of [-1,1]){
 for(let y of [-779,-220,463,1014]){
 const x=j*1318; cottage(x,y,pick([0,1,2,3]));trees(x-210,y+60,.91,3);trees(x+224,y+49,1.04,0);
 }
 for(let x of [300,711]){trees(x*j,-826,1.29,1);trees(x*j,978,1.07,2)}
 add('doghouse',491*j,-792);add('bowl',491*j,-749,.85);
 add('bench',635*j,889);add('hydrant',273*j,863);add('pool',412*j,1031);
 trees(1125*j,305,1,2);trees(1497*j,-426,1.1,1);
 add('bench',1150*j,-445);add('doghouse',1520*j,241);
 add('sign',814*j,-477);add('bush',780*j,-90,1,1);add('bush',110*j,-465,1,0)
 }
 }else{
 const poolYard=yard>=2;
 cottage(0,-258,[2,0,1,3,6,7][yard]);
 for(let j of [-1,1]){
 for(let i=0;i<3;i++){add('fence',(142+i*284)*j,510,1,11);add('fence',(326+i*284)*j,-209,1,11)}
 for(let i=-2;i<=2;i++){trees(j*(703+rand()*50),i*165+40,1.16,pick([1,2,3]));trees(j*(225+rand()*42),-479+i*53,1.3,1)}
 add('bench',524*j,288);
 add('bush',538*j,464,1.25,0);add('bush',423*j,470,1.3,1);
 add('bush',370*j,-146,1,1);add('bush',507*j,-172,.9,3);
 trees(j*510,-53,1.1,j<0?1:0);
 add('plant',322*j,275,1.45,'#ff909a');add('plant',361*j,314,1.2,'#ffda59')
 }
 add('doghouse',-288,-53,1.3);add('bowl',-210,-16,1.08);
 add('ball',-192,216);add('ball',369,73,.84);add('sign',-558,112);
 if(poolYard)add('pool',271,-7,1.15);else{add('doghouse',251,-42);add('bowl',316,-22)}
 if(yard===3){add('doghouse',-437,236);add('doghouse',452,254)}
 if(yard===4){add('berry',-440,230,1.2);add('berry',-330,268,1.1);add('hay',150,-150,1);add('hay',-160,-150,.9);add('log',430,262,1);add('doghouse',500,150,.95)}
 if(yard===5){add('fountain',0,330,1);add('doghouse',-437,226);add('doghouse',452,246);for(const x of [-270,270])add('bed',x,440,.8)}
 if(decor.includes('gnome')){add('gnome',-118,-140,1);add('gnome',-300,120,1.1)}
 if(decor.includes('flowers'))for(const x of [-470,470])add('bed',x,yard===5?380:410,.95);
 if(decor.includes('statue'))add('statue',yard===5?190:0,yard===5?210:380,1.15);
 if(decor.includes('lights'))for(const x of [-400,400])add('lights',x,-196,1,8)
 }
 if(!home)add('stop',-176,128,1);
 // The town map goes on past its edges. Each area has its own piece of ground.
 const grounds=[{g,x:-W/2,y:-H/2,w:W,h:H}];
 if(!home)grounds.push(...outskirts(add,walls));
 const free=home?(x,y)=>Math.abs(x)<=615&&Math.abs(y)<=420:open;
 const box=home?[-W/2,-H/2,W/2,H/2]:[-1900,-1270,3100,2270],land=new Path2D;
 land.moveTo(box[0],box[1]);
 if(home)land.lineTo(box[2],box[1]),land.lineTo(box[2],box[3]);else for(let y=box[1];y<=box[3];y+=20)land.lineTo(shore(y)-16,y);
 land.lineTo(box[0],box[3]);land.closePath();
 return {props,walls,grounds,free,box,land,W:box[2]-box[0],H:box[3]-box[1]}
}
return {city,draw,paint(ctx,k,a,x,y,z){c=ctx;at(x,y,z,()=>arts[k](a))},shore,eastGates,southGates,woodsGate,camp,pond,nutPoints,berryPoints,homesInWoods,sprite,mark(ctx,x,y,z,col,r=0){c=ctx;paw(x,y,z,col,r)}}
})();
