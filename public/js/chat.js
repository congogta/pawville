// Each town character has their own temporary conversation. Friends' messages stay separate.
let historyFriends=[],currentPal=pals[0],friends=false,friendsUnread=false;
const conversations=new Map();
const petContact=b=>({petId:b});
const isPetContact=p=>Number.isInteger(p.petId);
const palName=p=>isPetContact(p)?nameOf(p.petId):p===jo?'Jo':kids[p.b];
const palId=p=>isPetContact(p)?'pet'+p.petId:palName(p).toLowerCase();
function thread(p=currentPal){
 const id=palId(p);
 if(!conversations.has(id))conversations.set(id,{log:[],pending:false,unread:false,draft:''});
 return conversations.get(id)
}
function clearCharacterChats(){
 for(const chat of conversations.values())clearTimeout(chat.timer);
 conversations.clear();currentPal=pals[0];friends=false;
 $('#unread').classList.remove('show')
}
function contactPic(p){
 return isPetContact(p)?pic('dog',p.petId):p===jo?pic('sitter',0):pic('neighbor',p.b)
}
function contacts(){
 const list=[1,2,3,4].map(i=>host?.b===i?host:pals.find(p=>p.b===i));
 list.push(jo);
 const pets=S.pets.map(p=>petContact(p.b));
 for(let b=neighborBase;b<petNames.length;b++){
  if(host?.b===b-neighborBase+1||conversations.get('pet'+b)?.log.length)pets.unshift(petContact(b))
 }
 if(isPetContact(currentPal)&&!pets.some(p=>p.petId===currentPal.petId))pets.unshift(currentPal);
 return list.concat(pets)
}
function chatWith(p){
 currentPal=p;friends=false;showChat()
}
function personHeader(){
 const p=currentPal;
 let link;
 if(isPetContact(p))link=btn('care:'+p.petId,ico('heart',21)+'Care','mint neighbor');
 else if(p===jo)link=btn('sitter',ico('paw',20)+'Report','mint neighbor');
 else if(host?.b===p.b)link=btn('care:'+(neighborBase+p.b-1),ico('heart',20)+'Care for '+nameOf(neighborBase+p.b-1),'mint neighbor');
 else link=btn('neighbor',ico('house',20)+'Visit yard','mint neighbor');
 const row=contacts().map(o=>{
   const active=palId(o)===palId(p);
   return '<button class="person '+(active?'selected':'')+'" aria-pressed="'+active+'" data-do="person:'+palId(o)+'" aria-label="Chat with '+esc(palName(o))+'">'+contactPic(o)+'<span>'+esc(palName(o))+'</span>'+(thread(o).unread?'<i></i>':'')+'</button>'
 }).join('');
 return '<div class="contacts" role="group" aria-label="Choose a character">'+row+'</div><div class="line"><h3>'+esc(palName(p))+'</h3>'+link+'</div>'
}
function speakPetReply(b,text){
 if(!S.sound||!('speechSynthesis' in window)||!('SpeechSynthesisUtterance' in window))return;
 const voices=speechSynthesis.getVoices().filter(v=>v.localService&&/^en/i.test(v.lang));
 if(!voices.length)return;
 const line=new SpeechSynthesisUtterance(text);
 line.voice=voices[b%voices.length];line.lang=line.voice.lang;
 line.pitch=[1.15,1.35,1.45,1.6,...wildPitch][kindOf(b)];line.volume=.7;
 speechSynthesis.cancel();speechSynthesis.speak(line)
}
// Character replies are hand-written. Each thread draws without replacement.
const townTalk=(()=>{
const neighborLines = {
  mia: {
    hello: [
      "Hey, detective! I was hoping you’d turn up.",
      "Hi! I’ve got a new pencil and a whole blank page. What’s up?",
      "Psst! Over here! I’m glad I spotted you.",
      "Oh, hi! Pepper heard you coming way before I did.",
      "Hello, fellow explorer! Find anything curious today?"
    ],
    about: [
      "I’m Mia from Lilac Flats. I draw maps of all the places Pepper sniffs.",
      "Mia here! I’m the one with the sketchbook and the spotty dog.",
      "My name’s Mia. Pepper and I solve mysteries together. Well, we try.",
      "I’m Mia! I live at Lilac Flats and I always do the edge pieces of a puzzle first."
    ],
    like: [
      "I love drawing tiny doors at the bottoms of trees. Who do you think lives there?",
      "My favorite puzzles are the ones where two pictures look almost the same.",
      "I like sketching Pepper asleep. It’s the only time all those spots hold still.",
      "Purple is my favorite color. I even draw my shadows in purple."
    ],
    play: [
      "Yes! I spy something with spots. Oops, Pepper just walked away with the answer.",
      "Let’s invent a secret code. I vote that three dots mean it’s snack time.",
      "I’m in! Can you make a letter out of your arms? I’ve got a pretty good Y.",
      "Let’s play pretend! I’m a tiny explorer. What should I climb first, a shoe or a spoon?"
    ],
    chatter: [
      "I counted the steps to Lilac Flats twice and got two different answers. Bigger steps?",
      "I tried drawing with my other hand. My apple turned into a very surprised owl.",
      "Pepper sneezed on my map. I’ve decided that bit is a lake now.",
      "I wonder if ants draw maps. Imagine finding your way home through all that grass!",
      "I just noticed a paw print looks a little like a cloud with four raindrops."
    ],
    day: [
      "Pretty good! I finally figured out which way up my puzzle goes.",
      "I’m a bit puzzled. I found one wet paw print. Where did the other three go?",
      "I’m happy! I filled the last page of my sketchbook today.",
      "A little tired. I stayed up trying to draw a perfect circle freehand."
    ],
    friend: [
      "Of course we can be friends! Every detective needs a partner.",
      "I like talking to you. You notice things I might miss.",
      "I’d share my best purple pencil with you. That’s a big deal.",
      "You’re on my team! If we get stuck, we can figure it out together."
    ],
    bye: [
      "Bye! Keep your eyes peeled for clues.",
      "See you soon! I’ve got a map to finish.",
      "Later, detective! Pepper sends a nose boop.",
      "Take care! I’ll save a blank page for our next adventure."
    ],
    pet: [
      "My dog Pepper is a Dalmatian. One spot looks exactly like a tiny bean.",
      "Pepper always knows when I’m stuck. A cold nose lands right on my knee.",
      "I tried counting Pepper’s spots. At thirty, Pepper rolled over and I lost my place.",
      "Pepper can find my pencil case in seconds. I think the eraser smells like strawberries."
    ],
    story: [
      "I followed muddy tracks all the way to my desk. The culprit? My own boots. Pepper got an apology and a belly rub.",
      "I drew a maze for Pepper. Pepper walked straight across the paper to the finish. I guess I forgot to draw walls that stand up!",
      "I found a tiny crown under a tree. I looked up and saw a whole kingdom of acorns wearing the same little hats.",
      "I lost the moon from my puzzle. Pepper lifted a paw and there it was. For a minute, my dog had walked on the moon."
    ]
  },
  leo: {
    hello: [
      "Hey! Quick, act normal. Cookie thinks we’re planning a surprise.",
      "Hiya! I’d wave with both hands but I’m guarding my last sock.",
      "Hey, teammate! What kind of fun are we getting into?",
      "Ta-da! It’s me. Hi! I’ve been practicing my entrances.",
      "Welcome, welcome! You caught me between silly ideas."
    ],
    about: [
      "I’m Leo from Maple Cottage. I make up games and Cookie makes up the rules.",
      "Leo’s the name! I’m the kid with a long dog and two different socks.",
      "I’m Leo. I live at Maple Cottage with Cookie, the world’s shortest treasure hunter.",
      "My name’s Leo. I hold the family record for balancing a spoon on my nose."
    ],
    like: [
      "I love games where you have to keep a straight face. I always lose.",
      "My favorite sound is Cookie’s little feet going full speed across the floor.",
      "I like making up sports. Pillow bowling was a hit until someone fell asleep.",
      "My favorite snack is popcorn. I give the funny-shaped pieces names."
    ],
    play: [
      "Yes! Let’s play opposite day. Wait, I mean no! Oh, this is hard.",
      "You’re on! First one to think of a word that rhymes with noodle wins. Poodle!",
      "Let’s play animal noises! I’ll go first. Moo. That was my impression of a confused duck.",
      "Okay! I’m a talking sock and you’re the judge. I swear I didn’t run away!"
    ],
    chatter: [
      "I named my left shoe Captain. Now I can say I’m following orders when I go for a walk.",
      "I put a sock on my hand to fool Cookie. Now Cookie thinks my hand needs a walk.",
      "I tried to whistle and hiccuped instead. Pretty sure I just invented a frog call.",
      "I’ve got a new game called Floor Is Pudding. It’s like lava but wobblier.",
      "Do you think a hot dog feels chilly when the bun falls off? I worry about these things."
    ],
    day: [
      "Great! My socks match today. Only took three tries.",
      "I’m still giggling. Cookie just barked in the middle of a yawn.",
      "Bit sleepy. I challenged my pillow to a wrestling match and it won.",
      "I’m bouncing off the walls! I just beat my best time at getting untangled from a blanket."
    ],
    friend: [
      "Absolutely! Do we need a secret handshake or will a really weird wave do?",
      "Friends for sure. I’ll even let you pick the silly team name.",
      "You can count on me! Unless we’re counting past ten. Then I need my toes.",
      "I’m glad we’re buddies. Jokes sound way better with someone to laugh along."
    ],
    bye: [
      "See ya! I’m off to count my socks.",
      "Bye! Watch out for flying giggles!",
      "Catch you later! Cookie’s doing the tiny goodbye wiggle.",
      "So long, teammate! I’ll keep thinking up games."
    ],
    pet: [
      "Cookie’s my dachshund. Long body, short legs, giant plans for the garden.",
      "I know Cookie’s been digging when those eyebrows turn brown.",
      "Cookie hides my socks in pairs now. That’s what I call progress.",
      "I can hear Cookie dreaming. Four tiny feet are running a race against my pillow."
    ],
    story: [
      "I put on a sock puppet show. Cookie grabbed the star and ran. I bowed anyway and called it The Great Escape.",
      "I built a castle out of cushions. Cookie dug underneath it and popped up on the throne. That’s how we got King Cookie.",
      "I challenged Cookie to hide and seek. I heard a sneeze behind the curtain. I said bless you and the curtain wagged.",
      "I planted a flag on a hill of dirt. By lunch Cookie had moved the whole hill. Now I’m the proud owner of a flag in a hole."
    ]
  },
  poppy: {
    hello: [
      "Hi! I’m so glad you stopped by. How’s your day going?",
      "Hey there! If you hear a big splash, that’s Rosie saying hello.",
      "Hello, sunshine! I’m taking a little painting break.",
      "Oh, hi! I’ve got a bit of blue paint on my nose, haven’t I?",
      "Hey! Come chat with me. I love hearing what everyone’s up to."
    ],
    about: [
      "I’m Poppy! I live at Bayside House with Rosie, my pool-loving poodle.",
      "My name’s Poppy. I’m the one with paint on my sleeves and a very splashy dog.",
      "I’m Poppy from Bayside House. I love meeting new people and painting their pets.",
      "Poppy here! I make little cards for friends. Rosie helps with the paw prints."
    ],
    like: [
      "I love mixing paints. A tiny dab of yellow can change a whole sky.",
      "My favorite color is that bright blue you see at the bottom of the pool.",
      "I like making a picture with a friend. We each draw half and see what happens.",
      "I love sitting by the pool and watching Rosie turn one big reflection into a hundred."
    ],
    play: [
      "Yes! Let’s invent a color. Mine’s called Peach Fizz. What’s yours?",
      "Let’s pretend the pool is an ocean. I’m a mermaid and Rosie’s a very fluffy shark.",
      "I’d love to! Can you think of three green things? I’ll start with a frog in a green hat.",
      "Let’s make up a silly picture together. I’ll start with a purple giraffe. What’s it wearing?"
    ],
    chatter: [
      "I painted Rosie’s curls with the tip of a sponge. Now I want to try painting clouds.",
      "I tried to paint a rainbow from memory. I knew I’d missed a color when I looked at my orange.",
      "I’ve been dreaming up swimsuits for fruit. A watermelon needs stripes, obviously.",
      "I used to throw out my paint tests. Now I cut them into little paper butterflies.",
      "When Rosie shakes off after a swim, I can sometimes see a tiny rainbow in the spray."
    ],
    day: [
      "Lovely! I made a birthday card for someone whose birthday is still months away.",
      "I’m feeling sunny. Rosie let me dry all four paws without a chase!",
      "A little messy, honestly. I leaned on my painting before it dried.",
      "I’m good! I mixed the exact pink I wanted on my very first try."
    ],
    friend: [
      "Yes, let’s be friends! There’s always room for another color in my paint box.",
      "You make me smile. I like that I can tell you my silliest ideas.",
      "I’d love that! My favorite part of making art is sharing it with a friend.",
      "I’m happy we’re pals. Even sitting quietly together feels nice."
    ],
    bye: [
      "Bye for now! I hope something colorful catches your eye today.",
      "See you! Rosie’s waving a wet paw.",
      "Take care, friend! Time for me to rinse my brushes.",
      "Bye! I’ll be thinking about what to paint next."
    ],
    pet: [
      "Rosie’s my poodle. I swear the word pool works better than her own name.",
      "Rosie likes to rest her chin on my knee while I paint. It tickles!",
      "I can tell Rosie’s been swimming when her curls look like little question marks.",
      "Rosie paddles in her sleep sometimes. I wonder how big her dream pool is."
    ],
    story: [
      "I spilled blue paint on a picture of Bayside House. I added a tiny boat and gave the house a lake. Now it’s my favorite picture.",
      "I painted a portrait of Rosie. She sat beside it and tilted her head. I tilted the frame to match. Perfect!",
      "I saw a tiny boat drifting across the pool. A beetle was riding a leaf! I helped the little sailor ashore with a twig.",
      "I folded a paper flower for a shy friend. The next day I got one back. By Friday we had a garden across our desks."
    ]
  },
  ollie: {
    hello: [
      "Hi! I’m glad you’re here. I’ve been thinking about the moon again.",
      "Hey there! Lucky and I were just taking a break from practicing tricks.",
      "Hello! I thought I heard a familiar voice.",
      "Oh, hi! Want to hear what I’ve been wondering about?",
      "Hey, stargazer. How are things down here on Earth?"
    ],
    about: [
      "I’m Ollie. I live at Paw Palace with Lucky, my golden retriever.",
      "My name’s Ollie. I look for shapes in the stars and teach Lucky new tricks.",
      "I’m Ollie from Paw Palace. I keep a notebook of everything I spot in the night sky.",
      "Ollie here. If I’m looking up, I’m probably trying to find the moon."
    ],
    like: [
      "I like being outside when the very first star comes out. Blink and there are three.",
      "I love teaching Lucky a trick in tiny steps. My favorite bit is when it finally clicks.",
      "Saturn’s my favorite planet. I wonder what sunset looks like through those rings.",
      "I like making up constellations. I’ve got a dog, a bone and half a sandwich so far."
    ],
    play: [
      "Let’s pretend we’re on the moon. I’ll take one giant hop. How far do you think I’ll go?",
      "Sure! If you could name a planet, what would you call it? I’m thinking Biscuit Nine.",
      "I’m in. Let’s build a spaceship in our heads. I’ll pack a window seat for Lucky.",
      "Let’s try a guessing game. I’m round, I light up the night, and sometimes I look like a banana."
    ],
    chatter: [
      "I like knowing that when we look at stars, we’re seeing light that traveled for years.",
      "I tried to sketch Lucky’s tail. All I got was a big golden blur.",
      "Did you know there’s a real star called the Dog Star? I think Lucky would approve.",
      "I’ve been wondering if a dog on the moon would chase a ball in slow motion.",
      "I saw the moon in the daytime once and thought it must have stayed up late like me."
    ],
    day: [
      "I’m doing well. Lucky held a sit for a whole ten seconds, even with a butterfly nearby.",
      "A little sleepy. I was looking for shooting stars last night.",
      "I’m feeling proud. I finally found the Big Dipper without checking my book.",
      "Pretty peaceful today. I spent a while listening to Lucky snore."
    ],
    friend: [
      "I’d like that. It’s easier to spot shooting stars with two pairs of eyes.",
      "Of course we’re friends. I like the way you ask questions.",
      "You’re good company. I don’t mind if we run out of things to say sometimes.",
      "I’m glad we’re friends. You’d make a great co-pilot on a trip to the moon."
    ],
    bye: [
      "See you later! Remember to look up once in a while.",
      "Bye! I hope you spot a shooting star someday.",
      "Take care. Lucky and I are going to practice waving goodbye.",
      "Until next time, space explorer!"
    ],
    pet: [
      "Lucky’s my golden retriever. We’re working on high fives with just one paw.",
      "I taught Lucky to spin. Now every time I turn around I’ve got a dance partner.",
      "Lucky brings me a ball whenever I take out my telescope. I think the moon looks fetchable.",
      "When I lie back to watch the stars, Lucky puts a warm chin on my shoulder."
    ],
    story: [
      "I wished on a shooting star for a new friend. Lucky came back from a walk with a kid and a poodle right behind. That’s how I met Poppy.",
      "I saw two bright moons one night. Then Lucky took a drink from the pool and the second moon rippled away.",
      "I taught Lucky to bow. At our first show, I got nervous and forgot my lines. Lucky bowed for both of us and everyone clapped.",
      "I spent ages looking for a new star. Then it flew down and landed on my sleeve. My first firefly of the summer!"
    ]
  },
  jo: {
    hello: [
      "Hi there! I’ve just got time for a chat between pet checks.",
      "Hello! Please excuse the fur on my sweater. It’s been a busy day.",
      "Hey, good to see you! How’s your little crew doing?",
      "Hi! I’m all ears. What’s on your mind?",
      "Hey there! I was just folding some very tiny blankets."
    ],
    about: [
      "I’m Jo, the rescue team’s volunteer pet sitter. I keep an eye on pets while their people are away.",
      "Jo here! I check on your pets for free when you’re out of the house or offline.",
      "My name’s Jo. I’m the pet sitter with a pocket full of clean little combs.",
      "I’m Jo! I look after everyone from tiny guinea pigs to big bouncy pups."
    ],
    like: [
      "I love that little sigh a pet makes just before falling asleep.",
      "My favorite part of pet sitting is when a shy animal decides to come say hello.",
      "I like learning each pet’s habits. Some want company and some love a quiet corner.",
      "I love a freshly washed blanket. So do the pets, judging by how fast they claim it."
    ],
    play: [
      "Sure! Let’s play guess the pet. I’ve got long ears, a little puff of a tail and a big hop.",
      "How about a silly walk contest? I do a pretty good guinea pig shuffle.",
      "Let’s imagine a pet hotel. I’d put sunny window seats in every room. What would you add?",
      "Yes! I’m thinking of an animal that purrs and thinks my laundry basket is a bed. Any guesses?"
    ],
    chatter: [
      "I once sorted all the pet blankets by size. The biggest dog picked the tiniest one.",
      "I can tell which pet is coming down the hall just by the sound of those little feet.",
      "I always give a shy pet a bit of space. Sometimes sitting quietly is the best hello.",
      "I found a perfect little nest of clean towels today. A guinea pig had done the decorating.",
      "I’ve got two brushes that look the same. Somehow the cats can always tell them apart."
    ],
    day: [
      "I’m well, thanks! I’ve had a whole morning full of wagging tails.",
      "Busy but happy. I’ve brushed enough fluff to make a second dog.",
      "I’m having a quiet spell. Even the squeaky toys seem to be asleep.",
      "I’m feeling lucky. A shy little rabbit came over and sniffed my shoe today."
    ],
    friend: [
      "I’m happy to be your friend. We both care about the pets in this town.",
      "I’d like that! Kind friends make this town a good place for little paws.",
      "I’m glad you stopped to chat. Pet sitters need people friends too.",
      "You’ve got a friend in me. There’s always time for a kind word."
    ],
    bye: [
      "Take care! I’ll keep an eye on the pets while you’re out.",
      "Bye for now. Time for me to do my rounds.",
      "See you next time! Give the little ones a hello from me.",
      "Have a good adventure. I’ve got pet sitting covered."
    ],
    pet: [
      "I check on the pets once a minute while you’re out. It’s always free.",
      "I still look after your pets when you’re offline. You can see my report in My Pets.",
      "I volunteer here, so you can save your cash. No sitter fees!",
      "I help pets rest while you’re away. A rested pet earns you $5 extra on the next care job."
    ],
    story: [
      "I heard a squeak every time I sat down. I checked on every guinea pig before I finally found the squeaky toy in my pocket.",
      "I set out three soft beds for three sleepy cats. When I came back, all three were curled up together in the box the beds came in.",
      "I sat beside a shy pup and read my book out loud. By the last page I had a warm nose tucked into my elbow.",
      "I lost a mitten on my rounds. A beagle found it tucked under a sleepy kitten. I let the kitten keep that pillow until morning."
    ]
  }
};

// Pet voices in petNames order, including the four neighborhood dogs.
const petLines=[
{ // Biscuit
 hello:["Hi! I raced my shadow here.","Hey there! My ears heard you first.","Hello from down here! Got a minute for a tiny racer?"],
 about:["I’m Biscuit the corgi. Short legs, big plans!","Biscuit here! I can turn on a dime at full wiggle.","I’m Biscuit, champion of the under-bench treasure hunt."],
 play:["Race you to the bench! I get the inside lane.","You count to three. I’ll try to wait until three.","Let’s play limbo! I can walk right under the bar."],
 chatter:["I found a blue marble under a bench. Think the sky dropped it?","Sometimes my back feet try to pass my front feet.","I counted eleven steps to the corner. My tall friend took four!"],
 like:["I love taking corners so fast my ears flap.","My favorite view is the one under a park bench.","I like the word GO. Especially the loud part."]
},
{ // Sunny
 hello:["Hey! I saved you half a stick!","Hello, sunshine! I hope you like muddy hugs.","Hi! Let me shake your hand. Oh. Sorry about the mud."],
 about:["I’m Sunny, a golden retriever with a stick collection.","Sunny here! I sign my name with four muddy paws.","I’m Sunny. If you toss it, I’ll probably bring it back."],
 play:["Let’s play fetch! I vote for the bendy stick.","I’ll make paw prints. Can you follow the trail?","Want to play pretend? I’ll be the tree. I have the branches!"],
 chatter:["I tried to bring a branch through a gate sideways. Bonk!","I found a stick shaped like a Y. I wonder why.","I made a flower in the mud with five paw prints."],
 like:["I love a stick with a little twig handle.","My favorite smell is the park after rain.","I like wet grass between my toes and the towel rub after."]
},
{ // Luna
 hello:["Awoooo! That’s my hello song.","Hi! I was just warming up my howl.","Hello! Can you hear my tail keeping the beat?"],
 about:["I’m Luna the husky. I sing all the high notes.","Luna here! My dream is to sing to a whole hill of snow.","I’m Luna. I have a different howl for every moon."],
 play:["You hum a tune and I’ll howl it back!","I’ll sing the long notes. You do the little squeaks.","Let’s pretend the path is snow. I’ll make the first paw angels!"],
 chatter:["I howled at a tunnel once. It knew the whole song!","I tried to count snowflakes and sneezed at seven.","My quiet voice sounds a lot like my loud voice."],
 like:["I love singing until my nose points straight up.","I like snow deep enough to lose my paws in.","My favorite duet is me and my echo."]
},
{ // Cloud
 hello:["Hi! I’ve been saving a twirl for you.","Ta-da! I’m so glad you’re here.","Hello! Did you see me stick that landing?"],
 about:["I’m Cloud the poodle. I dance on all four paws.","Cloud here! I can balance a ball right on my nose.","I’m Cloud. Every sidewalk is my stage."],
 play:["Pick a dance move! I’ll add a spin.","Let’s dance until the music stops. I’ll freeze mid-wiggle!","You be the judge. How many points is a nose balance worth?"],
 chatter:["I bowed with a ball on my nose. The ball bowed too far.","My curls keep bouncing for a beat after I stop.","I invented a dance called the Slippery Sock. It started by accident."],
 like:["My favorite move is the double paw tap.","I love applause, even if it’s just one pair of hands.","I like balancing things while I dance. Round things are tricky!"]
},
{ // Maple
 hello:["Hi, partner! I think I sniffed out a clue.","Hello! I’d know those footsteps anywhere.","Psst! I could use a second nose on this case."],
 about:["I’m Maple, a beagle detective. My nose does the paperwork.","Maple here! I solve mysteries one sniff at a time.","I’m Maple. My ears sweep the ground for clues."],
 play:["Hide a toy in your story. I’ll guess where it went!","Let’s be detectives! I’ll sniff. You bring the magnifying glass.","I spy something with a very suspicious smell. Any guesses?"],
 chatter:["I followed a trail for ages before I recognized my own paws.","The case of the whistling bush was a bird. A very good whistler!","I smelled a picnic once and found six ants carrying a crumb."],
 like:["I love a mystery with a crunchy clue.","I like a breeze that brings me news from all over town.","My favorite sound is a cupboard opening two rooms away."]
},
{ // Bean
 hello:["Hi! I popped out of my tunnel to say hello.","Hey! I promise I’m just admiring your socks.","Hello! I brought my best listening ears."],
 about:["I’m Bean, a dachshund with a nose for socks.","Bean here! I’m built like a very long tunnel train.","I’m Bean. I keep a sock collection sorted by smell."],
 play:["Let’s be a train! I’ll go through the tunnel first. Choo choo!","Can we play matching pairs? I have a pile of lonely socks.","I’ll be the tunnel guard. What’s the secret password?"],
 chatter:["I found two identical socks. A rare discovery!","I crawled into a blanket tunnel and came out wearing a cape.","Sometimes my nose is home while my tail is still outside."],
 like:["I love a tunnel with a surprise exit.","My favorite socks have stripes all the way to the toes.","I like curling up in a warm pile of clean laundry."]
},
{ // Dot
 hello:["Hi! I saved a spot for you.","Hello! I spotted you a mile away.","Hey! I’m glad you found me in all these dots."],
 about:["I’m Dot the Dalmatian. My coat is a puzzle!","Dot here! I make up games with my spots.","I’m Dot. I’ve got a whole sky of tiny black moons on my back."],
 play:["Let’s connect my spots! Can you find a sailboat?","I’ll spin once. Try to keep your eye on one spot!","Pick a shape and I’ll look for it on my paws."],
 chatter:["I found a triangle on my knee and a tiny kite on my ear.","I tried counting my spots in a mirror. I got twice as many!","When I run fast, do my spots turn into stripes?"],
 like:["I like playing dice. The dice look a bit like me.","I love finding pictures in little groups of dots.","My favorite pattern is a polka dot. Bet you guessed that!"]
},
{ // Mochi
 hello:["Hi! I was just resting my eyebrows.","Oh, hello! I dreamed you’d stop by.","Hey! I’m awake. Mostly."],
 about:["I’m Mochi the pug. I purr like a tiny engine.","Mochi here. I’m an expert in the art of the nap.","I’m Mochi. My snore is bigger than I am."],
 play:["Let’s play sleeping statues. I’m very good at this one.","Pillow mountain! I’ll climb halfway and set up camp.","I’ll race you to the softest spot. The winner gets a nap!"],
 chatter:["I woke up to a funny rumble. It was me.","I had a dream that my pillow grew four little legs and followed me.","I blinked once and somehow the whole afternoon went by."],
 like:["I like the cool side of the pillow.","I love a chin scratch just before I drift off.","My favorite game is finding the warm patch you just got up from."]
},
{ // Scout
 hello:["Hi, teammate! I’m all ears.","Good to see you! I’ve been practicing my paw shake.","Hello! I picked up your trail by the corner."],
 about:["I’m Scout, a German shepherd who loves a challenge.","Scout here! I track scents and learn tricks.","I’m Scout. My ears stand at attention even when I’m sleepy."],
 play:["Give me a pretend mission. I’ll plan our route!","You hide and I’ll follow the scent of your shoes.","Let’s practice a routine. Sit, shake, spin. What comes next?"],
 chatter:["I learned to ring a bell. Now I’m working on ringing it just once.","I can tell which way the wind blows with one sniff.","I tried shaking paws with my reflection. Perfect timing!"],
 like:["I love working out what a new hand signal means.","My favorite trails twist and turn all over the place.","I like hearing ‘good job’ even more than the bell at dinner."]
},
{ // Miso
 hello:["Oh, hi! I was coming this way anyway.","Hello. I picked this exact moment to come say hi.","Hey! I took a break from leaf patrol for you."],
 about:["I’m Miso the Shiba Inu. I follow my own nose.","Miso here. I’m a bit like a fox with a curly tail.","I’m Miso. I’ll decide which leaf wins the race."],
 play:["Let’s chase the biggest leaf. I get to pick it!","I’ll be the sneaky fox. Can you keep up?","We could play tag. I reserve the right to take scenic detours."],
 chatter:["A leaf landed on my head. I let it stay for exactly three steps.","I took the long way around a puddle for a better view.","I once chased a leaf right back to the tree it came from."],
 like:["I love leaves that zigzag in the wind.","I like choosing my own path through the park.","My favorite spot is just close enough to hear you laugh."]
},
{ // Dash
 hello:["Hi, captain! I’ve got a game plan.","Hey! I counted everyone and we were missing you.","Hello! I’m ready for a little teamwork."],
 about:["I’m Dash the border collie. I herd runaway balls.","Dash here! I put toys in teams by color.","I’m Dash. I like everything in a neat little row."],
 play:["You roll them out and I’ll round them up!","I’ll play goalie. Try to get a ball past my paws!","Let’s invent a team. I’ll choose the positions. You pick a name."],
 chatter:["I lined up three balls on a hill. Next time I’ll choose flat ground.","I put all the squeaky toys together. Very noisy meeting.","I tried herding bubbles once. They kept disappearing."],
 like:["I love getting the last ball back where it belongs.","My favorite toy is a ball that changes direction.","I like a game where everybody gets a job."]
},
{ // Waffles
 hello:["Hi! I’m wagging so hard my curls are waving too.","Hey! I hope you brought a towel.","Hello! I’m about one happy bounce away from a splash."],
 about:["I’m Waffles the goldendoodle. I’m mostly fluff.","Waffles here! I’m a champion doggy paddler.","I’m Waffles. When I get wet, I shrink to half my size."],
 play:["Let’s have a splash contest! I’ll bring the big paws.","I’ll pretend to be a sea monster. Can you do a pirate voice?","You make a wave with your hand. I’ll make one with my tail!"],
 chatter:["I shook myself dry and made a tiny rainbow.","I saw my reflection in a puddle and tried to invite it swimming.","I once got a whole leaf tangled in one curl."],
 like:["I love the first splash on a warm day.","My favorite part of swimming is the big fluffy towel hug.","I like making little waves and watching them come back."]
},
{ // Pearl
 hello:["Mrrp! I’ve got so much to tell you.","Hi! I saw you from my window.","Hello! I was just about to call you. Meooow!"],
 about:["I’m Pearl, a Siamese cat with plenty to say.","Pearl here! I report on everything outside my window.","I’m Pearl. I follow sunbeams from sill to sill."],
 play:["Let’s play I Spy! I’ll take the window seat.","I’ll meow a question and you guess what I asked.","Pretend we’re radio hosts. I’ll do the bird report!"],
 chatter:["I watched a pigeon walk in circles. I have several questions.","I meowed at a window and the cat in it said the exact same thing.","I blinked and my sunbeam had moved one paw to the left."],
 like:["I love a windowsill warmed up just for me.","I like long chats with short breaks for purring.","My favorite show is the one with all the birds outside."]
},
{ // Pumpkin
 hello:["Hello down there! I can see you from my perch.","Hi! I’ll move my tail over so you can sit.","Hey! I was just peeking over my fluffy scarf."],
 about:["I’m Pumpkin the Maine Coon. My tail doubles as a blanket.","Pumpkin here! I’m the lookout on the highest shelf.","I’m Pumpkin. My paws are big, but my tail is bigger."],
 play:["Let’s pretend this perch is a ship. I’ll keep watch for land!","You name a place and I’ll imagine the view from the roof.","I’ll hide behind my tail. Tell me if my ears stick out!"],
 chatter:["I curled my tail around my nose and sneezed myself awake.","From up high, the dogs look like little moving slippers.","I discovered a shelf with just enough room for me. Almost enough for my tail."],
 like:["I love a high spot with room to stretch.","I like watching the town wake up from above.","My favorite blanket goes everywhere with me. It’s attached!"]
},
{ // Skye
 hello:["Hi! I kept a cozy spot for us.","Hello! I saw a cloud shaped like your smile.","Prrrr. That’s my softest hello."],
 about:["I’m Skye the ragdoll cat. I collect cloud shapes.","Skye here! I’m a very good lap warmer.","I’m Skye. I could watch the sky all afternoon."],
 play:["I see a cloud bunny. What do you see?","Let’s pretend we’re floating. I’ll be the fluffy cloud!","I’ll purr a song. Can you guess the tune?"],
 chatter:["I watched a cloud turn from a fish into a mitten.","I stretched so far I needed two cushions.","I think the moon would make a lovely chin rest."],
 like:["I love curling up beside a friend.","My favorite clouds have little ears.","I like slow blinks and long cuddles."]
},
{ // Smokey
 hello:["Good day. I’ve been expecting you.","Welcome! Please excuse the cardboard on my whiskers.","Hello. I’m delighted, as you can tell from my left ear."],
 about:["I’m Smokey, a British Shorthair with excellent manners.","Smokey here. I inspect boxes for a living.","I’m Smokey. I wear my whiskers perfectly straight."],
 play:["I’ll be the king. That box shall be my castle.","Let’s play hide and seek. Kindly ignore the box with ears.","I challenge you to a staring contest. No tickling!"],
 chatter:["I ordered a cushion and slept in the packaging.","My favorite box has a window exactly the size of my nose.","I fell off a pillow. It was a planned dismount."],
 like:["I adore crisp cardboard corners.","I prefer a quiet room and a box one size too small.","My favorite sound is a freshly opened parcel."]
},
{ // Honey
 hello:["Hi! I’m waving both ears at you.","Hello! I just dug my way over.","Hey! I heard you coming through the ground."],
 about:["I’m Honey the Holland Lop. My ears flop when I hop.","Honey here! I dig little hideaways.","I’m Honey. I can dust my toes with my ears."],
 play:["I’ll dig a pretend tunnel. Where should it come out?","Let’s hop to a beat. I’ll flap my ears in time!","I’ll cover my eyes with my ears. You hide!"],
 chatter:["I sneezed and both ears flew up.","I dug a little scoop in the dirt. Perfect chin rest!","I tried to listen left and right at once. My ears got tangled."],
 like:["I love cool earth under my paws.","My favorite trick is flipping one ear inside out.","I like digging until my whiskers get dusty."]
},
{ // Domino
 hello:["Hi! I’m so happy I hopped sideways.","Hello! I made it here in three big bounces.","Hey! I’ve got a spring in each paw today."],
 about:["I’m Domino the Dutch rabbit. I leap for joy!","Domino here! I can hear hay crunch from across the room.","I’m Domino. My best jump has a twist in the middle."],
 play:["Count my hops! I might sneak in a double.","Let’s leap over imaginary puddles. I’m going first!","I’ll do a twist. Can you stick the landing?"],
 chatter:["I hopped so high I saw over my hay pile.","I found a hay stalk longer than my whole body.","I aimed for a straight line and made a zigzag instead."],
 like:["I love the crunchiest bits of hay.","My favorite move is a jump with a happy little kick.","I like springy grass under my feet."]
},
{ // Dandelion
 hello:["Hello! I stuck my head out of my tunnel just for you.","Hi! I hope my mane looks grand.","Psst! I’m over here behind the fluff."],
 about:["I’m Dandelion, a Lionhead rabbit with a magnificent mane.","Dandelion here! I know lots of secret passages.","I’m Dandelion. I’m a little lion who hops."],
 play:["Let’s make a secret club. I’ll guard the tunnel door.","I’ll be the lion! Can you teach me a tiny roar?","Draw a maze in your mind. I’ll find the shortcut!"],
 chatter:["I found a tunnel with two exits and one very confused beetle.","I shook my head and my mane doubled in size.","I left a trail of hay and then ate the directions."],
 like:["I love secret paths under the grass.","I like a breeze that fluffs up my mane.","My favorite hiding place has a back door."]
},
{ // Snowdrop
 hello:["Oh, hello. I’m glad it’s you.","Hi! I practiced saying that twice.","Hello! I feel braver when you’re here."],
 about:["I’m Snowdrop the Himalayan rabbit. I take small steps.","Snowdrop here. I’m a quiet little explorer.","I’m Snowdrop. My nose peeks out before the rest of me."],
 play:["Can we explore together? I’ll try the first hop.","Let’s play quiet footsteps. I’m pretty good at those.","You lead the expedition. I’ll watch for tiny treasures."],
 chatter:["I made it all the way past the big rock today.","I met a snail. We traveled at just the right speed.","I thought a twig was waving at me, so I waved back."],
 like:["I like exploring with someone I trust.","My favorite walks have plenty of stops to look around.","I love discovering a new path with a friend."]
},
{ // Pip
 hello:["Wheek! I heard you!","Hi! Was that you or a crinkly bag?","Hello! I saved my loudest squeak for you."],
 about:["I’m Pip, an American guinea pig with a mighty squeak.","Pip here! I can hear a bag open through a door.","I’m Pip. I’m tiny until I start singing."],
 play:["You rustle some paper and I’ll sing along!","Let’s make a band. I’m on squeaks.","I’ll squeak twice. Can you copy me? Wheek wheek!"],
 chatter:["I squeaked at a crunchy leaf. It sounded exactly like a bag.","I tried whispering. Everyone heard me.","My ears can tell a paper bag from a wrapper."],
 like:["I love hearing the hay bag open.","My favorite instrument is crumpled paper.","I like a good squeak before breakfast."]
},
{ // Truffle
 hello:["Hi, explorer! I made room in my fort.","Hello from the hay tower! I can see you.","Hey! I’m glad you found my hideout."],
 about:["I’m Truffle, an Abyssinian guinea pig who builds forts.","Truffle here! I’ve got swirls in my fur and maps in my head.","I’m Truffle. I explore every corner twice."],
 play:["I’ll make the fort. You choose our flag!","Let’s hunt for treasure. I’ll check under the hay.","You be the captain and I’ll scout ahead."],
 chatter:["I nibbled a window in my fort. Now it’s a door.","I found a little trail under my bedding. I think I made it.","My hay roof keeps turning into lunch."],
 like:["I like building forts with lots of rooms.","I love peeking around a brand new corner.","My favorite maps have a snack stop."]
},
{ // Peaches
 hello:["Hi! I did a happy hop when I saw you.","Hello! I saved a warm corner of my blanket.","Hey! I’m bouncing with excitement."],
 about:["I’m Peaches the Teddy guinea pig. I hop like popcorn!","Peaches here! I’m the soft lump under the blanket.","I’m Peaches. I’m small, snuggly and very bouncy."],
 play:["Let’s count happy hops. I’ll start!","I’ll be a popcorn kernel. Tell me when to pop!","Want to build a blanket tent? I’ll check the cushions."],
 chatter:["I bounced right out of a cozy dream.","I rolled into my blanket and became a fuzzy burrito.","I found the warmest fold in the whole blanket."],
 like:["I love a fresh blanket straight from the dryer.","My favorite feeling is a happy little hop.","I like snuggling up after a burst of bouncing."]
},
{ // Silky
 hello:["Hello! I’m behind this curtain of hair.","Hi! I can see you through my bangs.","Hey! I brushed my hair for the occasion."],
 about:["I’m Silky, a Peruvian guinea pig with very long hair.","Silky here! I carry my own hiding place.","I’m Silky. My hair reaches the floor."],
 play:["I’ll hide in my hair. Guess which end has my nose!","Let’s play salon. I’d like a fancy part down the middle.","I’ll pretend my hair is a cape. What’s my superpower?"],
 chatter:["I shook my head and lost the view.","I found a strand of hay in my hair. A surprise snack!","My hair follows me around corners a second later."],
 like:["I love a slow gentle brushing.","My favorite style leaves one eye peeking out.","I like hiding behind a silky fringe."]
},
{ // Pepper
 hello:["Hi! I’ve got a puzzle for you.","Hello from Lilac Flats! I spotted a friend.","Hey! I’m ready to put our heads together."],
 about:["I’m Pepper, Mia’s Dalmatian at Lilac Flats.","Pepper here! Mia and I solve puzzles together.","I’m Pepper. Mia draws the clues and I sniff them out."],
 play:["I’ll give you a clue. What has spots and says woof?","Let’s make a riddle for Mia. I’ll think of the answer.","I’ll hide a clue in a drawing. Can you spot it?"],
 chatter:["Mia drew my portrait. I counted every spot.","I found Mia’s missing puzzle piece under my paw.","I tilted my head and the puzzle finally made sense."],
 like:["I love solving riddles with Mia.","I like puzzles with a surprise at the end.","My favorite pictures are the ones Mia draws of us."]
},
{ // Cookie
 hello:["Hi! I’ve got absolutely nothing behind my back.","Hey! I hope Leo didn’t send you to count socks.","Hello from Maple Cottage! I’ve been digging."],
 about:["I’m Cookie, Leo’s dachshund at Maple Cottage.","Cookie here! I’m the reason Leo wears odd socks.","I’m Cookie. Leo invents games and I hide the prizes."],
 play:["Let’s play hot and cold. I’ll hide a sock!","I’ll dig a pretend treasure pit. What shall we bury?","Help me invent a game for Leo. I vote for sock bowling."],
 chatter:["Leo found my secret stash. I need a new secret.","I hid a sock in a shoe. Leo looked everywhere else first.","I dug up a sock I’d forgotten about. A gift from past me!"],
 like:["I love watching Leo figure out my hiding spots.","My favorite treasure is a sock with a bright red heel.","I like soft dirt and a good digging project."]
},
{ // Rosie
 hello:["Hi! I’m waving from the poolside.","Hello! I’m so happy you stopped by Bayside House.","Hey! I’m taking a little splash break."],
 about:["I’m Rosie, Poppy’s poodle at Bayside House.","Rosie here! I could paddle circles all afternoon.","I’m Rosie. Poppy paints and I make ripples."],
 play:["Let’s pretend we’re dolphins! I’ll do the splash sounds.","I’ll be the pool announcer. What’s your best swim move?","You pick a color and I’ll imagine a float to match."],
 chatter:["Poppy painted the pool. I had to check if it was wet.","I watched two ripples meet in the middle like friends.","I left wet paw prints in a perfect little circle."],
 like:["I love paddling beside Poppy.","I like watching sunlight dance on the pool.","My favorite color is the blue of the deep end."]
},
{ // Lucky
 hello:["Hi! I learned a new trick to show you.","Hello from Paw Palace! I’m glad you’re here.","Hey! I’ve got a high five ready."],
 about:["I’m Lucky, Ollie’s golden retriever at Paw Palace.","Lucky here! I practice tricks with Ollie.","I’m Lucky. I fetch by day and watch stars by night."],
 play:["I’ll do a bow. You give me a fancy introduction!","Let’s invent a trick for Ollie. How about a double high five?","I’ll find a shape in the stars. Can you guess which one?"],
 chatter:["Ollie pointed at a star. I looked for the ball.","I practiced rolling over and ended up facing the wrong way.","I found a group of stars shaped like a bone."],
 like:["I love learning new tricks with Ollie.","My favorite moment is when Ollie says I got it right.","I like lying beside Ollie and looking up at the stars."]
}
];

const smallTalk={
 joke:[
  "What’s a dog’s favorite kind of pizza? Pupperoni!",
  "What do you call a rabbit who tells jokes? A funny bunny!",
  "What do you call a sleeping bull? A bulldozer!",
  "Why did the cat bring a ladder to the concert? To hear the high notes!",
  "Why did the puppy sit in the shade? It didn’t want to be a hot dog.",
  "How do rabbits travel across the sea? On a hare-plane!",
  "What do you call a pile of kittens? A meowntain!",
  "Why did the sheep bring string to the park? To tie the score!",
  "What did the ocean say to the beach? Nothing. It just waved.",
  "What’s orange and sounds like a parrot? A carrot!",
  "Why did the cookie go to the doctor? It felt crummy.",
  "What do cats wear to bed? Paw-jamas!",
  "How do you get a squirrel to like you? Act a little nuts.",
  "Why did the guinea pig bring a pencil? To draw a bath!",
  "What has four wheels and flies? A garbage truck!",
  "How does a penguin build a house? Igloos it together.",
  "What kind of music do bunnies like? Hip-hop!",
  "What do you call a dog who does magic? A labracadabrador!",
  "Why did the banana go to the doctor? It wasn’t peeling well.",
  "What’s a kitten’s favorite button on the TV remote? Paws!"
 ],
 story:[
  "A puppy buried a stick under a tiny tree. Every spring he came back and thanked the tree for making more.",
  "A kitten followed a trail of muddy footprints all around town. The last one was still wet. It was hers!",
  "A rabbit made a hat out of a leaf. When it rained, three beetles asked to stand under the brim.",
  "A guinea pig squeaked into a tunnel and heard a squeak back. It was an echo, so she taught it a song.",
  "A little cloud wanted to go swimming. It rained into the pool and spent the afternoon floating there.",
  "Someone left a red mitten on a fence. By morning, a sparrow had moved in and put up a tiny welcome sign.",
  "One windy day a dog tried to catch every leaf. He missed the last one. It rode home on his ear.",
  "A snail set off for the spring picnic in winter. She got there a week early and picked the best spot.",
  "Two cats argued over the only box. Then they noticed the box had come in an even bigger box.",
  "A pup howled at the moon every night. One night a second howl came back, and that’s how the neighborhood choir began.",
  "A mouse built a boat from a walnut shell. She sailed all the way across a puddle and named the other side Home.",
  "A rabbit entered a jumping contest with a grasshopper. They spent so long cheering each other on that nobody kept score."
 ],
 fact:[
  "A happy rabbit can leap up and twist in the air. That move is called a binky!",
  "Guinea pigs sometimes bounce straight up when they’re excited. People call it popcorning.",
  "A cat’s whiskers help it sense nearby objects, even in the dark.",
  "A dog’s nose has a pattern of ridges that’s different from dog to dog.",
  "Rabbits’ teeth keep growing throughout their lives. Chewing hay helps wear them down.",
  "Guinea pigs need vitamin C in their food because they can’t make their own.",
  "Dogs can see blue and yellow much more easily than they can tell red from green.",
  "A cat can turn its ears in different directions to listen for sounds.",
  "Did you know a baby rabbit is called a kit? A whole nest of tiny kits!",
  "A Dalmatian puppy is usually born with a white coat. Its spots start to show later.",
  "Cats have tiny backward-facing hooks on their tongues. That’s why a cat lick feels so scratchy.",
  "Rabbits can let extra heat escape through the blood vessels in their ears.",
  "A group of kittens born to the same mother at the same time is called a litter.",
  "Dogs mostly cool off by panting. They also have sweat glands in their paw pads.",
  "Sea otters sometimes wrap themselves in kelp to keep from drifting away while they rest.",
  "An octopus has three hearts. Imagine listening with a stethoscope!"
 ],
 silly:[
  "I’d like to file a complaint. My shadow keeps copying me.",
  "If socks had a school, would they have to go in pairs?",
  "I tried to count the clouds. Two bumped into each other and ruined my math.",
  "Quick, pretend we’re statues. I think that pigeon knows too much.",
  "I’ve decided every Tuesday needs a tiny parade. The ants can lead.",
  "Imagine sneezing so hard that all the spots fall off a Dalmatian.",
  "What if trees are just enormous bouquets for giants?",
  "I tried talking to a puddle. We kept interrupting each other."
 ],
 thanks:[
  "You’re welcome! I’m glad you asked.",
  "Anytime, neighbor.",
  "Aw, thanks for saying that!",
  "Happy to help. That’s what friends do.",
  "You bet! It’s nice having you around.",
  "Glad I could help a little.",
  "You’re very welcome. That made me smile.",
  "Of course! We’re a pretty good team."
 ],
 sad:[
  "I’m sorry it’s a hard day. Want a little company?",
  "It’s okay to feel sad. We can sit quietly for a bit.",
  "That sounds tough. You don’t have to put on a smile here.",
  "I’m listening. If it feels like too much, tell a grown-up you trust, too.",
  "I wish I could bring you the softest blanket in town.",
  "We can take it slow today. One little breath at a time.",
  "I’m glad you told me. Is there someone kind nearby you could talk to?",
  "Some days feel rainy even when the sun’s out. I’m here with you."
 ],
 happy:[
  "I’m glad you’re feeling good! What was the best part?",
  "That’s the kind of news that makes me want to dance.",
  "Hooray! Let’s remember this bit of today.",
  "Your good mood is catching. Now I’m smiling too!",
  "I love hearing that. What made you so happy?",
  "That calls for a cheer so big the birds join in!",
  "I feel like we should toss a whole bunch of leaves in the air.",
  "I’m happy for you! Tell me the good part again."
 ],
 sorry:[
  "It’s okay. Thanks for saying sorry.",
  "I appreciate that. Want to start over?",
  "We all get things wrong sometimes. We’re okay.",
  "Thanks for telling me. Let’s give it another try.",
  "No hard feelings here, friend.",
  "We’re good. I’ve had plenty of oops moments too.",
  "Apology accepted. How about a fresh start?",
  "It takes courage to say that. Thank you."
 ],
 compliment:[
  "Oh! You just made my whole day.",
  "That’s so kind of you to say.",
  "I’m going to remember that next time I feel shy.",
  "Aw, now I’m grinning from ear to ear.",
  "Thanks, friend! You’ve got a knack for cheering me up.",
  "That felt like finding a sunny spot on a cold day.",
  "I’m glad you think so! I like hanging out with you too.",
  "Thank you! I might just do a little victory wiggle."
 ],
 yes:[
  "Great! What should we try first?",
  "I was hoping you’d say that!",
  "Okay, I’m in. You lead the way.",
  "All right! I like your enthusiasm.",
  "Then we agree. That was easy!",
  "Sounds good to me. What’s next?",
  "Yes! I’ve got a good feeling about this.",
  "Now we’re talking! Tell me more."
 ],
 no:[
  "That’s okay. What would you rather do?",
  "Got it. We can skip that.",
  "Fair enough! How about something else?",
  "Okay, thanks for letting me know.",
  "No worries. We can just chat.",
  "All right. Let’s leave that one for another day.",
  "Sure. You get to decide what sounds fun.",
  "That’s fine by me. Any other ideas?"
 ],
 laugh:[
  "Your laugh is getting me started again!",
  "Heehee! I was trying so hard to keep a straight face.",
  "I’m glad that got a giggle!",
  "I just made the funniest little snort.",
  "We’re going to give ourselves the hiccups!",
  "Wait, wait. I need a second to stop laughing.",
  "My cheeks hurt from smiling.",
  "That’s it. We’re starting a giggle club."
 ],
 goodnight:[
  "Good night! I hope your pillow is cool on both sides.",
  "Sleep well. May your dreams be full of friendly paws.",
  "Night, neighbor. I’ll leave the moon in charge of the sky.",
  "Sweet dreams! Let’s catch up another day.",
  "Good night. I’m getting sleepy just thinking about blankets.",
  "Rest up! Tomorrow’s got a whole new set of adventures.",
  "Night night! I hope you dream up a really good story.",
  "Sleep tight. The crickets can take it from here."
 ],
 morning:[
  "Good morning! What’s first on the adventure list?",
  "Morning! I think the birds started singing before they woke up.",
  "Rise and shine! I’ve been practicing my biggest stretch.",
  "Good morning, neighbor! Got any fun plans?",
  "Morning! Everything feels a bit quieter before the first woof.",
  "Good morning! I’m still finishing a very long yawn.",
  "Hello, sleepyhead! Ready for a fresh start?",
  "Morning! If today had a theme song, what would it be?"
 ],
 dance:[
  "Two steps left, one little hop, and freeze!",
  "I call my best move the Wobbly Pudding.",
  "I’ll count us in. One, two, three, wiggle!",
  "Let’s pretend the ground is a giant piano. Pick a note!",
  "Spin once, pause for dramatic effect, then do the tiniest shuffle.",
  "What if we danced like leaves in the wind?",
  "My dancing is mostly bouncing, but it’s very enthusiastic.",
  "Your turn to invent a move. I’ll give it a silly name."
 ],
 bored:[
  "How about a scavenger hunt? Spot something round, something blue and something fluffy.",
  "Want a challenge? Think of a pet name for every letter of the alphabet.",
  "Ask me for a joke! I know a few that might get a groan.",
  "Let’s invent a new holiday. What should everyone wear?",
  "Try finding an apple and an orange in town. Which one will you spot first?",
  "I could tell you a tiny story. Some of them get pretty silly.",
  "Let’s make up a race for snails. First one across the leaf wins.",
  "Pick a color and count how many things in town match it."
 ],
 music:[
  "I like a tune that starts quietly and ends with everyone joining in.",
  "Imagine a band with a howling dog and a guinea pig on squeaks.",
  "Tap, tap, pause, tap! That’s the start of my new song.",
  "Rain on a roof is my favorite kind of drumbeat.",
  "I keep trying to whistle the song the birds sing in the morning.",
  "What would you name a band made entirely of cats?",
  "I think every pet deserves a little theme song.",
  "I love a song with a chorus you can sing wrong and still have fun."
 ],
 color:[
  "I love the warm gold you see right before sunset.",
  "Sky blue! Especially with a few white clouds mixed in.",
  "I’m picking green today. Fresh grass after rain is hard to beat.",
  "That deep purple just before the stars come out is lovely.",
  "I like bright orange. You can spot it from across the park.",
  "Pink, like the inside of a sleepy bunny’s ear.",
  "I’m torn between cherry red and buttercup yellow. What’s your pick?",
  "I love the shiny rainbow colors in a soap bubble."
 ],
 dream:[
  "I dreamed all the roads turned into rivers and we went everywhere by duck.",
  "Last night I dreamed I could bounce all the way up to the moon.",
  "I’d love to dream about a library where the books tell their own stories.",
  "I once dreamed a tiny mouse was giving me flying lessons.",
  "In my best dream every front door opened onto a different beach.",
  "I dreamed the clouds were so low we could draw pictures in them.",
  "I once dreamed I won a race against my own shadow. It was very close.",
  "I’d like to visit a town built in the branches of one enormous tree."
 ],
 secret:[
  "Here’s a silly secret. I sometimes practice my victory dance before I even play.",
  "Between us, I think the pigeons are planning a picnic.",
  "I’ve named a cloud Pancake. I’m still looking for one shaped like syrup.",
  "I pretend the first star I see each night is winking at me.",
  "I once said hello to a very convincing pile of leaves.",
  "I’ve been trying to learn how to speak butterfly. So far it’s mostly waving.",
  "I have a secret talent for picking the exact moment it’s about to rain. Usually I’m already wet.",
  "I give every rainbow a score. So far they’ve all been ten out of ten."
 ],
 wow:[
  "Right? I had to do a double take.",
  "That’s a big wow! What surprised you most?",
  "I know! I’m still thinking about it.",
  "I think that deserves a little round of applause.",
  "That’s exactly the face I made!",
  "Pretty wild, huh?",
  "My eyebrows went up so high I nearly lost them.",
  "Some things in this town really do make you stop and stare."
 ],
 birthday:[
  "Happy birthday! What would your dream cake look like?",
  "I hope your birthday has at least one really good surprise.",
  "Birthday cheer coming your way! Hip hip hooray!",
  "Imagine a birthday parade with every pet wearing a tiny party hat.",
  "Happy birthday! Make a wish and keep it safe.",
  "I vote for birthday music, silly hats and a very long dance break.",
  "Happy birthday, friend! What’s your favorite way to celebrate?",
  "If I could pick the decorations, there’d be a balloon for every color."
 ]
};

const shared={
 calls:['When the siren rings, tap Go! and follow the red arrow. Fast rescues earn three stars.','You’ve answered {calls} calls and earned {stars} stars. The town feels safer already.','Tap Rescue to visit HQ. You can take a call there anytime.','Every fifth call is a super rescue. Those have two parts and much bigger rewards!'],
 races:['The race hall is just south of the town square. Win the Puppy Cup first!','Jump right before the hurdle. The stars in the air give you a boost!','Any pet can race. I once saw a tortoise take silver.'],
 golden:['Golden pets sparkle! They pay four times more, but they’re quick.','Walk with a cat to meet more golden pets. Rainbows help, too.','Toss a treat at a golden pet and it’ll stop to eat.'],
 unicorn:['They say a unicorn shows up when there’s a rainbow. Watch the sky after it rains.','I saw a rainbow mane once. Or a very fancy kite.'],
 gear:['Rescue HQ sells gear. A bigger net catches pets from further away.','Save up for the scooter! You’ll zoom to every call.','I’ve heard there’s a hero cape. A real one!'],
 jumping:['Press Space to jump and Shift to dash. On a phone, use the buttons by Catch.','Jump under a balloon to pop it. Sometimes there’s a treat inside!','Step on a trampoline and coins come flying. Boing!'],
 hello:['Hey there, {name}! What’s up?','Hi, {name}! Glad you stopped by.','Hi! What should we do first?','Hello! I’ve got a good feeling about today.','Hey hey! I was hoping we’d have time to talk.','Oh, hi! Got time for a riddle?','Hello, friend! Got any news from town?','Hi, {name}! Want a story or a joke?'],
 day:['It’s been a good day for people watching. And pet watching. Mostly pets.','Pretty good! How’s your day going?','A little sleepy. A good joke would wake me up!','Great! I saw a puppy try to sneak up on a leaf.','Better now that you’re here, {name}.','Just taking a break. It’s nice to sit together for a bit.','A bit wiggly. Is it too early for a dance party?','Happy! I’ve been counting how many different pets pass by.'],
 friend:['Friends? Absolutely. We need a secret handshake.','I like hanging out with you, {name}.','You can count me in for the next adventure!','I’m so glad we met.','You’re my kind of friend. Do you like silly jokes too?','You’re on my team. We can take turns being captain.'],
 bye:['Bye for now, {name}!','See you around town!','Take care. I’ll save my best joke for next time.','Happy exploring! Come say hi anytime.','See you soon! Give the pets a wave for me.','Bye! Tell me all about your adventures next time.'],
 play:['Let’s play I Spy. I spy something green that grows under our feet!','How about a race? I’ll count down. Three, two, one… GO!','Let’s play pretend. We’re pirates and that tree is our ship.','You pick the game, I’ll make up the theme song.','How about a riddle? I know a tricky one!'],
 chatter:['If you could name a new street in town, what would you call it?','I’ve been trying to count all the spots on a Dalmatian. They keep moving!','Imagine a tree that grew something silly. I’d pick tiny hats.','Something just made a tiny squeak. Was that a guinea pig or a squeaky toy?','I wonder which pet in town has had the longest nap.','I’m curious. Would you rather hop like a bunny or climb like a cat?','I could tell you a joke, or we could try a riddle.','I keep thinking about a parade with the tiniest pet in front.','Want to hear a secret or a tiny story?','If our town had a flag, I’d put a paw print right in the middle.','I’m not sure about that. What about a fun animal fact?','Tell me about your favorite pet. I bet they have a good name.'],
 question:['I don’t know that one. Want to try a riddle instead?','Hmm, I’m stumped. I know a lot more about pets!','That’s a good question. What do you think?','I’m not sure. I can help with catching pets or finding a home.','You’ve got me wondering, too. Can you ask another way?','I might need a hint. Or I could tell you an animal fact!'],
 help:['Tap Catch to run to the nearest loose pet. You can also press E.','Check the quest near the top of the screen. You’ll earn a reward when you finish it.','Open My Pets and pick a breed you haven’t met. Tap Find, then Catch.','Tap an apple or orange, then sell your harvest in Fruit.','Try asking about pets, fruit, cash, homes or the weather. I know some jokes too!'],
 catch:['Tap Catch and you’ll run after the nearest loose pet automatically. E works too!','Want a particular pet? Tap it. For the nearest one, press Catch or E.','Use Find in My Pets, then tap Catch to chase the breed you picked.','Catch starts the chase for you. Let your feet do the work! Moving by hand cancels it.','In town, Catch chases a loose pet. In a yard it changes to Care for the nearest pet.','Press E or tap Catch. Your first rescue of each breed joins My Pets.'],
 money:['Your wallet has {cash}. Your next rescue is worth {pay} before the wallet limit.','You have {cash} now. Sell fruit for $6 each to earn a little more.','You’ve got {cash}. Try a care job for $20 to $30, plus $5 if the pet is rested.','You have {cash}. The more you rescue, the higher the reward, up to $290 per catch.','Your balance is {cash}. You can save up to $1,000,000.'],
 offline:['You earn {rate} each minute away. Care jobs and rescues can raise that.','Your offline pay is {rate} a minute. A new home adds to it forever.','Right now you get {rate} per minute offline. It goes into your wallet when you return.','You’re at {rate} a minute while you’re away. Check your wallet when you get back!'],
 fruit:['Tap apples and oranges in trees. They grow back in one minute.','Your basket has {fruit} fruit. Open Fruit to sell each one for $6.','Tap a fruit on a tree to pick it. A pair is worth $12 in the Fruit basket.','See any red apples or golden oranges? Tap them, then open Fruit to sell them.'],
 find:['Open My Pets and tap Find on a missing breed to get close. Then tap Catch!','There are {breeds} breeds and 17 kinds of animals. Check the tabs in My Pets!','You’ve met {pets} of {breeds} breeds. Some only come out at night, in the rain or in the snow.','You keep the first pet of every breed. The others go back to their families.'],
 pets:['You’ve rescued {count} pets and collected {pets} of the {breeds} breeds.','There are {pets} breeds in your collection so far! Check My Pets for the full list.','Your rescue count is {count}. There are {pets} different breeds living with you.'],
 home:['Open Homes and choose a place you like. You keep every home you buy.','Lilac Flats is $300. Maple Cottage is $1,200. Both have doghouses!','Try Homes to see the yards. You’ve got {houses} out of 6 homes.','Saving for a pool? Bayside House costs $4,000 and Paw Palace costs $12,000.','Dream big! Country Ranch is $45,000 and Hilltop Mansion is $150,000.'],
 pool:['Bayside House and Paw Palace both have swimming pools. Dogs love a splash!','The first home with a pool is Bayside House for $4,000.','Go to a yard at Bayside House or Paw Palace and tap the pool for a swim.'],
 walk:['Go to town, open My Pets and choose Take a walk together on a pet’s care page.','Choose a pet in My Pets while you’re in town. Tap Take a walk together for company.','You can walk with one pet at a time. Tap Stop following when you’re done.'],
 care:['Open My Pets to feed, play or groom. Each job adds to your earnings.','Pick a pet in My Pets. A little care earns $20 to $30 per job.','Ready for a care job? Look for the green dot on My Pets.','Care jobs come back in a minute to a minute and a half. Try another pet while you wait.'],
 sitter:['Jo watches your pets for free while you’re out. Open Pet sitter for the report.','Every minute away, Jo checks in. A rested pet earns $5 extra on its next care job.','Jo keeps an eye on everyone while the game is closed. No need to book a sitter.'],
 joJob:['I’m happy to help for free! Open Report to see how everyone’s doing.','I check on your pets every minute you’re away. A rested pet earns $5 extra on its next care job!','I’ll watch everyone while you’re offline. Even the little ones get their own checkup.','I look after the pets who stay behind when you go for a walk.'],
 clean:['See a little pile? Tap it or step on it to earn 10 XP.','Press R to pick up the nearest dog poop for 10 XP.','Poop patrol! Every pile you clean earns 10 XP. You’ve cleaned {cleaned} so far.'],
 clothes:['After a change at home, everyone comes out in a fresh outfit!','Tap your portrait for a bathroom break or press B. Check out the outfit when you return.','When someone needs to change, they head indoors and come back in fresh clothes.'],
 quest:['Your quest is “{goal}”. You’re at {progress} and the reward is {reward}.','You’ve got {progress} on “{goal}”. Finishing it earns {reward}!','Working toward “{goal}”? You’re at {progress}. The game pays {reward} when you finish.'],
 weather:['It’s {sky} out. {effect}.','Town weather report! {sky} today. {effect}.','Right now it’s {sky} in town and in the yards. {effect}.'],
 forecast:['{forecast} You can pick a sky with the weather icon.','{forecast} Open the weather menu to change it anytime.','{forecast} Tap the weather icon for the forecast.'],
 changeSky:['Tap the weather icon by Settings. Pick a sky or turn Auto weather on or off.','With Auto weather on, the sky changes every four minutes of play. Tap the weather icon to choose one now.','Try the weather button! A windy day gives you a boost going right. Turn off Auto weather to keep it.'],
 speed:['Rain slows us by 12%, storms by 20% and snow by 25%. Wind pushes us to the right.','Want to race? Wind gives you a 22% boost heading right, but slows you down going left.','Sunshine means normal speed. In the snow, we all move a quarter slower.'],
 friends:['Tap Play together, then Play with friends, to create a private room. Share the code only with friends you know.','Have a room code? Tap Play together, enter a nickname and join with the code.','In a private room you can chat, send emotes and even start a video call. You share a town and keep your own pets and cash.'],
 gameName:['You’re {name}! That’s the name in your profile.','I know you as {name}. You can change your nickname by tapping your portrait.','Your rescue team name is {name}!'],
 who:['I’m {who}, a character in Pawville. I have a collection of things to say.','I’m {who}! You can chat with me even when you’re offline.','I’m a game character with handwritten replies. Ask me for a riddle!'],
 privacy:['Keep personal details private. A nickname is plenty!','Let’s leave real names, passwords and addresses out of the game.','We can stick to the game. What’s your favorite animal?']
};
const animalDays=[
 ['Doing great! My tail hasn’t stopped wagging.','I just found a perfect stick. Big day.','Happy! I’ve got a nose full of new smells.'],
 ['Purring nicely, thank you.','I found a warm spot. My day is complete.','Quite busy. A sunbeam keeps moving and I have to follow it.'],
 ['Feeling bouncy! I just did three hops in a row.','My nose is twitching. Something good is in the air.','Very cozy. I made a nest out of hay.'],
 ['Wheek! I’m in a chatty mood.','Feeling brave. I peeked out of my tunnel twice.','Happy enough to do a popcorn jump!']
];
const snacks=[
 ['Did someone say treats? My ears are up!','I could go for a bowl of kibble.','I’m very good at finding crumbs under the table.'],
 ['Fish, please. In my very fanciest bowl.','I heard a can open. Was it fish?','A little fish and a big nap. Perfect!'],
 ['A hay rack full of crunchy stems, please!','Fresh hay! I like to find the very longest strand first.','My nose twitches at the thought of hay.'],
 ['Fresh greens make me wheek!','A crunchy leaf sounds perfect.','I like the crinkly sound of greens in my bowl.']
];
// The new animals share their kind's chatter and add a line or two of their own.
petLines.splice(24,0,...wild.map((w,i)=>{
 const kind=kindOf(w.i),talk=wildTalk[kind-4],one=species[kind].label.toLowerCase().replace(/xes$/,'x').replace(/s$/,'');
 return {hello:['Hi, it’s me, '+w.pet+'!',...talk.small.slice(0,3)],about:['I’m '+w.pet+' the '+w.name.toLowerCase()+(/(frog|axolotl|penguin|fox|hedgehog|panda|capybara|crab|unicorn|turtle|tortoise|slider|owl|bird)$/i.test(w.name)?'':' '+one)+'.',specialLines[w.i]],
  play:talk.play,chatter:[...talk.chat,specialLines[w.i]],like:talk.like}
}));
// Later breeds: name, breed and lines of their own, plus their kind's chatter.
petLines.splice(24+wild.length,0,...[
 {hello:['Hi! I brought you this stick. And that one.','Hello! Is it swimming time?'],about:['I’m Buddy the Labrador. I’ve never met a stranger.'],play:['Throw anything. I’ll bring it back!','Let’s race to the pond!'],chatter:['I carried a stick so long it had to go through the door sideways.','I dug a hole at the beach. A crab moved in.'],like:['I like water, sticks and you.']},
 {hello:['Hrmph. Hello, friend.','Oh good, it’s you. Sit down.'],about:['I’m Tank the bulldog. I’m a big softie with a serious face.'],play:['Tug of war? I won’t move. That’s how I win.','Let’s have a snoring contest.'],chatter:['I walked all the way to the bench today. Then I had a nap.','People say I look cross. I’m just thinking about lunch.'],like:['I like shade, snacks and belly rubs.']},
 {hello:['Hi! Bye! Hi again!','Hello! I was here a second ago.'],about:['I’m Bolt the greyhound. I run first and think later.'],play:['Race you to the tree! I’m back already.','Count to three. I’ll be done by two!'],chatter:['I overtook my own shadow this morning.','The best part of running fast is the sofa afterward.'],like:['I like long, straight paths and soft blankets.']},
 {hello:['Mrow! You may scratch behind my ears.','Hi! I was hunting a leaf.'],about:['I’m Tiger the tabby. I’m small, but my stripes are fierce.'],play:['Wiggle a string. I dare you.','Hide and pounce! You hide, I pounce.'],chatter:['I guarded a cardboard box all afternoon. Nobody took it.','My stripes match on both sides. I checked.'],like:['I like boxes that are slightly too small.']},
 {hello:['Good evening.','Psst. Over here, in the shadow.'],about:['I’m Midnight, a black cat. I’m very good luck.'],play:['Hide and seek at night. I’ll win.','Let’s follow a firefly!'],chatter:['The moon and I look at each other every night.','I crossed your path so you’d have a good day.'],like:['I like quiet streets and warm windows.']},
 {hello:['You may admire me.','Oh, hello. Mind the fur.'],about:['I’m Duchess the Persian. This is my good side. So is the other one.'],play:['I’ll sit on a cushion. You tell me I’m pretty.','Let’s play royal court. I’m the queen.'],chatter:['I had my fur brushed twice today. Once was not enough.','A pigeon bowed to me. Correct.'],like:['I like velvet, cream and compliments.']},
 {hello:['Hello! Yes, I’m a rabbit.','Hi! Don’t worry, I hop gently.'],about:['I’m Boulder the Flemish Giant. I’m as big as some dogs.'],play:['Let’s play leapfrog. You’d better go first.','I’ll be the hill. You climb!'],chatter:['A beagle asked me if I was a dog. I said yes to be polite.','I hopped once and the teacups rattled.'],like:['I like whole heads of lettuce.']}
].map((t,i)=>({...t,chatter:[...t.chatter,specialLines[24+wild.length+i]]})));
animalDays.push(...wildTalk.map(w=>w.day));snacks.push(...wildTalk.map(w=>w.snack));
const puzzles=[
 ['I have a bark but no bite. Birds nest in my arms. What am I?','A tree',['tree','trees'],'I grow leaves.'],
 ['I have a face and two hands, but no fingers. What am I?','A clock',['clock','watch'],'I tell time.'],
 ['I’m full of holes but I still hold water. What am I?','A sponge',['sponge'],'You can use me to wash things.'],
 ['I get wetter the more I dry. What am I?','A towel',['towel'],'I’m useful after a swim.'],
 ['I have teeth but never bite. What am I?','A comb',['comb'],'I tidy tangles.'],
 ['I’m a fruit, and my name is also my color. What am I?','An orange',['orange','oranges'],'You can peel me into slices.'],
 ['What has four legs, a back and no paws, and holds you up?','A chair',['chair','seat'],'You sit on me.'],
 ['I run around a yard without moving. What am I?','A fence',['fence','wall'],'I might have a gate.'],
 ['I go up when the rain comes down. What am I?','An umbrella',['umbrella'],'I keep you dry.'],
 ['The more steps you take, the more of me you leave behind. What am I?','Footprints',['footprints','tracks','footprint','pawprints'],'Look behind you in the snow!']
];
// More specific questions win over greetings in a longer message.
const topics=[
 ['calls',/\b(rescue calls?|calls?|emergenc\w*|siren|rescue hq|hq|headquarters|stars?|ranks?)\b/],
 ['races',/\b(pet races?|races?|racing|hurdles?|cups?|troph\w*|track)\b/],
 ['golden',/\b(golden pets?|gold pets?|rare)\b/],
 ['unicorn',/\b(unicorns?|rainbows? pet)\b/],
 ['gear',/\b(gear|scooter|boots|cape|watch|rope|shoes|treats? toss|upgrade\w*)\b/],
 ['jumping',/\b(jump\w*|dash\w*|balloons?|trampolines?|bounce)\b/],
 ['privacy',/\b(password|phone number|real address|what school|where do you live irl|email|snapchat)\b|\d{7}/],
 ['who',/\b(ai|robot|bot|real person|computer|human or)\b/],
 ['gameName',/\b(my name|who am i|my nickname)\b/],
 ['about',/\b(your name|ur name|whats your name|who (are|r) (you|u)|about (you|yourself)|introduce|what breed are you|what are you)\b/],
 ['riddle',/\b(riddles?|puzzle|brain teaser)\b/],
 ['joke',/\b(jokes?|funny|make me laugh|cheer me up)\b|😂/],
 ['story',/\b(story|stories|tale|fairy tale|once upon)\b/],
 ['fact',/\b(facts?|trivia|something (cool|interesting)|teach me)\b/],
 ['birthday',/\b(birthday|bday)\b/],['sad',/\b(sad|not happy|unhappy|upset|scared|lonely|worried|angry|crying|rough day|bad day|nervous|afraid|hurt|mad|terrible)\b|😢|😭/],
 ['speed',/\b(speed|fast|faster|slow|slower|slowly|movement|run faster|wind boost)\b/],
 ['forecast',/\b(forecast|next weather|when.*weather|auto weather|automatic|weather change by itself)\b/],
 ['changeSky',/\b(?:change|pick|switch|make|turn|set|choose).*\b(?:weather|sky|rain|rainy|snow|snowy|windy|sunny|storm|thunderstorm)\b/],
 ['weather',/\b(weather|sky|raining|snowing|wind|stormy|thunder|lightning|thunderstorm|rainy|sunshine|sunny|windy|snowy|rain|snow|storm)\b/],
 ['sitter',/\b(jo|babysit\w*|pet ?sitt\w*|watch my|look after|watching|who takes care|care report|sitter)\b/],
 ['offline',/\b(offline|income|per minute|while im away|afk)\b/],
 ['fruit',/\b(fruits?|trees?|apples?|oranges?|basket|harvest|sell)\b/],
 ['pool',/\b(pool|swim\w*)\b/],
 ['money',/\b(cash|money|coins?|wallet|earn\w*|pay\w*|rich|bucks|dollars?|million|afford)\b/],
 ['clean',/\b(clean up|mess|pick up poo\w*|poop|poo|piles?)\b/],
 ['clothes',/\b(outfit\w*|bathroom|potty|toilet|clothes|change clothes|pants|shirt|clothing|accident)\b/],
 ['walk',/\b(walk\w*|follow\w*|buddy)\b/],
 ['friends',/\b(multiplayer|rooms?|invite\w*|code|friends chat|chat with friends|join)\b/],
 ['quest',/\b(quests?|missions?|goal|task|what do i do next|challenge)\b/],
 ['pets',/\b(how many (pets|rescues|animals|dogs)|how many.*caught|my collection)\b/],
 ['catch',/\b(catch\w*|rescue\w*|adopt\w*|chase|capture|net|strays?|lost|caught)\b/],
 ['find',/\b(find\w*|breeds?|missing|collect|new (pet|dog|cat)|more (animals|pets))\b/],
 ['care',/\b(care|feed\w*|groom\w*|brush\w*|bathe|wash\w*|jobs?)\b/],
 ['home',/\b(homes?|houses?|yards?|backyards?|apartments?|move in|buy)\b/],
 ['help',/\b(help|tips?|advice|how to play|how do i play|what can i do|how does this work|what should i do)\b/],
 ['day',/\b(hru|how (are|r) (you|u)|hows (your|ur|it)|how is (your|it)|how do you feel|how was (ur|your)|you ok|how you doing|whats up|wassup|sup)\b/],
 ['color',/\b(colou?rs?|rainbow)\b/],['music',/\b(music|songs?|sing|tune|melody)\b/],
 ['dance',/\b(dance|dancing|emote\w*)\b/],['dream',/\b(dream\w*|wish\w*)\b/],['secret',/\b(secrets?|mystery)\b/],
 ['play',/\b(play\w*|race|fetch|hide and seek|games?|ball|tug)\b/],
 ['food',/\b(hungry|snacks?|treats?|lunch|foods?|dinner|eat\w*|breakfast)\b/],
 ['pets',/\bmy pets\b/],
 ['pet',/\b(your dog|your pet|your puppy|ur pet|pepper|cookie|rosie|lucky)\b/],
 ['friend',/\b(friends?|bestie|bff|love (you|u)|like (me|you)|hugs?|cuddles?|ily|miss you)\b|❤️?|🥰/],
 ['compliment',/\b(cute|adorable|sweet|nice|pretty|beautiful|kind|awesome|good (boy|girl)|best|amazing)\b/],
 ['like',/\b(hobb\w*|fav\w*|you like|you love|fun|interests?)\b/],
 ['pet',/\b(pets?|cats?|kittens?|pupp\w*|dogs?|rabbits?|bunn\w*|guinea pigs?|animals?)\b/],
 ['morning',/\b(morning|gm)\b/],['goodnight',/\b(good ?night|gn|bedtime|sleep\w*|tired)\b|😴/],
 ['bye',/\b(by+e+|goodbye|cya|later|see ya|see you|gtg)\b/],['thanks',/\b(thanks?|thankyou|thx|ty|tysm|thank u)\b/],
 ['sorry',/\b(sorry|oops|apologies)\b/],['laugh',/\b(lol+|haha\w*|hehe\w*|lmao)\b|🤣/],
 ['bored',/\b(bored|boring)\b/],['silly',/\b(silly|goofy|weird|random)\b/],
 ['hello',/\b(hiya|h+i+|hey+|hee+y+|hello+|helloo+|hallo|helo|yo+|howdy|greetings|hola|hi there|henlo)\b|👋/],
 ['happy',/\b(happy|excited|delighted|great|doing good|im good|very good)\b|😊|😀/],
 ['wow',/\b(wow|whoa|omg|cool|really)\b/],['yes',/^(yes+|yup|yeah|sure|ok(ay)?|of course|yep|please|alright)\b/],
 ['no',/^(no+|nah|nope|no thanks)\b/]
];
const prompts=[
 [['Hi!','Hi!'],['A joke','Tell me a joke!'],['Play?','Want to play?']],
 [['About you','Tell me about yourself.'],['A riddle','Give me a riddle!'],['Catch tips','How do I catch pets?']],
 [['A story','Tell me a story!'],['Weather','What’s the weather?'],['Hobbies','What do you like?']],
 [['Fun fact','Tell me a fun fact.'],['How are you?','How are you?'],['A secret','Tell me a secret!']],
 [['Forecast','What’s the forecast?'],['My quest','What’s my quest?'],['Cash tips','How do I earn cash?']]
];
function choices(chat){
 if(chat.puzzle)return [['Hint','Give me a hint'],['Answer','What’s the answer?'],['New one','Another riddle!']];
 const group=prompts[(chat.turns||0)%prompts.length].slice();
 if(['joke','fact','story','riddle'].includes(chat.lastTopic))group[0]=['Another!','Another one!'];
 return group
}
function reply(p,text,chat){
 const id=palId(p),animal=isPetContact(p),b=p.petId,voice=animal?petLines[b]:neighborLines[id];
 const draw=(key,lines)=>sayNext('dialogue/'+id+'/'+key,lines);
 const t=text.toLowerCase().replace(/['’]/g,'').replace(/[^\p{L}\d\p{Extended_Pictographic}]+/gu,' ').trim();
 const again=/^(?:one more|tell me another|another|more|again|go on|continue|next)(?: one| please| pls)?$/.test(t);
 let topic=again?chat.lastTopic:topics.find(([,match])=>match.test(t))?.[0];
 if(!again&&/^(hi+|hey+|hello+|yo+|good morning) /.test(t)&&topic==='pet')topic='hello';
 chat.turns=(chat.turns||0)+1;
 if(chat.puzzle){
  const [,answer,words,hint]=chat.puzzle;
  if(words.some(w=>t.split(' ').includes(w))){
   chat.puzzle=null;return draw('solved',['You got it!','That’s it!','Exactly!','Good thinking!'])+' '+answer+'!'
  }
  if(/\b(hint|clue)\b/.test(t))return hint;
  if(/\b(answer|give up|dont know|idk|tell me|no idea|what is it)\b/.test(t)){chat.puzzle=null;return 'The answer is… '+answer.toLowerCase()+'!'}
  if(!topic||/^(a|an|the|is it|i think)\b/.test(t)){
   if(!chat.tried){chat.tried=true;return 'Not quite! Here’s a hint. '+hint}
   chat.puzzle=null;return 'It was '+answer.toLowerCase()+'! Want to try another?'
  }
  chat.puzzle=null
 }
 if(!topic)topic=/\?|^(why|how|who|when|where|what|can|do|is|are)\b/i.test(text)?'question':'chatter';
 if(topic==='sitter'&&p===jo)topic='joJob';
 if(topic==='pet'&&animal)topic='about';
 if(topic==='food'&&!animal)topic='snack';
 chat.lastTopic=topic;
 if(topic==='riddle'){chat.tried=false;chat.puzzle=draw('puzzles',puzzles);return chat.puzzle[0]}
 const lines=[...(voice[topic]||[]),...(smallTalk[topic]||[]),...(shared[topic]||[])];
 if(animal&&topic==='day')lines.push(...animalDays[kindOf(b)]);
 if(animal&&topic==='food')lines.push(...snacks[kindOf(b)]);
 if(topic==='snack')lines.push('A picnic with apple slices would be lovely.','I like oranges. Especially when they’re so juicy you need a napkin!','If you could invent an ice cream flavor, what would you call it?','My favorite snack makes a loud crunch. Can you guess it?');
 if(topic==='like')lines.push('I like hearing your ideas. What would you add to our town?','I love the moment a lost pet finally gets home.');
 if(!lines.length)lines.push(...voice.chatter);
 const line=draw(topic,lines);
 if(!line.includes('{'))return line;
 const g=goal(),vars={calls:S.calls,stars:S.stars,name:S.name,who:palName(p),count:S.caught,pets:S.pets.length,cleaned:S.cleaned,houses:S.owned.length,
  cash:cash(S.money),pay:cash(payout()),rate:cash(income()),fruit:S.fruit[0]+S.fruit[1],goal:g.title,progress:g.done+'/'+g.num,reward:cash(g.reward),
  sky:weatherNames[S.weather].toLowerCase().replace('thunderstorm','a thunderstorm'),effect:weatherEffects[S.weather],
  forecast:S.autoWeather?weatherNames[S.skies[0]]+' is next, in '+(S.weatherLeft>90?'about '+Math.round(S.weatherLeft/60)+' minutes':Math.ceil(S.weatherLeft)+' seconds')+' of play.':'Auto weather is off. The sky will stay as it is.'};
 return line.replace(/\{(\w+)\}/g,(_,key)=>vars[key])
}
return {reply,choices};
})();

function askCharacter(p,text,fromPrompt=false){
 const chat=thread(p);
 if(chat.pending||!text)return;
 const ans=townTalk.reply(p,text,chat);
 chat.pending=true;
 if(!fromPrompt)chat.draft='';
 chat.log.push({name:'You',mine:true,text});
 if(chat.log.length>60)chat.log.splice(0,2);
 redrawChat();
 pop(player,text);
 chat.timer=setTimeout(()=>{
  if(conversations.get(palId(p))!==chat)return;
  chat.pending=false;
  chat.log.push({name:palName(p),text:ans});
  const here=view==='chat'&&!friends&&thread()===chat;
  if(!here){
   chat.unread=true;$('#unread').classList.add('show');
   const tab=$('[data-do="person:'+palId(p)+'"]');
   if(tab&&!tab.querySelector('i'))tab.append(document.createElement('i'))
  }else redrawChat();
  const actor=isPetContact(p)?(yard>=0?petsHere.find(v=>v.b===p.petId):buddy?.b===p.petId?buddy:null):p;
  if(actor&&(actor===jo?sitterHere():actor===host||yard<0&&pals.includes(actor)||isPetContact(p))){
   pop(actor,ans,4);if(actor!==jo&&!isPetContact(p))cheer(actor,'wave',2)
  }
  if(isPetContact(p)&&here){try{speakPetReply(p.petId,ans)}catch{/* Voice playback is optional. */}}
 },280);
}
function record(group,msg){
 if(!group)return;
 historyFriends.push(msg);if(historyFriends.length>65)historyFriends.shift();
 if(view==='chat'&&friends)redrawChat();
 else if(!msg.mine){friendsUnread=true;$('#unread').classList.add('show');toast(msg.name+' • '+(msg.text||'sent an emote'),'chat')}
}
function redrawChat(){
 const log=$('.log');if(view!=='chat'||!log)return;
 const chat=thread(),arr=friends?historyFriends:chat.log;
 let contents=arr.map(m=>{
 let i=actions.indexOf(m.emote);return '<div class="msg '+(m.mine?'mine':'')+'"><b>'+esc(m.name)+'</b>'+esc(m.text||actionWords[i]||'sent an emote')+'</div>'
 }).join('');
 if(!friends){
   if(!arr.length)contents='<div class="startTalking">'+ico('chat',42)+'<h3>Say hello to '+esc(palName(currentPal))+'!</h3><p class="small">Type a message or pick a topic below.</p></div>';
   if(chat.pending)contents+='<div class="msg typing"><b>'+esc(palName(currentPal))+'</b>Typing<span>•••</span></div>';
   const bar=$('#topicBar');
   if(!chat.pending)bar.innerHTML=townTalk.choices(chat).map(([label],i)=>btn('prompt:'+i,label)).join('');
   for(const button of bar.children)button.disabled=chat.pending;
   $('#chatbox button').disabled=chat.pending;
   $('#message').placeholder='Message '+palName(currentPal)+'…'
 }
 log.innerHTML=contents;log.scrollTop=log.scrollHeight;
 if($('#members'))$('#members').textContent=rooms.members.join(', ')
}
function placeChat(){
 const row=$('.contacts'),a=row?.querySelector('.selected'),log=$('.log');
 if(a&&(a.offsetLeft<row.scrollLeft||a.offsetLeft+a.offsetWidth>row.scrollLeft+row.clientWidth))row.scrollLeft=a.offsetLeft+a.offsetWidth/2-row.clientWidth/2;
 if(log)log.scrollTop=log.scrollHeight
}
addEventListener('resize',()=>{if(view==='chat')requestAnimationFrame(()=>{render();placeChat()})});
function showChat(){
 const oldX=$('.contacts')?.scrollLeft;
 if(!friends)thread().unread=false;
 if(friends)friendsUnread=false;
 $('#unread').classList.toggle('show',friendsUnread||[...conversations.values()].some(t=>t.unread));
 const join=friends&&!rooms.code,offline=friends&&!online;
 const modes='<div class="row">'+btn('townchat','Characters',friends?'':'gold')+btn('roomchat',coop.active&&coop.info.public?'Town chat':'Friends',friends?'gold':'')+'</div>';
 const chatForm='<div class="log" aria-live="polite"></div><form id="chatbox" class="row"><input id="message" aria-label="Message" placeholder="Say something…" maxlength="'+(friends?100:220)+'" autocomplete="off"><button type="submit" class="btn mint narrow" aria-label="Send">'+ico('send',24)+'</button></form>';
 const roomUI=rooms.code&&coop.info?.public?'<div class="soft"><div class="detail"><h3>Pawville town</h3><p id="members"></p></div>'+btn('party','Players','blue narrow')+'</div>':rooms.code?'<div class="soft"><div class="detail"><h3 id="code">'+esc(rooms.code)+'</h3><p id="members"></p></div>'+btn('party','Players','blue narrow')+'</div>':roomForm();
 const full=modes+(offline?'<p class="soft">Chatting with other players works on the Pawville website.</p>':friends?roomUI:personHeader())+
  (join?'':chatForm)+(friends?'<p class="small" id="chaterror" role="alert" hidden></p>':'<div id="topicBar" role="group" aria-label="Conversation starters"></div>');
 modal('chat','Chat',full);
 if(!friends){
  const row=$('.contacts');
  row.scrollLeft=oldX||0;placeChat();
  row.addEventListener('wheel',e=>{
   if(!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY))return;
   const before=row.scrollLeft;
   row.scrollLeft+=e.deltaY;
   if(row.scrollLeft!==before)e.preventDefault()
  },{passive:false})
 }
 if(join&&!offline)roomEnterKeys();
 if(join||offline)return;
 if(!friends){
  const chat=thread();
  $('#message').value=chat.draft;
  $('#message').oninput=e=>{chat.draft=e.target.value}
 }
 redrawChat();if(W>720)$('#message').focus({preventScroll:true});
 $('#chatbox').onsubmit=e=>{
  e.preventDefault();const text=$('#message').value.trim();if(!text||!friends&&thread().pending)return;
  if(friends){
   if(!rooms.send(text)){chatError('Wait a moment before sending another message.');return}
   record(true,{name:'You',mine:true,text})
  }else askCharacter(currentPal,text);
  if(friends)pop(player,text);
  $('#message').value='';sound('tap')
 }
}
