const fruitPoints=[[-36,-151],[31,-114],[-52,-92],[2,-75]];
const fruitTypes=['Apple','Orange','Coconut','Berry'],fruitPrice=[6,6,12,9],fruitIcons=['apple','orange','coconut','berry'];
const plural=i=>fruitTypes[i]==='Berry'?'Berries':fruitTypes[i]+'s';
// Trees carry apples and oranges, palms carry coconuts and bramble bushes carry berries.
const fruitKind=p=>p.k==='tree'?(p.a<2?p.a:-1):p.k==='palm'?2:p.k==='berry'?3:-1,canPick=p=>fruitKind(p)>=0;
const pointsOf=p=>p.k==='palm'?Scenery.nutPoints:p.k==='berry'?Scenery.berryPoints:fruitPoints;
Object.assign(art,{
 apple:'<path d="M32 21Q26 14 31 5" stroke-width="5" fill="none"/><path d="M32 16Q34 3 52 6Q50 21 32 16Z" fill="#81d759"/><path d="M32 20C14 7 -1 28 12 51Q20 64 32 58Q48 64 55 46C64 24 47 9 32 20Z" fill="#ff584c"/><path d="M15 39Q14 27 24 25" fill="none" stroke="#ffddbf" stroke-width="5"/>',
 orange:'<circle cx="32" cy="36" r="24" fill="#ffb52b"/><path d="M14 34Q16 24 24 22" stroke="#ffeda5" stroke-width="5" fill="none"/><path d="M32 14Q38 2 54 6Q49 21 32 14Z" fill="#8de669"/><path d="M36 43h1M44 38h1M43 47h1" stroke="#df7b21" stroke-width="4"/>',
 coconut:'<circle cx="32" cy="34" r="25" fill="#9a5a34"/><path d="M13 30Q18 14 35 14" stroke="#d08e5c" stroke-width="6" fill="none"/><g fill="#5b3625" stroke="none"><circle cx="38" cy="28" r="4"/><circle cx="48" cy="36" r="4"/><circle cx="36" cy="40" r="4"/></g>',
 berry:'<path d="M32 18Q34 6 46 4" stroke-width="5" fill="none"/><path d="M34 14Q18 2 10 14Q22 24 34 14Z" fill="#8de669"/><circle cx="21" cy="32" r="13" fill="#8f62e0"/><circle cx="43" cy="31" r="13" fill="#7a4fd0"/><circle cx="32" cy="47" r="13" fill="#8f62e0"/><path d="M15 28l3-3M37 27l3-3M26 43l3-3" stroke="#e0d0ff" stroke-width="5"/>'
});
art.basket='<path d="M12 35Q16 -20 52 35" fill="none" stroke-width="6"/><g transform="translate(2 2) scale(.57)">'+art.apple+'</g><g transform="translate(24 1) scale(.58)">'+art.orange+'</g><path d="M6 30H58L52 54Q51 59 47 59H17Q13 59 12 54Z" fill="#ed9a4c"/><path d="M18 34L22 54M31 34V54M45 34L42 54" stroke="#ffcf7b" stroke-width="5"/><rect x="3" y="27" width="58" height="9" rx="4" fill="#ffd079"/><path d="M11 45H53" stroke="#a45f33"/>';
const fruitFlight=[],fruitPics=fruitIcons.map(n=>{const a=new Image();a.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(ico(n,80).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));return a});
function treeKey(p){return yard+'_'+p.x+'_'+p.y}
function ripeMask(p){
 if(coop?.active)return coop.fruitMask(p);
 const v=S.growth[treeKey(p)];if(!v)return 15;
 const now=Date.now();let m=0;
 for(let i=0;i<4;i++)if(v[i]<=now)m|=1<<i;
 if(m===15)delete S.growth[treeKey(p)];
 return m
}
function fruitAt(pt){
 let hits=[];
 for(const p of map.props){
  if(!canPick(p)||pt.y>p.y-(p.k==='berry'?-6:33)*p.s||pt.y<p.y-212*p.s||p.k==='palm'&&(pt.y>p.y-92*p.s||pt.y<p.y-176*p.s)||p.k==='berry'&&pt.y<p.y-62*p.s)continue;
  const localX=pt.x+(pt.y-p.y)*groundWeather.bend(p);
  if(Math.abs(p.x+(p.k==='palm'?28*p.s:0)-localX)>(p.k==='tree'?98:p.k==='palm'?46:52)*p.s)continue;
  const mask=ripeMask(p);
  let d=1e4,idx=0;
  pointsOf(p).forEach(([x,y],i)=>{
   const r=Math.hypot(p.x+x*p.s-localX,p.y+y*p.s-pt.y);if((mask&(1<<i))&&r<d){idx=i;d=r}
  });
  hits.push({p,d,idx,mask})
 }
 return hits.sort((a,b)=>a.d-b.d||b.p.y-a.p.y)[0]
}
function pickFruit(pt){
 const hit=fruitAt(pt);if(!hit)return false;
 const {p,idx,mask}=hit,key=treeKey(p);
 if(coop.active){
  if(mask)coop.fruit(p,idx);else toast('This tree is growing more fruit.','basket',1300);
  return true
 }
 if(!mask){const sec=Math.max(1,Math.ceil((Math.min(...S.growth[key])-Date.now())/1000));toast('More fruit in '+sec+'s.','basket',1300);return true}
 const when=S.growth[key]??=[0,0,0,0];when[idx]=Date.now()+60000;
 const type=fruitKind(p);S.fruit[type]++;save();fruitCounter();sound('coin');
 const [x,y]=pointsOf(p)[idx];fruitFlight.push({x:p.x+(x-y*groundWeather.bend(p))*p.s,y:p.y+y*p.s,start:time,type});
 toast('+1 '+fruitTypes[type].toLowerCase()+' in your basket!','basket',1300);
 return true
}
function fruitCounter(){
 const total=S.fruit.reduce((a,b)=>a+b,0);$('#fruitcount').textContent=total>99?'99+':total;$('#fruitcount').hidden=!total
}
function drawFruit(){
 const end=$('#basket').getBoundingClientRect();
 for(let i=fruitFlight.length-1;i>=0;i--){
 const f=fruitFlight[i],u=Math.min(1,(time-f.start)/.72);
 if(u>=1){fruitFlight.splice(i,1);continue}
 const v=u*u*(3-2*u),q=screen(end.x+end.width/2,end.y+end.height/2),x=f.x+(q.x-f.x)*v,y=f.y+(q.y-f.y)*v-116*Math.sin(u*Math.PI);
 let r=(21+9*Math.sin(u*Math.PI))/zoom;
 if(fruitPics[f.type].width)ctx.drawImage(fruitPics[f.type],x-r,y-r,r*2,r*2)
 }
}
const priceOf=i=>fruitPrice[i]*(perk('hamster')?2:1),harvest=()=>S.fruit.reduce((sum,n,i)=>sum+n*priceOf(i),0);
function basket(){
 const total=S.fruit.reduce((a,b)=>a+b,0),worth=Math.min(harvest(),MAX-S.money);
 modal('basket','Fruit basket',
 '<div class="grid fruits">'+fruitIcons.map((icon,i)=>'<div class="soft center stack">'+ico(icon,52)+'<h3>'+plural(i)+'</h3><h2>'+S.fruit[i]+'</h2><small>'+cash(priceOf(i))+' each</small></div>').join('')+'</div>'+
 '<p>Tap fruit to pick it. Apples and oranges grow in town, coconuts on beach palms and berries in Whispering Woods. Everything grows back in one minute.</p>'+
 (total?btn('sell',worth>0?'Sell all for '+cash(worth):'Wallet full','gold',worth>0?'':'disabled'):btn('close','Go picking','mint'))+
 '<div class="line"><p>Your wallet</p><h3>'+cash(S.money)+'</h3></div>')
}
function sellFruit(){
 const room=MAX-S.money;if(room<=0||!harvest())return;
 let sum=0;S.fruit.forEach((n,i)=>{const k=Math.min(n,Math.ceil((room-sum)/priceOf(i)));if(k>0){sum+=k*priceOf(i);S.fruit[i]-=k}});
 const pay=credit(sum);save();hud();closePanel();sound('coin');toast('Sold your fruit! +'+cash(pay),'coin')
}
