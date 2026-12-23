/* ---------- Beach, woods, buses, favors and backyard extras ---------- */
const areaNames={beach:'Sunny Beach',woods:'Whispering Woods'};
let lastArea='town',areaAt=0;
// Say hello the first time someone walks into a new part of the map.
function visitArea(){
 if(yard>=0||time<areaAt)return;areaAt=time+.4;
 const here=zoneAt(player);if(here===lastArea)return;lastArea=here;
 $('#location').textContent=nearestSpot();
 if(here==='town'||S.places.includes(here))return;
 S.places.push(here);const pay=credit(100);save();SND.play('quest');
 reveal({ribbon:'New place',icon:here==='beach'?'sunny':'pin',title:areaNames[here],text:here==='beach'?'Penguins, crabs and capybaras live here. Look for an X in the sand!':'Follow the trail to the campfire. Owls and fireflies come out at night.',pay})
}

/* Trampolines in town, giant mushrooms in the woods and the one from the yard shop. */
tramps.push(...[[-640,1480],[-1250,1650],[590,1960],[1330,1600],[2420,-120],[2390,1290]].map(([x,y],i)=>({x,y,k2:'tramp',k:i<4?'shroom':'',squash:0,star:0})));
const yardTramp={x:250,y:250,k2:'tramp',k:'',squash:0,star:0};
const bouncers=()=>yard<0?tramps:!host&&S.decor.includes('tramp')?[yardTramp]:[];

/* The Paw Bus. It drives across the screen and the town behind it changes. */
const stops=[['Town square',-120,150],['Sunny Beach',2226,140],['Whispering Woods',90,1775]];
let ride=null;
const stopHere=()=>stops.reduce((a,s)=>Math.hypot(player.x-s[1],player.y-s[2])<Math.hypot(player.x-a[1],player.y-a[2])?s:a);
function showBus(){
 const here=stopHere(),far=Math.hypot(player.x-here[1],player.y-here[2])>240;
 modal('bus','Paw Bus','<div class="soft">'+ico('bus',58)+'<div class="detail"><h3>'+here[0]+'</h3><p>'+(far?'Walk up to the sign to catch the bus.':'The bus is free. Pets ride along on your lap!')+'</p></div></div>'+
 (far?btn('tostop','Walk to the stop','gold'):stops.map((s,i)=>s===here?'':btn('ride:'+i,ico('pin',22)+s[0],i===1?'gold':'mint')).join('')))
}
function takeBus(i){
 closePanel();if(ride)return;stopWalk();cancelTrip();ride={at:time,to:stops[i],moved:false};SND.play('bus')
}
const rideTime=1.5;
function drawRide(c){
 const q=clamp((time-ride.at)/rideTime,0,1),w=W/zoom,h=H/zoom,x0=camera.x-w/2,y0=camera.y-h/2,s=Math.max(1.5,h/420);
 // A yellow curtain follows the bus in, then leaves on its own.
 const lead=x0-240*s+(w+480*s)*Math.min(1,q/.55),tail=x0+(w+40)*Math.max(0,(q-.6)/.4);
 c.save();c.fillStyle='#ffd23f';c.fillRect(tail,y0-4,Math.max(0,Math.min(lead,x0+w+4)-tail),h+8);
 c.fillStyle='#ffe27a';for(let i=0;i<5;i++)c.fillRect(tail,y0+h*(.08+i*.2),Math.max(0,Math.min(lead,x0+w+4)-tail),h*.05);
 if(q<.6)Scenery.draw(c,{k:'bus',a:0,x:lead,y:y0+h*.72+Math.sin(time*26)*3,s});
 c.restore()
}

/* Buried treasure on the beach. */
const digs=[];
function digTick(){
 if(digs.length<3&&Math.random()<.004){const x=2230+Math.random()*400,y=-980+Math.random()*2950;if(valid(x,y,20)&&x<Scenery.shore(y)-60&&digs.every(d=>Math.hypot(d.x-x,d.y-y)>500))digs.push({x,y})}
 for(let i=digs.length-1;i>=0;i--){
  const d=digs[i];if(Math.hypot(player.x-d.x,(player.y-d.y)*1.6)>46||player.z>12)continue;
  digs.splice(i,1);cheer(player,'cheer',1);SND.play('gift');FX.dust(d.x,d.y,14);FX.word('Treasure!',d.x,d.y-110,'#ffd23f',1.2);coinShower(d.x,d.y,9,6+rankOf(S.stars)*3);
  if(Math.random()<.3){S.treats+=2;moveButtons();toast('Two treats were buried here, too!','treat')}
  progress(4)
 }
}

/* Neighbors ask for a kind of pet. Catch one and they'll thank you. */
let favorPal=null,nextFavor=40;
const favorKinds=[0,1,2,3,4,5,6,7];
const favorPay=()=>140+rankOf(S.stars)*45+Math.min(40,S.favors)*8;
const aKind=k=>{const w=species[k].label.toLowerCase().replace(/xes$/,'x').replace(/s$/,'');return (/^[aeiou]/.test(w)?'an ':'a ')+w};
function favorTick(){
 if(S.favor){if(favorPal)favorPal=null;return}
 if(favorPal){if(dist(favorPal,player)>1600)favorPal=null;return}
 if(time<nextFavor||S.caught<3||mission||offer)return;
 favorPal=pals.filter(p=>p!==trip?.who&&dist(p,player)<900).sort((a,b)=>dist(a,player)-dist(b,player))[0]||null;
 if(favorPal){favorPal.wants=pick(favorKinds);nextFavor=time+30}
}
function showFavor(){
 const p=favorPal;if(!p)return;stopWalk();
 modal('favor',kids[p.b]+' needs a hand','<div class="soft row">'+pic('neighbor',p.b,'round')+'<div class="detail"><h3>“Could you find '+aKind(p.wants)+' for me?”</h3><p>Catch any '+species[p.wants].label.toLowerCase().replace(/xes$/,'x').replace(/s$/,'')+' in town, at the beach or in the woods.</p></div></div>'+
 '<div class="line"><h3>Thank-you gift</h3><h3 class="green">'+cash(favorPay())+'</h3></div>'+btn('takefavor','I’ll do it!','gold')+btn('nofavor','Not right now'))
}
// The favor you're working on, with a hint and a way out.
function showFavorNote(){
 const f=S.favor;if(!f)return;const what=aKind(f.kind);
 modal('favor','A favor for '+kids[f.who],'<div class="soft row">'+pic('neighbor',f.who,'round')+'<div class="detail"><h3>Find '+what+'</h3><p>Any breed will do. It stays with you as usual.</p></div></div>'+
 '<div class="line"><h3>Thank-you gift</h3><h3 class="green">'+cash(favorPay())+'</h3></div>'+btn('favorhelp','Go to '+what,'gold')+btn('dropfavor','Cancel this favor'))
}
function favorDone(b){
 if(S.favor?.kind!==kindOf(b))return;
 const who=kids[S.favor.who],pay=credit(favorPay());S.favor=null;S.favors++;nextFavor=time+45;
 reveal({ribbon:'Favor done',icon:'heart',title:who+' is so happy!',text:'“That’s just who I was looking for. Thank you!”',pay});showFavorChip();checkBadges()
}
function showFavorChip(){
 const el=$('#favor'),f=S.favor;el.hidden=!f||yard>=0||!!mission;if(el.hidden)return;
 const text='Find '+aKind(f.kind)+' for '+kids[f.who];if(el.textContent!==text){el.innerHTML=pic('dog',species[f.kind].icon,'mini')+'<span>'+text+'</span>';images()}
}

/* Campfire */
let toasted=-99;
function toastSnack(){
 stopWalk();cheer(player,'love',1.6);
 if(time<toasted+45){pop(player,'So cozy!',2);return}
 toasted=time;SND.play('munch');FX.hearts(player.x,player.y-90,8);progress(8);FX.word('S’more! +8 XP',player.x,player.y-170,'#ffb01f',1.1)
}
function drawFire(c){
 const {x,y}=Scenery.camp,f=(i,s)=>Math.sin(time*(7+i)+i*2.1)*s;
 c.save();c.translate(x,y);oval(0,4,62,20,'#5b362533');
 for(let i=0;i<9;i++){const a=i/9*6.283;ART.E(c,Math.cos(a)*46,Math.sin(a)*15,13,9,i%2?'#b9b4c6':'#a29cb2',2.6)}
 oval(0,0,34,10,'#5a3a30');
 for(const s of [-1,1]){c.save();c.rotate(s*.32);c.beginPath();c.roundRect(-36,-13,72,14,7);c.fillStyle='#a9663f';c.fill();c.lineWidth=3;c.strokeStyle='#543123';c.stroke();c.restore()}
 const flame=(w,h,col,k)=>{c.beginPath();c.moveTo(-w,-8);c.bezierCurveTo(-w*1.15,-h*.45,-w*.2+f(k,5),-h*.5,f(k+1,7),-h+f(k,6));c.bezierCurveTo(w*.35+f(k+2,5),-h*.55,w*1.15,-h*.42,w,-8);c.quadraticCurveTo(0,6,-w,-8);c.closePath();c.fillStyle=col;c.fill()};
 flame(30,88,'#ff6a3d',1);c.lineWidth=3;c.strokeStyle='#c43f22';c.stroke();flame(21,64,'#ffa92e',2);flame(12,40,'#ffe66b',3);
 c.restore();if(Math.random()<.12)FX.add('spark',x+span(-14,14),y-span(50,90),{vy:-60,r:4,life:.9,col:'#ffc24a'})
}

function placesTick(dt){
 if(ride){
  if(!ride.moved&&time>ride.at+rideTime*.58){ride.moved=true;const [name,x,y]=ride.to;Object.assign(player,{x,y,until:0,z:0,vz:0});camera.x=x;camera.y=y-57;buddy=null;activePlay=null;messages=[];fx=[];tracked=null;$('#location').textContent=nearestSpot();toast(name,'pin')}
  if(time>ride.at+rideTime)ride=null
 }
 if(yard>=0)return;
 visitArea();digTick();favorTick();
 if(autowalk?.kind==='fire'&&dist(player,autowalk.p)<34)toastSnack();
 const wade=player.x>1900&&player.x>Scenery.shore(player.y)-4;
 if(wade&&player.speed&&!player.z&&Math.random()<dt*9)FX.splash(player.x+span(-14,14),player.y,3)
}
function placesGround(c){
 for(const t of bouncers())if(visible(t)){c.save();c.translate(t.x,t.y);c.scale(1.35,1.35);c.translate(-t.x,-t.y);ART.drawBouncer(c,t,t.squash,time);c.restore()}
 if(yard>=0)return;
 const x1=camera.x+W/zoom/2,y0=camera.y-H/zoom/2-30,y1=camera.y+H/zoom/2+30;
 // Waves roll in and slide back.
 if(x1>2560){
  for(const [phase,col,w] of [[0,'#ffffffd0',9],[2.4,'#e6fbffb0',6]]){
   const q=(time*.22+phase/6.28)%1,reach=70-q*92;c.beginPath();
   for(let y=y0;y<=y1;y+=22)c.lineTo(Scenery.shore(y)+reach+7*Math.sin(y/38+phase),y);
   c.lineWidth=w;c.globalAlpha=Math.min(1,q*4,(1-q)*2.4);c.strokeStyle=col;c.stroke()
  }
  c.globalAlpha=1
 }
 for(const d of digs)if(visible(d)){c.save();c.translate(d.x,d.y);oval(0,2,40,15,'#e3b064');oval(0,0,34,12,'#f0c67c');c.lineCap='round';for(const [w,col] of [[13,'#8c4a2a'],[7,'#ff5a4d']]){c.lineWidth=w;c.strokeStyle=col;c.beginPath();c.moveTo(-17,-6);c.lineTo(17,7);c.moveTo(17,-6);c.lineTo(-17,7);c.stroke()}c.restore();if(Math.random()<.02)ART.twinkle&&FX.add('spark',d.x+span(-26,26),d.y-span(0,26),{r:7,life:.8,col:'#fff3a0'})}
 const p=Scenery.pond;if(visible({x:p.x,y:p.y},340))for(let i=0;i<3;i++){const q=(time*.35+i/3)%1;c.globalAlpha=1-q;oval(p.x-60+i*74,p.y+Math.sin(i*4)*26,8+q*34,3+q*11,null,'#e6fbff',2.6);c.globalAlpha=1}
}
function placesSorted(){
 if(yard>=0)return [];
 const list=[],f=Scenery.camp;if(visible(f,260))list.push({x:f.x,y:f.y+2,draw:drawFire});
 return list
}
// Lights that come on after dark.
function placesGlow(c,n){
 if(yard<0){const f=Scenery.camp;if(visible(f,420))glow(c,f.x,f.y-30,330+Math.sin(time*9)*14,'#ff9a3c',.62*n)}
 for(const p of map.props){
  if(!visible(p,300))continue;
  if(p.k==='lights')for(let i=1;i<8;i++)if(i%4)glow(c,p.x-160+i*40,p.y-100+88*(i%4)/4*(1-(i%4)/4),46,bulbGlow[i%5],.7*n*(.8+.2*Math.sin(time*3+i)));
  if(p.k==='tent')glow(c,p.x,p.y-30,130,'#ffc060',.4*n);
  if(p.k==='stop')glow(c,p.x,p.y-120,120,'#8ac4ff',.34*n)
 }
}
const bulbGlow=['#ff7a6a','#ffd84a','#7adf8a','#6ac8ff','#ff9ad0'];

/* Dress-up. Everything is free except the hats. */
let trying='';
function showWardrobe(){
 const own=S.look,row=(name,html)=>'<h3 class="rowName">'+name+'</h3><div class="swatches">'+html+'</div>';
 const chip=(code,on,color,label)=>'<button class="swatch '+(on?'chosen':'')+'" data-do="look:'+code+'" aria-label="'+label+'" aria-pressed="'+on+'" style="background:'+color+'"></button>';
 const thumb=(code,on,type,n,label,extra='')=>'<button class="wear '+(on?'chosen':'')+'" data-do="'+code+'" aria-label="'+label+'" aria-pressed="'+on+'">'+pic(type,n)+extra+'</button>';
 const hat=hats.find(h=>h.id===trying),at=$('#panel .body')?.scrollTop||0,again=view==='wardrobe';
 modal('wardrobe','Wardrobe','<div class="mirror">'+pic('me',trying||'','hero')+(hat&&!S.hats.includes(hat.id)?'<div class="tryon"><h3>'+hat.name+'</h3>'+(S.money>=hat.price?btn('buyhat:'+hats.indexOf(hat),'Buy for '+cash(hat.price),'gold narrow'):'<p>Costs '+cash(hat.price)+'. You have '+cash(S.money)+'.</p>')+'</div>':'')+'</div>'+
 row('Hats',thumb('hat:none',own.hat==='none'&&!trying,'hat','none','No hat')+thumb('hat:',!own.hat&&!trying,'hat','own','Your usual look')+hats.map(h=>thumb('hat:'+h.id,trying?trying===h.id:own.hat===h.id,'hat',h.id,h.name,S.hats.includes(h.id)?'':'<small>'+cash(h.price)+'</small>')).join(''))+
 row('Outfits',Array.from({length:9},(_,i)=>thumb('outfit:'+i,S.outfits[0]===i,'fit',i,'Outfit '+(i+1))).join(''))+
 row('Haircut',kids.map((_,i)=>thumb('look:cut:'+i,(own.cut<0?S.style:own.cut)===i,'cut',i,'Haircut '+(i+1))).join(''))+
 row('Hair color',hairTones.map((t,i)=>chip('hair:'+i,own.hair===i,t[0],'Hair color '+(i+1))).join(''))+
 row('Skin',skinTones.map((t,i)=>chip('skin:'+i,own.skin===i,t[0],'Skin color '+(i+1))).join(''))+
 btn('plainlook','Back to the original look')+btn('close','Looking good!','gold'),'profile',true);
 for(const el of $$('#panel .swatches')){const on=el.querySelector('.chosen');if(on)el.scrollLeft=on.offsetLeft-el.offsetLeft-el.clientWidth/2+42}
 if(again)$('#panel .body').scrollTop=at
}
function setLook(){save();hud();SND.play('pick');showWardrobe()}

/* Yard shop */
function showYardShop(){
 modal('yardshop','Yard shop','<div class="line"><h3>Your wallet</h3><h3>'+cash(S.money)+'</h3></div>'+(S.owned.length?'<p class="center">Everything you buy shows up in all of your backyards.</p>':'<p class="center">Buy a home first, then make the backyard yours.</p>')+
 yardShop.map((d,i)=>'<div class="card gearCard '+(S.decor.includes(d.id)?'collected':'')+'">'+pic('prop',d.id,'propPic')+'<div class="detail"><h3>'+d.name+'</h3><p>'+d.text+'</p></div>'+(S.decor.includes(d.id)?'<span class="owned">'+ico('check',24)+'Yours</span>':btn('buydecor:'+i,cash(d.price),S.money>=d.price&&S.owned.length?'gold narrow':'narrow',S.money>=d.price&&S.owned.length?'':'disabled'))+'</div>').join(''),'homes',true)
}

function placesDo(k,a,b,code){
 const word=code.split(':')[1];
 switch(k){
 case 'bus':showBus();return true;
 case 'tostop':{const s=stopHere();closePanel();goto({x:s[1],y:s[2]});return true}
 case 'ride':if(stops[a])takeBus(a);return true;
 case 'takefavor':if(favorPal){S.favor={kind:favorPal.wants,who:favorPal.b};cheer(favorPal,'cheer',2);favorPal=null;save();closePanel();showFavorChip();SND.play('quest')}return true;
 case 'favor':showFavorNote();return true;
 case 'dropfavor':S.favor=null;nextFavor=time+60;save();closePanel();showFavorChip();return true;
 case 'nofavor':favorPal=null;nextFavor=time+60;closePanel();return true;
 case 'favorhelp':if(S.favor){const kind=S.favor.kind,p=strays.filter(p=>!p.respawn&&kindOf(p.b)===kind).sort((x,y)=>dist(x,player)-dist(y,player))[0];closePanel();if(p&&yard<0)goto(p,'dog');else toast('None around right now. Check back soon!','paw')}return true;
 case 'wardrobe':trying='';showWardrobe();return true;
 case 'look':{const n=Number(code.split(':')[2]);if(word in S.look)S.look[word]=S.look[word]===n?-1:n;setLook();return true}
 case 'outfit':S.outfits[0]=a;setLook();return true;
 case 'hat':if(!word||word==='none'||S.hats.includes(word)){trying='';S.look.hat=word||'';setLook()}else{trying=word;SND.play('tap');showWardrobe()}return true;
 case 'buyhat':{const h=hats[a];if(!h||S.hats.includes(h.id)||S.money<h.price)return true;S.money-=h.price;S.hats.push(h.id);S.look.hat=h.id;trying='';SND.play('level');progress(0);setLook();return true}
 case 'plainlook':trying='';S.look=plainLook();S.outfits[0]=0;setLook();return true;
 case 'yardshop':showYardShop();return true;
 case 'buydecor':{const d=yardShop[a];if(!d||S.decor.includes(d.id)||S.money<d.price||!S.owned.length)return true;S.money-=d.price;S.decor.push(d.id);SND.play('level');save();hud();if(yard>=0&&!host){const at={x:player.x,y:player.y};visit(yard);Object.assign(player,valid(at.x,at.y)?at:{})}showYardShop();return true}
 case 'rename':renamePet(a);return true
 }
 return false
}
function renamePet(b){
 const p=pet(b);if(!p||b>=neighborBase)return;
 modal('rename','A new name','<div class="center">'+pic(p.gold?'gold':'dog',b,'round','happy')+'</div><form id="renameform" class="stack"><label>What should your '+esc(breeds[b])+' be called?<input id="petname" maxlength="14" autocomplete="off" value="'+esc(nameOf(b))+'"></label><button class="btn gold" type="submit">Save name</button></form>','care:'+b);
 $('#renameform').onsubmit=e=>{
  e.preventDefault();const n=$('#petname'),name=goodName(n.value);
  if(!name){n.setCustomValidity('Use 1–14 letters or numbers.');n.reportValidity();n.oninput=()=>n.setCustomValidity('');return}
  if(name===petNames[b])delete p.name;else p.name=name;save();SND.play('ding');showCare(b);toast('Hello, '+name+'!','heart')
 }
}
