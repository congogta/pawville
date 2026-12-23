// Each speaker cycles through a shuffled set before repeating a line.
const decks=new Map();
function sayNext(key,lines){
 const previous=decks.get(key);
 if(!previous?.bag.length){
  let bag=[...lines];
  for(let i=bag.length-1;i>0;--i){let j=Math.floor(Math.random()*(i+1));[bag[j],bag[i]]=[bag[i],bag[j]]}
  if(bag.length>1&&bag.at(-1)===previous?.last)bag.unshift(bag.pop());
  decks.set(key,{bag})
 }
 const deck=decks.get(key);return deck.last=deck.bag.pop()
}
const specialLines=[
 'My short legs go turbo!','I brought you a soggy stick!','I sing along with sirens.','My curls bounce when I run!',
 'I sniffed out a picnic!','Long dog, big dreams.','Can you count all my spots?','My snore sounds like a tractor!',
 'I’m on squirrel patrol!','I do my zoomies at sunset.','I rounded up three socks!','I’m a cloud with muddy paws!',
 'I can meow a whole song.','My tail is my winter scarf.','I melt into your lap.','I think I own this sofa.',
 'My ears tickle my toes!','I wear white socks every day.','My mane needs a tiny crown!','Check out my little dark nose.',
 'I heard a bag of greens!','My fur has secret swirls.','I’m as fuzzy as a peach.','I need a tiny hair clip!',
 'I’d swim the whole pond for a stick!','I’m not grumpy. This is my happy face.','Blink and I’m already over there.',
 'I have an M on my head. It stands for Meow.','You can’t see me at night. That’s the plan.','My fur takes two hours a day. Worth it.','I’m a rabbit. A very, very big rabbit.'
];
const smallTalk=[
 ['Let’s play fetch!','Who wants a paw shake?','I smell a treat!','Race you to the park!','Scratch behind my ears?','My tail has a mind of its own!'],
 ['I found a box just my size!','I was saving that sunbeam.','My purr has two speeds.','I caught my own shadow!','Time for a catnap.','Is that a feather?'],
 ['Hop along with me!','My nose never takes a break.','I could jump over that flower!','Let’s dig a secret tunnel!','My ears heard a carrot crunch.','Watch me do a binky!'],
 ['Wheek! Is it snack time?','My whiskers are tingling!','Let’s hide in the hay!','I just did a popcorn jump!','My paws are tiny but quick.','I squeak when I’m happy!']
];
// What the new animals say. The order matches the kinds in the species list, from hamsters on.
specialLines.push(
 'My cheeks can hold a whole picnic!','I’m small, but my plans are huge.','I ran a marathon on my wheel!',
 'That sock was like that already.','I’m basically a sleepy cloud.','I can fit in any tube. Any!',
 'Pretty bird! That’s me!','I know the start of nine songs.','My hairdo goes up when I’m happy.','I only fly in pairs. Be my pair?','Whoo’s there? Oh. It’s you!',
 'My house has great door service.','They call me Turbo. I’m working on it.','I’m older than that tree. Nearly.',
 'My toes stick to everything!','I’m small, red and very brave.','I’m always smiling. Always!',
 'I’ve got a tummy made for sliding.','I dress up every single day.','My tail is my best blanket.','I vanish in the snow. Watch!',
 'Prickly outside, squishy inside.','I stand up tall when I’m surprised.','Everything is fine. Have a sit.','Sideways is the best ways!','Make a wish. Go on!'
);
const weatherTalk={
 sunny:['I found a warm patch of sun.','Look at my little shadow!','What a day for a picnic!','It’s nice in the shade.'],
 rainy:['My paws are getting soggy!','Listen to those raindrops.','I see a tiny puddle!','Can we share an umbrella?'],
 windy:['My ears are flying!','That leaf just raced past me!','The breeze smells like apples.','Hold on to your hat!'],
 snowy:['I made tiny tracks!','A snowflake landed on my nose.','Can we build a snow pet?','It’s blanket weather!'],
 storm:['Was that thunder?','Can we snuggle indoors?','That cloud just rumbled!','Stay close to me, please.']
};
const careLines=[
 [['That hit the spot!','I licked the bowl clean!','My tail says thank you!'],['One more throw!','I caught it in midair!','Best game of fetch ever!'],['I smell like bubbles!','I’m all fluffy again!','Time to shake off!']],
 [['Fish is my favorite!','I saved the last bite for you.','That deserves a purr.'],['I got the feather!','Did you see that pounce?','My whiskers are still buzzing.'],['That brush feels lovely.','My coat shines like silk.','Purrfect. No more tangles!']],
 [['Fresh hay! Just what I wanted.','I love the crunchy bits!','Thanks for the tasty hay!'],['I hopped all the way through!','Let’s go through it again!','That was my fastest hop!'],['My fur feels so soft.','You found my favorite spot!','Look at my fluffy cheeks!']],
 [['Those leaves were so crisp!','That was a tasty snack!','More greens tomorrow?'],['I zoomed through the tunnel!','Peekaboo! Here I am!','I found the other end!'],['Now I look extra fluffy.','My whiskers are tidy too!','I’m ready for my portrait!']]
];
const wildTalk=[
 {small:['Tiny feet, big plans!','I hid a seed. I forgot where.','Is there a wheel around here?','Squeak hello!','My cheeks are full. Hang on.'],
  jobs:[['Straight into the cheek pouch!','Seeds! Seeds! Seeds!','I’m saving some for later.'],['Wheel champion!','Did you see me go?','Round and round and round!'],['Sand bath! My favorite!','Squeaky clean!','I’m shiny now!']],
  day:['Busy! I moved nine seeds today.','I ran all night on my wheel. I feel great!'],snack:['One sunflower seed. Or forty.','I can carry snacks in my face. Can you?'],
  play:['Let’s race! I’ll use my ball.','Hide a seed and I’ll sniff it out!'],like:['I like tunnels, seeds and more seeds.'],chat:['How do big animals carry snacks with no cheeks?','I heard a seed drop three streets away.']},
 {small:['Dook dook!','I stole a sock! Chase me!','Do the weasel dance!','Into the tube!','I have so much wiggle today.'],
  jobs:[['Gone in one bite!','Dook dook, yummy!','Snack attack!'],['You’ll never catch me! Dook!','Tunnel time!','I did three flips!'],['I’m slippery now!','I smell a bit less ferrety.','Dook. Wet. Dook.']],
  day:['Wiggly! I danced sideways into a chair.','I found four socks. It’s a very good day.'],snack:['Something crunchy, quick!','Dook! Did you say snack?'],
  play:['Tag! You’re it! No, wait, I am!','Hide something shiny. I dare you.'],like:['I like socks. Mostly yours.'],chat:['I keep my treasure under the sofa. Shh.','If I spin fast enough I turn into a donut.']},
 {small:['Tweet tweet!','I can see your house from up here!','Hello! Hello! Hello!','Up, up and away!','Sing with me!'],
  jobs:[['Peck peck, delicious!','Seeds! Crunch!','A millet spray? For me?'],['Watch my dance!','Ring the bell again!','I can bob to the beat!'],['Splish splash!','Feathers fluffed!','Shower song time!']],
  day:['I sang at sunrise. You’re welcome!','A breeze carried me all over town.'],snack:['Seeds, please! The striped ones.','I’ll trade you a song for a berry.'],
  play:['I’ll whistle and you copy me!','Bet you can’t flap this fast!'],like:['I like bells and being high up.'],chat:['Clouds look soft, but they’re just wet air. I checked.','From up here everyone looks like a hat.']},
 {small:['Slow and steady.','Nice day for a walk.','I’m going somewhere. Eventually.','Hello, friend.','Take your time.'],
  jobs:[['Lettuce. Mmm.','A strawberry! Lovely.','Crunch. Slowly.'],['Wheee. Slowly.','I won the race. Just now.','Best tunnel I ever strolled through.'],['A shiny shell!','Ahh. That’s nice.','You missed no spots.']],
  day:['Peaceful. I looked at one flower all morning.','I walked to the corner. Big day.'],snack:['A strawberry is worth the walk.','Something leafy would be grand.'],
  play:['Let’s race. I’ll see you on Tuesday.','Hide and seek? I bring my own hiding spot.'],like:['I like warm rocks and good company.'],chat:['The snail and I had a race. It was very exciting.','You can live anywhere when you carry your house.']},
 {small:['Ribbit!','Boing! Boing!','Every puddle is my pool!','Is that a fly?','Best rain ever!'],
  jobs:[['Slurp! Got it!','Gulp! Thank you!','That one was extra juicy.'],['Leapfrog! You go first!','I jumped over the ball!','Boing champion!'],['More water? Yes!','Splash me again!','I live for this.']],
  day:['Damp and delightful!','I jumped in six puddles. New record!'],snack:['A fly would hit the spot.','I catch my snacks with my tongue. Beat that.'],
  play:['Leapfrog! I’ll go easy on you.','Let’s see who can jump the farthest!'],like:['I like you a lily lot.'],chat:['My feet are sticky, so I never drop anything.','I sang to the moon and it sang back. Or that was another frog.']},
 {small:['Blub blub!','Wiggle wiggle!','My gills are my hairdo.','Catch my bubbles!','I’m always smiling!'],
  jobs:[['Blub! Tasty!','Nom nom blub.','I smile while I chew!'],['Bubble party!','I popped twenty!','Swim race!'],['This is how I like it. Wet!','Bubbles everywhere!','Ahh, water.']],
  day:['Smiley! Same as every day.','I blew a bubble as big as my head!'],snack:['Something wiggly and small, please.','Blub means yes to snacks.'],
  play:['I’ll blow bubbles and you pop them!','Let’s have a smiling contest. I’ll win.'],like:['I like quiet water and loud bubbles.'],chat:['I can grow my toes back. Cool, right?','Blub means I like you.']},
 {small:['Honk honk!','Waddle waddle!','Belly slide!','I found you a pebble.','Is it snowing yet?'],
  jobs:[['Fish! FISH!','Honk! Delicious!','Down in one gulp.'],['Snowball!','I slid all the way down!','Watch me waddle dance!'],['Colder, please!','My tuxedo is spotless.','Splashy!']],
  day:['Cool! Very cool. That’s how I like it.','I practiced my slide. Ten out of ten.'],snack:['Fish, with a side of fish.','Honk! Is it fish o’clock?'],
  play:['Belly slide race! Ready, set, slide!','You throw the snowball and I’ll duck!'],like:['I like smooth pebbles. Here, have one.'],chat:['Every party is fancy when you wear a tuxedo.','I waddled past a snowman. He seemed nice.']},
 {small:['Yip yip!','Sneaky, sneaky.','My tail is so fluffy!','You can’t catch me!','I know every bush here.'],
  jobs:[['Yip! Berries!','I pretended to steal it.','What a sneaky snack.'],['Pounce!','Tag, you’re it!','I hid it in the leaves!'],['Careful with the tail!','Fluffier than ever.','Yip! Wet nose!']],
  day:['Clever! I solved a gate today.','I snuck past nine people. You saw me, though.'],snack:['Berries, please. I’ll act surprised.','I smelled your sandwich from the grove.'],
  play:['Let’s play sneak! No giggling.','I’ll hide. You’ll never find me. Behind the bench.'],like:['I like moonlight and rustly leaves.'],chat:['What does the fox say? Yip. That’s it.','I left a trail of prints in a circle to confuse you.']},
 {small:['Snuffle snuffle.','Mind the prickles!','Roly-poly!','Leaves make good beds.','I’m a tiny pincushion.'],
  jobs:[['Berries! Snuffle!','Munch munch.','Tiny bites are the best bites.'],['I’m a ball! Wheee!','Careful, prickly high five!','I rolled all the way there!'],['Every spike is clean!','That tickles my tummy!','Snuffle. Bubbles!']],
  day:['Cozy. I found a very good leaf.','I rolled down a hill. Twice!'],snack:['A berry, please. I’ll carry it on my back.','Snuffle! I smell apples.'],
  play:['I’ll curl up and you guess which end is my nose!','Let’s roll down the hill!'],like:['I like crunchy leaves and soft voices.'],chat:['Hugs with me take practice.','I only look grumpy. My tummy is very soft.']},
 {small:['Paws up!','Is that bamboo?','My tail has stripes!','Climb time!','Tumble, tumble!'],
  jobs:[['Bamboo! My favorite!','Crunchy leaves!','Both paws are busy.'],['Hands up! Boo!','I climbed the whole thing!','Tumble champion!'],['Extra fluffy tail, please.','I look so handsome.','Paws up for clean fur!']],
  day:['Sleepy. I napped seventeen hours.','I stood up tall and scared a butterfly.'],snack:['Bamboo, please. The leafy bit.','I eat with both paws. It’s polite.'],
  play:['Let’s climb something! You first. No, me first.','I’ll stand up and you act scared!'],like:['I like high branches and long naps.'],chat:['I’m not a panda, and I’m more orange than red.','A tail with stripes goes with everything.']},
 {small:['No worries.','A bird sat on me. Nice.','You seem nice.','Let’s just relax.','Mmm.'],
  jobs:[['Mmm. Good.','Watermelon? Perfect.','I am at peace.'],['I’ll sit. You play.','This is fun. Mmm.','Put an orange on my head.'],['A hot bath. Yes.','Ahh. Spa day.','So relaxed.']],
  day:['Calm. Like yesterday. Like tomorrow.','I made four friends by sitting still.'],snack:['Watermelon. Take your time.','An orange. One for eating, one for my head.'],
  play:['Let’s play statues. I’m very good at it.','You run. I’ll cheer. Quietly.'],like:['I like warm water and everybody.'],chat:['If you sit still long enough, a duck joins you.','I’ve never been late. I just arrive slowly.']},
 {small:['Click clack!','High claw!','Shuffle shuffle!','Mind my sandcastle!','The sea says hi.'],
  jobs:[['Pinch pinch, yum!','One for each claw!','Seaweed snack!'],['Claw dance!','I pick scissors. I always pick scissors.','Shuffle race!'],['Salty bath, please!','My shell is so shiny!','Bubbles!']],
  day:['Not crabby at all!','I walked all day and ended up over there.'],snack:['Seaweed, please. Extra salty.','I’ll cut the sandwiches!'],
  play:['Rock, paper, scissors! Guess what I pick.','Race you! Sideways only.'],like:['I like the sound of waves in a shell.'],chat:['You walk frontways? Weird.','I waved at someone and they thought I was dancing. So I danced.']},
 {small:['Sparkle sparkle!','Follow the rainbow!','Only true friends can see me.','Wishes do come true!','My horn is tingling!'],
  jobs:[['Mmm, rainbow flavor!','That tasted like birthday.','My horn is glowing!'],['Magic sparkle dance!','I made you a rainbow!','Let’s gallop on the clouds!'],['My mane is so silky!','Glitter everywhere!','What a shiny horn!']],
  day:['Magical, thank you for asking!','I slid down a rainbow this morning.'],snack:['A cupcake with sprinkles, please.','Clouds taste like cotton candy.'],
  play:['Close your eyes and make a wish!','Let’s chase the end of the rainbow!'],like:['I like kind hearts. That’s how I found you.'],chat:['Every rescue makes a new star. I’ve counted them.','You’re a bit magical too, you know.']}
];
for(const k of wildTalk){smallTalk.push(k.small);careLines.push(k.jobs)}
const wildPitch=[1.75,1.55,1.8,.75,.95,1.6,1.15,1.35,1.4,1.3,.7,1.25,1.5];
function petLine(b,job=-1){
 const k=kindOf(b);
 if(job>=0)return sayNext('job'+b+'-'+job,careLines[k][job]);
 const key='talk'+b+S.weather;
 if(!decks.has(key)){
  const first=specialLines[breedId(b)];
  decks.set(key,{bag:[first]});return sayNext(key,[])
 }
 return sayNext(key,[specialLines[breedId(b)],...smallTalk[k],...weatherTalk[S.weather]])
}
let nextTalk=2.5,lastSpeaker=null;
function ambientTalk(){
 if(mission?.game||offer)return;
 if(time<nextTalk||catching||victory||activePlay||messages.length)return;
 const list=(yard<0?[...strays,...(buddy?[buddy]:[])]:petsHere).filter(p=>{
  const x=W/2+(p.x-camera.x)*zoom,y=H/2+(p.y-camera.y-132)*zoom;
  return !p.respawn&&x>Math.min(W*.21,145)&&x<W-Math.min(W*.24,172)&&y>H*.22&&y<H*.77&&
   Math.abs(p.x-player.x)>135&&p!==tracked
 });
 if(!list.length){nextTalk=time+1;return}
 let pool=list.filter(p=>p!==lastSpeaker),p=pick(pool.length?pool:list);lastSpeaker=p;
 const nearby=(yard<0?[...strays,...pals]:petsHere).some(o=>o!==p&&!o.respawn&&Math.abs(o.x-p.x)<154&&o.y<p.y-41&&o.y>p.y-172);
 if(nearby){nextTalk=time+1;return}
 const line=Math.random()<.32?sayNext('air'+S.weather,weatherTalk[S.weather]):petLine(p.b);
 pop(p,line,3.3);nextTalk=time+6.5+Math.random()*2.5
}
