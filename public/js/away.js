function welcome(sum){
 if(!sum)return;
 if(view){toast('Offline earnings +'+cash(sum),'coin');return}
 modal('welcome','Welcome back!','<div class="center stack">'+ico('coin',85)+'<h2 class="green">+'+cash(sum)+'</h2><p>Your pets and homes earned cash while you were away. It’s already in your wallet.</p></div>'+btn('close','Let’s play','gold'))
}
let hiddenAt=document.hidden?Date.now():0;
function hide(){steer=null;if(!hiddenAt){checkSitter();hiddenAt=Date.now();save()}keys.clear()}
function resume(){if(hiddenAt){hiddenAt=0;checkSitter(true);let pay=collectAway();hud();welcome(pay)}}
document.addEventListener('visibilitychange',()=>document.hidden?hide():resume());
addEventListener('hashchange',openInvitation);addEventListener('pagehide',hide);addEventListener('pageshow',resume);
setInterval(()=>{if(!hiddenAt)save()},4500);
