// Jo checks in every minute. Away time is tracked separately for each pet,
// so a pet on a walk never loses a partial minute from an earlier visit.
const jo=actor(-111,-85,-1);
const joJobs=['Refilled the water bowl','Played together','Brushed their coat','Tucked them in for a nap'];
const sitterHere=()=>yard>=0&&!host;
const underCare=b=>!sitterHere()&&(yard>=0||b!==S.buddy);
function checkSitter(offline=false){
 const now=Date.now(),elapsed=Math.max(0,now-S.sitAt);
 S.sitAt=now;
 for(const p of S.pets){
  if(!offline&&!underCare(p.b))continue;
  const duration=p.watch+elapsed,n=Math.floor(duration/60000);p.watch=duration%60000;
  if(n){p.rounds+=n;p.rested=true;p.lastRound=now-p.watch}
 }
}
function showSitter(){
 checkSitter();
 const pets=S.pets,watching=pets.filter(p=>underCare(p.b));
 const status=!pets.length?'I’ll watch your first pet for free!':sitterHere()?'You’re home! I’ll take over when you leave.':!watching.length?'Enjoy your walk! I’m here when you need me.':'I’m looking after '+watching.length+(watching.length===1?' pet':' pets')+(S.owned.length?' at home.':' at daycare.');
 modal('sitter','Pet sitter',
 '<div class="soft">'+pic('sitter',0,'round')+'<div class="detail"><h2>Jo</h2><p>'+status+'</p></div>'+btn('askJo',ico('chat',20)+'Chat','blue narrow')+'</div>'+
 '<p>I check on each pet every minute while you’re out. When you close the game, I watch everyone. After a check, your next care job with that pet pays $5 extra.</p>'+
 (pets.length?'<div class="line"><h3>Care report</h3><span class="green">Free · Automatic</span></div><div id="checks" class="stack"></div>':btn('catch','Find a pet','gold')),'dogs');
 sitterReport()
}
function sitterReport(){
 if(!$('#checks'))return;
 $('#checks').innerHTML=S.pets.map(p=>{
  const last=p.rounds?joJobs[(p.rounds-1)%4]:'No checks yet';
  const state=underCare(p.b)?'Next check in '+Math.ceil((60000-p.watch)/1000)+'s':sitterHere()?'Home with you':'On a walk';
  return '<div class="soft report">'+pic('dog',p.b,'round')+'<div class="detail"><h3>'+nameOf(p.b)+(p.rested?' <small class="green">+$5 ready</small>':'')+'</h3><p>'+state+' · '+p.rounds+(p.rounds===1?' check':' checks')+'</p><p>'+last+'</p></div></div>'
 }).join('');images()
}
setInterval(()=>{if(!document.hidden){checkSitter();sitterReport()}},1000);

function ctxPushJo(){
 ctx.save();ctx.translate(jo.x,jo.y);oval(0,1,39,10,'#73461947');
 drawSitter(ctx,time,time%8<1.7?'wave':'normal');ctx.restore()
}
