const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)], esc=t=>String(t).replace(/[&<>"']/g,q=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[q]));
const cash=n=>'$'+Math.floor(n).toLocaleString('en-US'),clamp=(n,a,b)=>Math.min(b,Math.max(n,a)), pick=a=>a[Math.floor(Math.random()*a.length)];
// Save IDs 0–7 are the original dogs. Neighbor pets use separate slots.
// Dogs, cats, rabbits and guinea pigs are the originals. Everyone from number 24
// up is drawn by the ART helpers. Saves remember breeds by number, so only ever
// add new ones at the end. [breed, name, colour, accent, pace, how it joins]
const wild=[
 ['hamster','Syrian','Nugget','#e0a96d','#fbf1e2',66],
 ['hamster','Dwarf','Pebble','#b6aea4','#f2efea',70],
 ['hamster','Roborovski','Zippy','#d9b98f','#fbf6ec',84],
 ['ferret','Sable','Bandit','#6b4b33','#e9dccb',88],
 ['ferret','Albino','Marshmallow','#f4efe6','#e8c8c0',86],
 ['ferret','Cinnamon','Noodle','#a5683f','#efd9c0',88],
 ['bird','Parakeet','Kiwi','#5cc85a','#f5e14a',92],
 ['bird','Cockatiel','Mango','#d9d6c4','#f5d24a',88],
 ['bird','Cockatoo','Popcorn','#f8f8f0','#f5e04a',84],
 ['bird','Lovebird','Sweetpea','#7dd36a','#f07a4a',96],
 ['bird','Owl','Hoot','#9a774f','#f1e0bd',86,'call'],
 ['turtle','Box Turtle','Shelly','#6b7a3a','#c9a24a',24],
 ['turtle','Red-eared Slider','Turbo','#4f7a3a','#c94a3a',28],
 ['turtle','Tortoise','Moss','#8a7a4a','#c9b07a',20],
 ['frog','Tree Frog','Lily','#7ed04b','#f4f7b8',74],
 ['frog','Strawberry Frog','Jam','#f0503f','#4a78e0',78,'call'],
 ['axolotl','Pink Axolotl','Bubbles','#ffb3c9','#f0608f',44,'call'],
 ['penguin','Little Penguin','Waddles','#5b7fc4','#ffffff',54],
 ['penguin','Emperor Penguin','Duke','#3c4358','#ffc94d',46,'call'],
 ['fox','Red Fox','Rusty','#f07f34','#fff3e2',94],
 ['fox','Arctic Fox','Frost','#eef4fb','#ffffff',96,'call'],
 ['hedgehog','Forest Hedgehog','Thistle','#8a6446','#f3dcb8',42],
 ['redpanda','Red Panda','Ember','#d9632b','#fff0dc',70,'call'],
 ['capybara','Capybara','Olive','#b0794a','#8f5d36',36,'call'],
 ['crab','Beach Crab','Pinchy','#ff6a4d','#ffd0a8',58],
 ['unicorn','Rainbow Unicorn','Stardust','#ffffff','#ff9ad5',96,'call']
].map(([species,name,pet,color,accent,pace,join],i)=>({i:i+24,species,name,pet,color,accent,pace,call:join==='call',legend:species==='unicorn'}));
const wildScale={hamster:1.5,ferret:1.5,bird:1.52,turtle:1.55,frog:1.5,axolotl:1.55,penguin:1.5,fox:1.5,hedgehog:1.6,redpanda:1.5,capybara:1.72,crab:1.62,unicorn:1.62};
const moods={happy:'happy',sleep:'sleep',scared:'scared',cheer:'happy',dance:'happy',love:'happy'};
function drawWild(c,n,t,speed,facing,mood,gold){
 const br=wild[n],bird=br.species==='bird';
 ART.drawAnimal(c,0,0,br,facing<0?-1:1,speed>0,t,{scale:wildScale[br.species],mood:moods[mood],perched:bird&&!(speed>0),noShadow:true,gold,flee:mood==='scared'&&speed>0})
}
const wildKind=(key,label,icon)=>{
 const start=wild.find(w=>w.species===key).i;
 return {label,start,ids:wild.filter(w=>w.species===key).map(w=>w.i),icon:icon||start,wild:key,draw:(c,n,t,speed,facing,mood,gold)=>drawWild(c,start-24+n,t,speed,facing,mood,gold),breeds:wild.filter(w=>w.species===key).map(w=>w.name)}
};
const species=[
 {label:'Dogs',start:0,icon:0,draw:drawDog,breeds:['Corgi','Golden Retriever','Husky','Poodle','Beagle','Dachshund','Dalmatian','Pug','German Shepherd','Shiba Inu','Border Collie','Goldendoodle']},
 {label:'Cats',start:12,icon:13,draw:drawCat,breeds:['Siamese','Maine Coon','Ragdoll','British Shorthair']},
 {label:'Rabbits',start:16,icon:16,draw:drawRabbit,breeds:['Holland Lop','Dutch','Lionhead','Himalayan']},
 {label:'Guinea pigs',start:20,icon:20,draw:drawGuinea,breeds:['American','Abyssinian','Teddy','Peruvian']},
 wildKind('hamster','Hamsters'),wildKind('ferret','Ferrets'),wildKind('bird','Birds'),wildKind('turtle','Turtles'),
 wildKind('frog','Frogs'),wildKind('axolotl','Axolotls'),wildKind('penguin','Penguins'),wildKind('fox','Foxes'),
 wildKind('hedgehog','Hedgehogs'),wildKind('redpanda','Red pandas'),wildKind('capybara','Capybaras'),wildKind('crab','Crabs'),wildKind('unicorn','Unicorns')
];
// Later additions to the original kinds: [kind, breed, name]. They come after the wild pets.
const cousins=[[0,'Labrador','Buddy'],[0,'Bulldog','Tank'],[0,'Greyhound','Bolt'],[1,'Tabby','Tiger'],[1,'Black Cat','Midnight'],[1,'Persian','Duchess'],[2,'Flemish Giant','Boulder']];
for(const g of species)g.ids??=g.breeds.map((_,i)=>g.start+i);
cousins.forEach(([k,name],i)=>{species[k].ids.push(24+wild.length+i);species[k].breeds.push(name)});
const breeds=[];species.forEach(g=>g.ids.forEach((b,i)=>breeds[b]=g.breeds[i]));
const petNames=['Biscuit','Sunny','Luna','Cloud','Maple','Bean','Dot','Mochi','Scout','Miso','Dash','Waffles','Pearl','Pumpkin','Skye','Smokey','Honey','Domino','Dandelion','Snowdrop','Pip','Truffle','Peaches','Silky',...wild.map(w=>w.pet),...cousins.map(c=>c[2]),'Pepper','Cookie','Rosie','Lucky'];
const neighborBase=breeds.length;
const breedId=b=>b<neighborBase?b:[6,5,3,1][b-neighborBase];
const kinds=breeds.map((_,b)=>species.findIndex(g=>g.ids.includes(b))),kindOf=b=>kinds[breedId(b)],spotOf=b=>species[kindOf(b)].ids.indexOf(breedId(b));
// Pets you name yourself keep that name everywhere.
const nameOf=b=>pet(b)?.name||petNames[b];
// Some breeds only come out at certain times or places. Rescue calls can find them any time.
// breed: [icon, tag, where to look, test]
const haunts={
 34:['moon','Night','Owls fly over Whispering Woods after dark.',()=>nightAt()>.5],
 39:['rainy','Rain','Strawberry frogs hop around the woods in the rain.',()=>wet()],
 40:['rainy','Rain','Axolotls come up by the beach when it rains.',()=>wet()],
 42:['snowy','Snow','Emperor penguins waddle along the beach when it snows.',()=>S.weather==='snowy'],
 44:['snowy','Snow','Arctic foxes play in the woods when it snows.',()=>S.weather==='snowy'],
 46:['pin','Woods','Red pandas live deep in Whispering Woods.',()=>true],
 47:['pin','Beach','Capybaras relax on Sunny Beach.',()=>true],
 49:['star','Rainbow','Unicorns follow rainbows. Look for one after the rain.',()=>time<rainbowEnd],
 54:['moon','Night','Black cats prowl around town after dark.',()=>nightAt()>.5]
};
const wet=()=>['rainy','storm'].includes(S.weather);
const isOut=b=>!haunts[b]||haunts[b][3]();
const callOnly=b=>!!haunts[breedId(b)];
// How quickly each kind wanders, and how high above the feet its speech bubble sits.
const paceOf=b=>wild[breedId(b)-24]?.pace??[63,69,84,57][kindOf(b)];
const talkHeight=b=>({3:85,4:84,5:80,7:74,8:80,9:76,12:76,14:96,15:80,16:128})[kindOf(b)]??109;
function drawPet(c,b,t,speed,facing,mood,gold){
 const g=species[kindOf(b)];
 if(gold&&!wild[breedId(b)-24])return drawGoldPet(c,b,t,speed,facing,mood);
 g.draw(c,spotOf(b),t,speed,facing,mood,gold)
}
// The original pets turn golden by tinting a small off-screen picture of them.
let goldCanvas,goldShape;
function drawGoldPet(c,b,t,speed,facing,mood){
 goldCanvas??=Object.assign(document.createElement('canvas'),{width:360,height:360});
 const g=goldCanvas.getContext('2d'),k=species[kindOf(b)];
 g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,360,360);
 g.lineJoin=g.lineCap='round';g.setTransform(2,0,0,2,180,300);
 k.draw(g,spotOf(b),t,speed,facing,mood);
 g.setTransform(1,0,0,1,0,0);
 // Only color the pet itself: blend the gold in, then trim it back to the pet's outline.
 goldShape??=Object.assign(document.createElement('canvas'),{width:360,height:360});
 const s=goldShape.getContext('2d');s.clearRect(0,0,360,360);s.drawImage(goldCanvas,0,0);
 g.globalCompositeOperation='color';g.fillStyle='#ffb80a';g.fillRect(0,0,360,360);
 g.globalCompositeOperation='soft-light';g.fillStyle='#ffd21e';g.fillRect(0,0,360,360);
 g.globalCompositeOperation='multiply';g.fillStyle='#ffd84a';g.fillRect(0,0,360,360);
 g.globalCompositeOperation='destination-in';g.drawImage(goldShape,0,0);
 g.globalCompositeOperation='source-over';
 c.drawImage(goldCanvas,-90,-150,180,180);
 for(let i=0;i<4;i++){const a=(t*.7+i*.25)%1;ART.twinkle(c,Math.sin(i*2.4+b)*34,-14-(i*29)%66-a*12,Math.sin(a*Math.PI)*9,'#fff6c0')}
}
const kids=['Riley','Mia','Leo','Poppy','Ollie'];
const homes=[
 {name:'Lilac Flats',type:2,cost:300,rate:5,feature:'A garden with two doghouses'},
 {name:'Maple Cottage',type:0,cost:1200,rate:20,feature:'A private yard with two doghouses'},
 {name:'Bayside House',type:1,cost:4000,rate:70,feature:'A doghouse and swimming pool'},
 {name:'Paw Palace',type:3,cost:12000,rate:250,feature:'A pool and three doghouses'},
 {name:'Country Ranch',type:6,cost:45000,rate:500,feature:'A big red barn, a pool and a berry patch'},
 {name:'Hilltop Mansion',type:7,cost:150000,rate:1000,feature:'The grandest home in Pawville, with a fountain'}
];
// A look as four small numbers, for sending to friends.
const packLook=l=>[l.skin,l.hair,l.cut,l.hat==='none'?0:hats.findIndex(h=>h.id===l.hat)+1||-1];
const unpackLook=a=>Array.isArray(a)?{skin:a[0],hair:a[1],cut:a[2],hat:a[3]===0?'none':hats[a[3]-1]?.id||''}:plainLook();
// Things to put in every backyard you own.
const yardShop=[
 {id:'gnome',name:'Garden gnome',price:250,text:'Guards the flowers day and night.'},
 {id:'flowers',name:'Flower beds',price:600,text:'A row of color along the fence.'},
 {id:'lights',name:'String lights',price:1800,text:'They glow when it gets dark.'},
 {id:'tramp',name:'Trampoline',price:3500,text:'Bounce in your own backyard.'},
 {id:'statue',name:'Golden statue',price:9000,text:'A statue of a very good dog.'}
];
// Hats to wear over any hairstyle.
const hats=[
 {id:'party',name:'Party hat',price:100},{id:'flower',name:'Flower crown',price:200},{id:'catears',name:'Cat ears',price:350},{id:'bunny',name:'Bunny ears',price:350},
 {id:'santa',name:'Santa hat',price:500},{id:'cowboy',name:'Cowboy hat',price:800},{id:'froggy',name:'Froggy hat',price:1200},{id:'propeller',name:'Propeller hat',price:1800},
 {id:'wizard',name:'Wizard hat',price:4000},{id:'unihorn',name:'Unicorn horn',price:9000},{id:'crown',name:'Royal crown',price:25000}
];
const tasks=[['Feed','bowl',20,60],['Play','ball',25,75],['Wash','wash',30,90]];
const activities=[
 tasks,
 [['Serve fish','fish'],['Chase a feather','feather'],['Brush fur','brush']],
 [['Fill hay rack','hay'],['Tunnel hops','tunnel'],['Brush fur','brush']],
 [['Serve greens','leaf'],['Tunnel run','tunnel'],['Groom coat','brush']],
 [['Serve seeds','bowl'],['Wheel time','tunnel'],['Sand bath','wash']],
 [['Serve dinner','bowl'],['Tunnel chase','tunnel'],['Brush fur','brush']],
 [['Scatter seeds','leaf'],['Ring the bell','ball'],['Bird bath','wash']],
 [['Serve lettuce','leaf'],['Slow race','tunnel'],['Polish shell','brush']],
 [['Serve bugs','bowl'],['Leapfrog','ball'],['Fill the puddle','wash']],
 [['Serve worms','bowl'],['Blow bubbles','ball'],['Fresh water','wash']],
 [['Serve fish','fish'],['Belly slides','ball'],['Cold bath','wash']],
 [['Serve berries','bowl'],['Play tag','ball'],['Brush tail','brush']],
 [['Serve berries','bowl'],['Roly-poly','ball'],['Warm bath','wash']],
 [['Serve bamboo','leaf'],['Climbing time','tunnel'],['Brush tail','brush']],
 [['Serve melon','leaf'],['Quiet time','ball'],['Hot bath','wash']],
 [['Serve seaweed','leaf'],['Claw dance','ball'],['Salty bath','wash']],
 [['Serve a cupcake','bowl'],['Cloud gallop','ball'],['Brush mane','brush']]
];
const actions=['wave','dance','cheer','love'],actionWords=['waves hello','does a dance','cheers','sends hearts'];
const SAVE='pawville.v2',MAX=1000000,plainLook=()=>({skin:-1,hair:-1,cut:-1,hat:''}),newState=()=>({game:'pawville',look:plainLook(),solo:false,hats:[],decor:[],places:[],favor:null,favors:0,stars:0,calls:0,perfect:0,supers:0,nights:0,golds:0,balloons:0,gifts:0,wins:0,champion:0,combo:0,run:0,lastSuper:-1,treats:3,clock:0,gear:[],badges:[],sets:[],cups:[0,0,0,0],daily:{last:'',day:0},ride:false,music:true,money:0,caught:0,xp:0,fruit:[0,0,0,0],growth:{},cared:0,cleaned:0,sitAt:Date.now(),neighborPets:[0,1,2,3].map(n=>({b:neighborBase+n,until:[0,0,0]})),pets:[],owned:[],buddy:-1,name:'Riley',style:0,outfits:[0,0,0,0,0],weather:'sunny',autoWeather:true,weatherLeft:weatherSpan,skies:planSkies('sunny'),sound:true,saved:Date.now(),stage:0,remain:0,earned:0});
const goals=[['Answer a call','calls',1,150],['Catch 3 pets','caught',3,100],['Care for pets 3 times','cared',3,100],['Pop 5 balloons','balloons',5,150],['Visit the beach or the woods','places',1,150],['Own a home','owned',1,150],['Earn 9 stars','stars',9,400],['Help a neighbor','favors',1,250],['Meet 8 breeds','pets',8,400],['Win a pet race','wins',1,400],['Explore the beach and the woods','places',2,300],['Answer 8 calls','calls',8,600],['Get a hat','hats',1,300],['Catch a golden pet','golds',1,400],['Own 2 homes','owned',2,500],['Care for pets 15 times','cared',15,550],['Meet 20 breeds','pets',20,1200],['Help 5 neighbors','favors',5,900],['Earn 45 stars','stars',45,1500],['Own 4 homes','owned',4,1500],['Meet 35 breeds','pets',35,2500],['Earn 90 stars','stars',90,3000],['Own all 6 homes','owned',6,10000],['Meet all '+breeds.length+' breeds','pets',breeds.length,8000]];
// The breeds of the first Pawville, in the order its saves count them.
const firstBreeds=[50,51,52,6,0,2,3,9,53,12,54,55,13,16,17,18,56,21,23,22];
// Turn a save from the first Pawville into one this game can read.
function fromFirst(old){
 const num=n=>Number.isFinite(+n)?Math.max(0,Math.floor(+n)):0,has=o=>o&&typeof o==='object'?o:{};
 const pets=new Map(),look=has(old.look),stats=has(old.stats),perms=has(old.perms);
 const add=(b,p={})=>{
  const id=num(b)<20?firstBreeds[num(b)]:num(b)+4;if(!(id>=0)||id>=neighborBase)return;
  const now=pets.get(id)||{b:id,rounds:0,rested:true,until:[0,0,0],watch:0,love:0,gold:false};
  if(p.gold)now.gold=true;now.love=Math.max(now.love,num(p.love));
  if(!now.name&&typeof p.name==='string')now.name=p.name;pets.set(id,now)
 };
 for(const p of Array.isArray(old.pets)?old.pets:[])if(p)add(p.b,p);
 for(const b of Object.keys(has(old.album)))add(b);
 const homes={apt:0,town:1,pool:2,ranch:4,mansion:5},lvl=Math.floor(Math.sqrt(num(old.xp)/40)),low=40*lvl*lvl;
 const gear=[['net','net'],['springs','springs'],['sneakers','boots'],['board','scooter'],['golden','rainbow']].filter(([k])=>perms[k]).map(a=>a[1]);
 return {
  game:'pawville',first:true,money:num(old.money),xp:lvl*100+Math.floor(Math.min(.99,(num(old.xp)-low)/(40*(lvl+1)**2-low))*100),
  caught:num(stats.caught),balloons:num(stats.balloons),gifts:num(stats.gifts),wins:num(stats.wins),golds:num(stats.golden),combo:num(stats.bestStreak),earned:num(stats.earned),cleaned:num(stats.scooped),favors:num(stats.helped),
  treats:num(has(old.inv).treats),fruit:['apple','orange','coconut','berry'].map(k=>num(has(old.fruit)[k])),gear,ride:gear.includes('scooter'),
  hats:Array.isArray(old.hats)?old.hats:[],look:{...plainLook(),hat:look.hat||'',skin:nearest(skinTones.map(a=>a[0]),look.skin),hair:nearest(hairTones.map(a=>a[0]),look.hair)},
  style:{long:3,curly:1,bun:1,pony:3,spiky:2}[look.style]??0,decor:Object.keys(has(old.decor)),
  cups:['puppy','silver','gold'].map(k=>num(has(old.cups)[k])).concat(0),
  name:(String(old.name||'').match(/\p{L}+/u)?.[0]||'Riley').slice(0,12),owned:(Array.isArray(old.homes)?old.homes:[]).map(h=>homes[h]).filter(h=>h>=0),
  buddy:-1,sound:old.sound!==false,music:old.music!==false,pets:[...pets.values()],saved:Date.now()
 }
}
// Goals already met by an older save count as done, without paying for them twice.
function skipGoals(s){s.stage=0;while(goals[s.stage]&&(v=>Array.isArray(v)?v.length:v)(s[goals[s.stage][1]])>=goals[s.stage][2])s.stage++}
const goodName=t=>typeof t==='string'&&/^[\p{L}\p{N}][\p{L}\p{N} '’.-]{0,13}$/u.test(t.trim())?t.trim():'';
function checked(data){
 if(data?.v===1&&data.look&&!data.game)data=fromFirst(data);
 const s=newState();
 if(!data||!Array.isArray(data.pets)||!Array.isArray(data.owned)||typeof data.money!=='number')throw Error('This isn’t a Pawville save.');
 const int=(n,max=1e13)=>Number.isFinite(n)?clamp(Math.floor(n),0,max):0;
 for(let k of ['caught','cared','cleaned','stage','xp','earned','saved'])s[k]=int(data[k]);
 // Saves from the older games still load. Their quest lists were different.
 s.favors=int(data.favors);s.solo=data.solo===true;s.places=['beach','woods'].filter(k=>Array.isArray(data.places)&&data.places.includes(k));
 s.hats=hats.map(h=>h.id).filter(h=>Array.isArray(data.hats)&&data.hats.includes(h));
 s.decor=yardShop.map(d=>d.id).filter(d=>Array.isArray(data.decor)&&data.decor.includes(d));
 if(data.look&&typeof data.look==='object')s.look=tidyLook(data.look,s.hats);
 if(data.favor&&species[data.favor.kind]&&kids[data.favor.who]&&data.favor.who>0)s.favor={kind:data.favor.kind,who:data.favor.who};
 for(const k of ['stars','calls','perfect','supers','nights','golds','balloons','gifts','wins','champion','combo','run','clock'])s[k]=int(data[k]);
 s.lastSuper=Number.isInteger(data.lastSuper)?data.lastSuper:-1;s.treats=data.treats===undefined?3:int(data.treats,999);
 s.gear=(Array.isArray(data.gear)?data.gear:[]).filter((g,i,a)=>['net','springs','boots','rope','watch','scooter','rainbow','cape'].includes(g)&&a.indexOf(g)===i);
 s.badges=(Array.isArray(data.badges)?data.badges:[]).filter((g,i,a)=>Number.isInteger(g)&&g>=0&&g<17&&a.indexOf(g)===i);
 s.sets=(Array.isArray(data.sets)?data.sets:[]).filter((g,i,a)=>species[g]&&a.indexOf(g)===i);
 s.cups=s.cups.map((_,i)=>int(data.cups?.[i]));s.ride=data.ride===true;s.music=data.music!==false;
 if(data.daily&&typeof data.daily.last==='string'&&/^[\d-]{0,10}$/.test(data.daily.last))s.daily={last:data.daily.last,day:int(data.daily.day)};
 s.saved=Math.min(Date.now(),s.saved||Date.now());s.remain=int(data.remain,59999);
 s.sitAt=Math.min(Date.now(),int(data.sitAt)||s.saved);
 s.fruit=[0,1,2,3].map(i=>int(data.fruit?.[i],1e7));
 for(const [key,v] of Object.entries(data.growth||{})){
  if(!/^[-.0-9_]+$/.test(key)||!Array.isArray(v)||!v.some(t=>t>Date.now()))continue;
  s.growth[key]=[0,1,2,3].map(i=>int(v[i],Date.now()+60000))
 }
 s.money=int(data.money,MAX);s.style=int(data.style,4);
 if(Array.isArray(data.outfits))s.outfits=s.outfits.map((_,i)=>int(data.outfits[i],8));
 if(typeof data.name==='string'&&/^\p{L}{1,12}$/u.test(data.name))s.name=data.name;
 s.sound=data.sound!==false;
 if(typeof data.weather==='string'&&Object.hasOwn(weatherNames,data.weather))s.weather=data.weather;
 s.autoWeather=data.autoWeather!==false;
 if(Number.isFinite(data.weatherLeft)&&data.weatherLeft>0&&data.weatherLeft<=weatherSpan)s.weatherLeft=data.weatherLeft;
 const skies=data.skies;
 s.skies=Array.isArray(skies)&&skies.length>0&&skies.length<5&&new Set(skies).size===skies.length&&skies.every(k=>typeof k==='string'&&k!==s.weather&&Object.hasOwn(weatherNames,k))?[...skies]:planSkies(s.weather);
 for(const p of data.pets){if(!p||!Number.isInteger(p.b)||!breeds[p.b]||s.pets.some(a=>a.b===p.b))continue;s.pets.push({b:p.b,...(goodName(p.name)&&goodName(p.name)!==petNames[p.b]?{name:goodName(p.name)}:{}),...(p.gold===true?{gold:true}:{}),love:int(p.love,100),watch:int(p.watch,59999),rounds:int(p.rounds),rested:p.rested===true,until:[0,1,2].map(i=>int(p.until?.[i],Date.now()+90000))})}
 for(const p of s.neighborPets)p.until=p.until.map((_,i)=>int(data.neighborPets?.[p.b-neighborBase]?.until?.[i],Date.now()+90000));
 if(s.pets.some(p=>p.b===data.buddy))s.buddy=data.buddy;
 s.owned=Array.from(new Set(data.owned.filter(x=>Number.isInteger(x)&&homes[x])));
 if(data.game!=='pawville'||data.first)skipGoals(s);
 return s
}
let S=newState(),storage=true,moved='';
// Pick up where the player left off, even if that was in one of the older games on this site.
try{
 for(const [key,from] of [[SAVE,''],['animal-rescue.v1','rescue'],['pawville-save-v1','first'],['pawville.v1','rescue']]){
  const a=localStorage.getItem(key);if(!a)continue;
  try{S=checked(JSON.parse(a));moved=from;break}catch(e){if(key===SAVE)localStorage.setItem(SAVE+'.broken',a)}
 }
}catch{storage=false}
const pet=b=>b>=neighborBase?S.neighborPets[b-neighborBase]:S.pets.find(p=>p.b===b), income=()=>Math.min(240,S.caught)+Math.min(360,S.stars*2)+Math.min(120,S.cared)+S.owned.reduce((v,i)=>v+homes[i].rate,0),hearts=b=>Math.floor((pet(b)?.love||0)/20),payout=()=>40+Math.min(50,S.caught)*5,level=()=>Math.floor(S.xp/100)+1;
function credit(amount){let added=clamp(Math.floor(amount),0,MAX-S.money);S.money+=added;S.earned+=added;return added}
function save(){
 S.saved=Date.now();try{localStorage.setItem(SAVE,JSON.stringify(coop?.forSave()||S));storage=true}catch{storage=false}
}
function collectAway(){
 const elapsed=Math.max(0,Date.now()-S.saved),total=elapsed*income()+S.remain;
 S.remain=total%60000;
 let pay=credit(Math.floor(total/60000));save();
 return pay
}
const away=collectAway();
// All sound goes through SND: the tune, the effects and the animal voices.
function audioKey(){
 if(!S.sound&&!S.music)return;
 SND.set({sound:S.sound,music:S.music});SND.init()
}
const soundNames={catch:'catch',coin:'coin',home:'level',emote:'pick',tap:'click',start:'dash',wash:'bath'};
function sound(what){SND.play(soundNames[what]||what)}
function goal(){
 let g=goals[S.stage];if(!g){let n=50+25*(S.stage-goals.length);g=['Catch '+n+' pets','caught',n,1200]}
 let [title,key,num,reward]=g,v=S[key];return {title,key,num,reward,done:Array.isArray(v)?v.length:v}
}
function progress(xp=0){
 let oldLevel=level();S.xp+=xp;
 let bonus=0;
 for(let i=0;i<40;i++){let {done,num,reward}=goal();if(done<num)break;S.stage++;bonus+=credit(reward);S.xp+=25}
 save();hud();
 if(bonus||level()>oldLevel)setTimeout(()=>{toast((bonus?'Quest complete! +'+cash(bonus):'Level '+level()+'!'), 'star');sound('coin')},1600);
}
function rescue(b,times=1,flat){
 let first=!pet(b),pay=credit(flat??payout()*times);S.caught++;
 if(first){checkSitter();S.pets.push({b,love:0,watch:0,rounds:0,rested:false,until:[0,0,0]});shelf=kindOf(b)}
 progress(20);
 return {first,pay};
}
function care(b,i){
 let p=pet(b);if(!p||!tasks[i]||p.until[i]>Date.now())return;
 const [verb,icon,pay,secs]=tasks[i];
 p.until[i]=Date.now()+secs*1000;S.cared++;
 const added=credit((pay+(p.rested?5:0))*(perk('guinea')?1.5:1)*(1+hearts(b)*.1)*(p.gold?2:1));p.rested=false;
 if(b<neighborBase){const before=hearts(b);p.love=Math.min(100,(p.love||0)+4);if(hearts(b)>before){SND.play('ding');toast(nameOf(b)+(hearts(b)>4?' loves you with all 5 hearts!':' has '+hearts(b)+(hearts(b)>1?' hearts':' heart')+' for you now.'),'heart',2600)}}progress(10);sound(i===2?'wash':'coin');
 return added
}
function buy(i){
 const h=homes[i];if(!h||S.owned.includes(i)||S.money<h.cost)return false;
 S.money-=h.cost;S.owned.push(i);progress(50);sound('home');return true
}
