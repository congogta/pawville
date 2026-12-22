// Shared game data: used by the browser (window.PAW) and the server (require).
(function (root) {
  // The town is 3000 x 2260. The beach is east of it and the woods are south of it.
  const W = 3900, H = 2960;
  const TOWN_W = 3000, WOODS_Y = 2260, BOARD_X = 3060, BOARD_W = 84;
  const shore = y => 3590 + Math.sin(y / 190) * 26 + Math.sin(y / 71) * 9; // where the sand meets the sea

  // Roads: [x, y, w, h]
  const ROADS = [
    [0, 680, 3066, 90], [0, 1440, 3066, 90],
    [980, 0, 90, 2300], [1980, 0, 90, 2300],
  ];

  // Buildings block walking. door = true means you can go in.
  const BUILDINGS = [
    { x: 120, y: 160, w: 240, h: 180, type: 'house', name: 'Maple House', color: '#f0785a' },
    { x: 520, y: 180, w: 260, h: 170, type: 'house', name: 'Lee Family', color: '#5fb0ea' },
    { x: 1180, y: 120, w: 320, h: 300, type: 'apt', name: 'Sunny Apartments', color: '#f2bd48' },
    { x: 1620, y: 200, w: 260, h: 200, type: 'house', name: 'Blue House', color: '#5a83e0' },
    { x: 2200, y: 150, w: 260, h: 190, type: 'house', name: 'Patel House', color: '#a86fd6' },
    { x: 2600, y: 220, w: 280, h: 200, type: 'house', name: 'Garcia House', color: '#f5a83a' },
    { x: 250, y: 900, w: 300, h: 220, type: 'home', name: 'My Home', color: '#f0604a', door: true },
    { x: 1350, y: 1000, w: 300, h: 180, type: 'pond', name: 'Duck Pond', color: '#4fa3d9' },
    { x: 2200, y: 880, w: 300, h: 220, type: 'shop', name: 'Pet Shop', color: '#2fb5ac', door: true },
    { x: 2620, y: 900, w: 280, h: 200, type: 'realty', name: 'Home Store', color: '#5a7d4d', door: true },
    { x: 150, y: 1650, w: 260, h: 190, type: 'house', name: 'Kim House', color: '#ea6f9c' },
    { x: 560, y: 1700, w: 280, h: 200, type: 'house', name: 'Okafor House', color: '#4dbd85' },
    { x: 2250, y: 1650, w: 300, h: 220, type: 'apt', name: 'Pine Towers', color: '#8f97d6' },
    { x: 2650, y: 1720, w: 240, h: 180, type: 'house', name: 'Rossi House', color: '#f0843c' },
    { x: 3230, y: 960, w: 280, h: 190, type: 'race', name: 'Pet Races', color: '#ff7a59', door: true },
    { x: 440, y: 2440, w: 240, h: 180, type: 'house', name: 'Ranger Cabin', color: '#b0713f' },
  ];

  // Trees and bushes. fruit: 'apple' | 'orange' | 'coconut' | 'berry' | null
  const FRUIT = { apple: { name: 'apple', price: 2 }, orange: { name: 'orange', price: 2 }, coconut: { name: 'coconut', price: 4 }, berry: { name: 'berry', price: 3 } };
  const TREES = [];
  let tid = 0;
  for (let x = 1150; x <= 1900; x += 150)
    for (let y = 1620; y <= 2120; y += 160)
      TREES.push({ id: tid++, x, y, kind: 'fruit', fruit: ((x + y) / 10) % 2 ? 'orange' : 'apple' });
  [[1200, 880], [1780, 880], [1200, 1300], [1780, 1300], [1500, 860], [1500, 1320]]
    .forEach(([x, y], i) => TREES.push({ id: tid++, x, y, kind: 'fruit', fruit: i % 2 ? 'apple' : 'orange' }));
  [[80, 560], [880, 500], [1120, 560], [1920, 560], [2120, 540], [2940, 600], [80, 1300], [880, 1320],
   [2120, 1320], [2940, 1340], [80, 2100], [900, 2120], [2140, 2120], [2940, 2100], [700, 820], [2680, 1344]]
    .forEach(([x, y], i) => TREES.push({ id: tid++, x, y, kind: ['oak', 'pine', 'blossom'][i % 3], fruit: null }));
  // palm trees on the beach
  [[3190, 180], [3400, 330], [3180, 560], [3480, 700], [3190, 830], [3210, 1330], [3470, 1520], [3190, 1720], [3420, 1950], [3190, 2150], [3440, 2380], [3200, 2560], [3430, 2780]]
    .forEach(([x, y]) => TREES.push({ id: tid++, x, y, kind: 'palm', fruit: 'coconut' }));
  // the woods: tall trees with berry bushes, leaving the campfire and cabin clear
  const CAMP = { x: 1520, y: 2620 };
  const rng = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(4242);
  for (let gy = 2330; gy < H - 20; gy += 104) for (let gx = 60; gx < 3010; gx += 128) {
    const x = Math.round(gx + (rng() - 0.5) * 84), y = Math.round(gy + (rng() - 0.5) * 60), k = rng();
    if (Math.hypot((x - CAMP.x) / 1.35, y - CAMP.y) < 190) continue;
    if (x > 380 && x < 740 && y > 2400 && y < 2760) continue;
    if ((Math.abs(x - 1025) < 74 || Math.abs(x - 2025) < 74) && y < 2420) continue;
    if (Math.hypot(x - 2480, y - 2620) < 170) continue;
    if (k < 0.2) continue;
    TREES.push(k > 0.86 ? { id: tid++, x, y, kind: 'berry', fruit: 'berry' } : { id: tid++, x, y, kind: k > 0.62 ? 'oak' : 'pine', fruit: null });
  }

  // Trampolines and giant mushrooms: step on one to bounce sky high.
  const BOUNCERS = [
    { x: 900, y: 1100, k: 'tramp' }, { x: 3330, y: 560, k: 'tramp' }, { x: 3340, y: 1760, k: 'tramp' }, { x: 1880, y: 1130, k: 'tramp' },
    { x: 2480, y: 2570, k: 'shroom' }, { x: 2390, y: 2660, k: 'shroom' }, { x: 2580, y: 2670, k: 'shroom' },
  ];
  // Bus stops for free fast travel.
  const STOPS = [
    { id: 'home', name: 'Home', x: 480, y: 1402 }, { id: 'park', name: 'Park', x: 1340, y: 1402 }, { id: 'shops', name: 'Shops', x: 2490, y: 1402 },
    { id: 'beach', name: 'Beach', x: 3180, y: 1240 }, { id: 'woods', name: 'Woods', x: 1130, y: 2262 },
  ];
  // Where town events happen.
  const HOTSPOTS = [
    { x: 1500, y: 1262, name: 'the Park' }, { x: 1500, y: 1860, name: 'the Orchard' }, { x: 3350, y: 1420, name: 'the Beach' },
    { x: 1520, y: 2640, name: 'the Woods' }, { x: 760, y: 1180, name: 'the Playground' }, { x: 2480, y: 1270, name: 'the Shops' },
  ];
  const ZONES = {
    town: { name: 'Pawville' }, park: { name: 'Duck Pond Park' }, orchard: { name: 'Fruit Orchard' }, beach: { name: 'Sunny Beach' }, woods: { name: 'Whispering Woods' },
  };
  function zoneOf(x, y) {
    if (x > BOARD_X) return 'beach';
    if (y > WOODS_Y) return 'woods';
    if (x > 1070 && x < 1980 && y > 770 && y < 1440) return 'park';
    if (x > 1070 && x < 1980 && y > 1530) return 'orchard';
    return 'town';
  }

  // Garden paths from each front door toward the street: [x, y, w, h]
  const PATHS = [];
  for (const b of BUILDINGS) {
    if (b.type === 'pond' || b.type === 'race') continue;
    const bottom = b.y + b.h;
    const road = ROADS.filter(r => r[2] > r[3] && r[1] >= bottom).sort((a, c) => a[1] - c[1])[0];
    const end = road ? road[1] - 20 : bottom + 70;
    PATHS.push([b.x + b.w / 2 - 19, bottom - 4, 38, end - bottom + 4]);
  }

  // Decorations drawn around the city (they don't block walking).
  const DECOR = [
    { k: 'bench', x: 1185, y: 1060 }, { k: 'bench', x: 1815, y: 1060 }, { k: 'picnic', x: 1700, y: 1395 },
    { k: 'slide', x: 760, y: 1010 }, { k: 'swings', x: 830, y: 1230 }, { k: 'sandbox', x: 660, y: 1360 },
    { k: 'doghouse', x: 610, y: 1110 },
    { k: 'hydrant', x: 915, y: 655 }, { k: 'hydrant', x: 2095, y: 655 }, { k: 'hydrant', x: 915, y: 1425 }, { k: 'hydrant', x: 2095, y: 1555 },
    { k: 'sign', x: 1110, y: 1590, text: 'Orchard' }, { k: 'sign', x: 1110, y: 830, text: 'Park' }, { k: 'sign', x: 2140, y: 1150, text: 'Shops' },
    { k: 'rock', x: 900, y: 560, r: 12 }, { k: 'rock', x: 2950, y: 1250, r: 10 }, { k: 'rock', x: 60, y: 2000, r: 14 }, { k: 'rock', x: 1900, y: 1960, r: 9 },
    { k: 'flowers', x: 1500, y: 1260, n: 8 }, { k: 'flowers', x: 2580, y: 1200, n: 6 }, { k: 'flowers', x: 470, y: 1280, n: 7 },
  ];
  // white picket fences in front of houses, with a gate gap at the path
  const FENCES = [];
  BUILDINGS.forEach((b, i) => {
    if (b.type !== 'house' && b.type !== 'home' && b.type !== 'realty') return;
    const fy = b.y + b.h + 74, cx = b.x + b.w / 2, x0 = b.x - 34, x1 = b.x + b.w + 34;
    if (ROADS.some(r => r[2] > r[3] && fy > r[1] - 34 && fy < r[1] + r[3] + 34)) return;
    FENCES.push([x0, fy, cx - 30 - x0], [cx + 30, fy, x1 - cx - 30]);
    DECOR.push({ k: 'bowl', x: b.x + b.w + 14, y: b.y + b.h + 40 });
    if (i % 2) DECOR.push({ k: 'ball', x: b.x - 10, y: b.y + b.h + 46 });
  });
  for (const [x, y, w] of FENCES) DECOR.push({ k: 'fence', x, y, w });
  BUILDINGS.forEach((b, i) => {
    if (b.type === 'house' || b.type === 'home') DECOR.push({ k: 'mailbox', x: b.x + b.w / 2 - 42, y: b.y + b.h + 36, c: ['#e2574c', '#5a8fd6', '#5aa469', '#ffc94d'][i % 4] });
  });
  [[40, 40], [940, 40], [1110, 40], [1940, 40], [2110, 40], [2960, 40], [40, 640], [460, 620], [1550, 600], [2560, 620], [40, 820], [940, 820],
   [2120, 820], [2960, 820], [40, 1400], [2960, 1400], [40, 1580], [940, 1580], [2960, 1580], [460, 2150], [2620, 2150], [1960, 2150], [2960, 2160],
   [1110, 1420], [1940, 820], [700, 1420], [2130, 1420], [2600, 1400]]
    .forEach(([x, y], i) => DECOR.push({ k: 'bush', x, y, r: 12 + (i % 3) * 3, c: ['#4f9e57', '#5aa469', '#46905a'][i % 3], f: [null, '#ff8fb1', '#ffd84a', null, '#b48cf0'][i % 5] }));

  // beach things
  [['umbrella', 3300, 250, '#ff7a59'], ['umbrella', 3420, 560, '#5a8fd6'], ['umbrella', 3310, 1560, '#ffc94d'], ['umbrella', 3450, 1800, '#5aa469'], ['umbrella', 3320, 2080, '#e2789a'], ['umbrella', 3300, 2450, '#9c7ad8'],
   ['castle', 3480, 420], ['castle', 3400, 1660], ['castle', 3470, 2230], ['lifeguard', 3500, 1300], ['surf', 3170, 1010], ['surf', 3200, 1960], ['boat', 3490, 2620], ['boat', 3500, 90]]
    .forEach(([k, x, y, c]) => DECOR.push({ k, x, y, c }));
  [[3260, 420], [3520, 620], [3380, 860], [3530, 1100], [3290, 1500], [3520, 1640], [3260, 1880], [3530, 2000], [3360, 2290], [3270, 2700], [3520, 2480], [3400, 120]]
    .forEach(([x, y], i) => DECOR.push({ k: i % 2 ? 'starfish' : 'shell', x, y }));
  // woods things
  DECOR.push({ k: 'campfire', x: CAMP.x, y: CAMP.y }, { k: 'tent', x: CAMP.x - 150, y: CAMP.y - 60, c: '#ff9a5a' }, { k: 'tent', x: CAMP.x + 155, y: CAMP.y - 50, c: '#5fb0ea' },
    { k: 'log', x: CAMP.x - 70, y: CAMP.y + 62 }, { k: 'log', x: CAMP.x + 78, y: CAMP.y + 56 }, { k: 'log', x: 2140, y: 2500 }, { k: 'log', x: 260, y: 2820 });
  [[200, 2380], [820, 2560], [900, 2860], [1240, 2480], [1800, 2820], [1870, 2420], [2240, 2760], [2700, 2480], [2820, 2800], [2940, 2380], [560, 2880], [1330, 2880]]
    .forEach(([x, y], i) => DECOR.push({ k: 'mushrooms', x, y, c: ['#f0604a', '#a86fd6', '#5fb0ea'][i % 3] }));
  DECOR.push({ k: 'sign', x: 1090, y: 2330, text: 'Woods' }, { k: 'sign', x: 3040, y: 800, text: 'Beach' }, { k: 'sign', x: 2100, y: 2330, text: 'Woods' });
  DECOR.push({ k: 'fountain', x: 2560, y: 1240 });
  for (const s of STOPS) DECOR.push({ k: 'bus', x: s.x, y: s.y - 14, text: s.name });

  const LAMPS = [];
  for (let y = 160; y < H; y += 420) LAMPS.push([BOARD_X + 6, y]);
  for (let x = 150; x < TOWN_W; x += 400) { LAMPS.push([x, 665]); LAMPS.push([x, 1425]); }

  // Species: sound, how they move, and their own sentences.
  const SPECIES = {
    dog: { name: 'Dog', sound: 'Woof!', poops: true,
      roam: ['Is that a squirrel?!', 'I smell pizza somewhere.', 'Nobody can catch me!', 'Zoomies time!', 'Wanna race?'],
      eat: ['Crunch crunch, yum!', 'Best. Dinner. Ever.', 'More please?'],
      play: ['Throw it again!', 'I got it! I got it!', 'Fetch is my favorite job.'],
      wash: ['Bath? Okay... fine.', 'I smell like flowers now.', 'Shake shake shake!'],
      talk: ['You are my best friend.', 'Can we go to the park?', 'I dug a hole. Sorry.'],
      caught: ['Okay, you got me!', 'Do you have snacks?', 'Take me home!'] },
    cat: { name: 'Cat', sound: 'Meow.', poops: false,
      roam: ['I am not lost. I am exploring.', 'This sidewalk is mine now.', 'Catch me? Ha.', 'I meant to do that.'],
      eat: ['Acceptable.', 'Fish? You may stay.', 'Purrr... fine, it is good.'],
      play: ['The string! Get the string!', 'I will pounce. Later.', 'Box? I love box.'],
      wash: ['Water?! Betrayal!', 'I clean myself, thank you.', 'Hiss... okay, I feel fancy.'],
      talk: ['Pet me. No, stop. Pet me.', 'Your lap is warm.', 'I knocked your cup over.'],
      caught: ['Hmph. You are fast.', 'I allow this.', 'Carry me like royalty.'] },
    rabbit: { name: 'Rabbit', sound: '*thump thump*', poops: false,
      roam: ['Hop hop hop!', 'Is there clover here?', 'My ears hear everything.'],
      eat: ['Carrots! Crunchy!', 'Munch munch munch.', 'Lettuce is life.'],
      play: ['Binky time!', 'Watch me jump!', 'Tunnels are the best.'],
      wash: ['Soft and fluffy now!', 'My ears got wet.', 'Brush me more!'],
      talk: ['Nose wiggle hello!', 'I hid a snack.', 'Do you have hay?'],
      caught: ['Hop... stop.', 'You hop fast too!', 'Gentle, please!'] },
    guineapig: { name: 'Guinea Pig', sound: 'Wheek wheek!', poops: false,
      roam: ['Wheek! Where is my hidey house?', 'I am a little potato on legs.', 'Popcorn jump!'],
      eat: ['Wheeeek! Veggies!', 'Cucumber! My favorite!', 'Nom nom nom.'],
      play: ['Popcorn! Popcorn!', 'I zoom in circles.', 'Peekaboo!'],
      wash: ['Squeaky clean!', 'So fluffy!', 'Brrr, towel please.'],
      talk: ['Chut chut chut.', 'I like you.', 'Is it veggie time?'],
      caught: ['Wheek! Okay!', 'I am small, be careful!', 'Snuggle time?'] },
    hamster: { name: 'Hamster', sound: 'Squeak!', poops: false,
      roam: ['I left my wheel.', 'Cheeks full of seeds!', 'Tiny feet, big plans.'],
      eat: ['Into the cheek pouch!', 'Seeds! Seeds!', 'Saving some for later.'],
      play: ['Run, run, run!', 'Ball roll time!', 'Wheel champion!'],
      wash: ['Sand bath, please!', 'I am shiny now.', 'Squeaky clean!'],
      talk: ['I am very small.', 'I hid 47 seeds.', 'Squeak hello!'],
      caught: ['Eep! Okay!', 'Hold me softly!', 'Home to my wheel?'] },
    ferret: { name: 'Ferret', sound: 'Dook dook!', poops: false,
      roam: ['Dook! I stole a sock!', 'Weasel war dance!', 'Into the tube!'],
      eat: ['Dook dook, yummy!', 'Snack attack!', 'Gone in one bite.'],
      play: ['Chase me! Dook!', 'I hid your keys.', 'Wrestle time!'],
      wash: ['Slippery ferret!', 'I smell less ferrety.', 'Dook... wet.'],
      talk: ['Dook dook dook!', 'I have so much energy.', 'Where are the socks?'],
      caught: ['Dook! You win!', 'Wiggle wiggle!', 'Okay, I will nap now.'] },
    bird: { name: 'Bird', sound: 'Tweet tweet!', poops: false, flies: true,
      roam: ['I can see the whole city!', 'Up, up and away!', 'Pretty bird! Pretty bird!'],
      eat: ['Seeds! Crunch!', 'Millet spray, yes!', 'Peck peck peck.'],
      play: ['Watch my dance!', 'I can say hello!', 'Bell! Ring the bell!'],
      wash: ['Splish splash!', 'Feathers fluffed!', 'Shower song time!'],
      talk: ['Hello! Hello!', 'Who is a good bird? Me!', 'Whistle with me!'],
      caught: ['Okay, I will perch.', 'Nice catch!', 'Fly me home!'] },
    turtle: { name: 'Turtle', sound: '...', poops: false, slow: true,
      roam: ['Slow... and... steady...', 'I am going... somewhere.', 'Nice day... for a walk.'],
      eat: ['Lettuce... mmm.', 'Strawberry... yes.', 'Crunch... slowly.'],
      play: ['Race? I... will win.', 'I hid... in my shell.', 'Wheee... slowly.'],
      wash: ['Shiny... shell.', 'I like... water.', 'Ahh... nice.'],
      talk: ['I am... 40 years... old.', 'Take... your time.', 'Hello... friend.'],
      caught: ['You... got me.', 'I was... going to win.', 'Okay... home.'] },
    frog: { name: 'Frog', sound: 'Ribbit!', hops: true,
      roam: ['Best. Rain. Ever.', 'Boing! Boing!', 'Is that a fly?', 'Every puddle is my pool!'],
      eat: ['Slurp! Got it!', 'Flies are fine. This is better.', 'Gulp!'],
      play: ['Leapfrog! You go first!', 'Boing boing boing!', 'I can jump over you!'],
      wash: ['More water? YES!', 'Splash me again!', 'I live for this.'],
      talk: ['Ribbit means hello.', 'I like you a lily lot.', 'My feet are sticky!'],
      caught: ['Ribbit! You hopped higher!', 'Is there a pond at your place?', 'Okay, but bring puddles!'] },
    axolotl: { name: 'Axolotl', sound: 'Blub blub!',
      roam: ['I am always smiling!', 'Wiggle wiggle!', 'My gills are my hairdo.'],
      eat: ['Blub! Tasty!', 'Nom nom blub.', 'Smiling while eating!'],
      play: ['Bubble time!', 'Catch my bubbles!', 'Swim race!'],
      wash: ['This is my natural state.', 'Bubbles everywhere!', 'Ahhh, water.'],
      talk: ['I can regrow my toes. Cool, right?', 'Blub means I love you.', 'Do you like my gills?'],
      caught: ['Blub! Hello new friend!', 'Yay, a hug!', 'Do you have a bathtub?'] },
    penguin: { name: 'Penguin', sound: 'Honk honk!',
      roam: ['Snow day! Snow day!', 'Waddle waddle!', 'Finally, my kind of weather!', 'Belly slide!'],
      eat: ['Fish! FISH!', 'Honk! Delicious!', 'Down in one gulp.'],
      play: ['Belly slide race!', 'Snowball!', 'Watch me waddle dance!'],
      wash: ['Colder, please!', 'My tuxedo is spotless.', 'Splashy!'],
      talk: ['I am always dressed up.', 'I found you a pebble.', 'Honk means best friend.'],
      caught: ['Honk! You slid faster!', 'Is your freezer comfy?', 'Waddle me home!'] },
    fox: { name: 'Fox', sound: 'Yip yip!',
      roam: ['You cannot catch me!', 'Sneaky, sneaky...', 'My tail is SO fluffy.', 'I know every tree here.'],
      eat: ['Yip! Berries!', 'I pretended to steal it.', 'Yum, sneaky snack.'],
      play: ['Pounce!', 'Tag, you are it!', 'I hid it in the leaves!'],
      wash: ['Careful with the tail!', 'Fluffier than ever.', 'Yip! Wet nose!'],
      talk: ['What does the fox say? Yip!', 'I am clever, you know.', 'I trust you.'],
      caught: ['How did you do that?!', 'You are sneakier than me!', 'Okay, you win. Snuggles?'] },
    hedgehog: { name: 'Hedgehog', sound: 'Snuffle!',
      roam: ['I am a tiny pincushion.', 'Snuffle snuffle...', 'Leaves make good beds.'],
      eat: ['Berries! Snuffle!', 'Munch munch.', 'Tiny bites.'],
      play: ['Roly-poly!', 'I am a ball! Wheee!', 'Careful, prickly high five!'],
      wash: ['Every spike is clean!', 'Snuffle... bubbles!', 'Tickles my tummy!'],
      talk: ['I only look grumpy.', 'My tummy is soft. Shh.', 'You are not prickly at all.'],
      caught: ['Oh! Mind the prickles!', 'I rolled right to you.', 'Is it cozy at home?'] },
    redpanda: { name: 'Red Panda', sound: 'Huff!',
      roam: ['I stand up when surprised!', 'Bamboo? Anyone?', 'My tail has stripes!'],
      eat: ['Bamboo! My favorite!', 'Crunchy leaves.', 'Both paws are busy.'],
      play: ['Hands up! Boo!', 'Climb time!', 'Tumble tumble!'],
      wash: ['Extra fluffy tail, please.', 'I look so handsome.', 'Paws up!'],
      talk: ['I am not a panda. Or red. Okay, red.', 'I nap 17 hours a day.', 'You are pandastic.'],
      caught: ['Paws up! You got me!', 'You found the rare one!', 'Can I climb your curtains?'] },
    capybara: { name: 'Capybara', sound: 'Mmm.',
      roam: ['Everything is fine.', 'I am friends with everyone.', 'Relax. It is the beach.', 'A bird sat on me. Nice.'],
      eat: ['Mmm. Good.', 'Watermelon? Perfect.', 'I am at peace.'],
      play: ['I will sit. You play.', 'This is fun. Mmm.', 'Put an orange on my head.'],
      wash: ['Hot bath. Yes.', 'Ahhh. Spa day.', 'So relaxed.'],
      talk: ['No worries.', 'You seem nice.', 'Let us just vibe.'],
      caught: ['Okay. Sure.', 'I was not running anyway.', 'Do you have a hot tub?'] },
    crab: { name: 'Crab', sound: 'Click clack!', sideways: true,
      roam: ['Sideways is the best ways!', 'Click clack!', 'Do not step on my sandcastle!'],
      eat: ['Pinch pinch, yum!', 'I will take two. One per claw.', 'Seaweed snack!'],
      play: ['Claw dance!', 'Rock paper scissors! I pick scissors.', 'Shuffle shuffle!'],
      wash: ['Salty bath, please!', 'Shiny shell!', 'Bubbles!'],
      talk: ['I am not crabby. I am happy!', 'High claw!', 'The sea says hi.'],
      caught: ['Click! No pinching, promise!', 'You walk frontways? Weird!', 'Bring some sand!'] },
    unicorn: { name: 'Unicorn', sound: 'Neigh! *sparkle*',
      roam: ['Only true friends can see me.', 'Follow the rainbow!', 'Sparkle sparkle!'],
      eat: ['Cupcakes give me magic.', 'Mmm, rainbow flavor!', 'My horn is glowing!'],
      play: ['Gallop on the clouds!', 'I made you a rainbow!', 'Magic sparkle dance!'],
      wash: ['Glitter shampoo only.', 'My mane is so silky!', 'Shiny horn!'],
      talk: ['You are magical too.', 'I believe in you.', 'Wishes do come true.'],
      caught: ['You found me! Make a wish!', 'Your heart is pure sparkle!', 'Let us fly home!'] },
  };

  // What each kind of buddy does while it follows you around town.
  const PERKS = {
    dog: 'Super sniffer: points an arrow at rare pets nearby.', cat: 'Lucky paws: catches pay 15% more.', rabbit: 'Bunny hop: you jump higher and run 8% faster.',
    guineapig: 'Best friend: caring for pets pays 50% more.', hamster: 'Cheeky saver: fruit sells for double.', ferret: 'Treasure hunter: finds coins while you walk.',
    bird: 'Lookout: your net reaches farther.', turtle: 'Patient pal: your streak lasts 45 seconds longer.', frog: 'Rain lover: rain and storms never slow you down.',
    axolotl: 'Healer: your pets get hungry and dirty more slowly.', penguin: 'Snow slider: snow never slows you down.', fox: 'Zoomies: dash recharges twice as fast.',
    hedgehog: 'Forager: pick 2 fruit at a time.', redpanda: 'Party animal: balloons and presents pay double.', capybara: 'Chill friend: pets stay calm and flee less.',
    crab: 'Shiny finder: finds coins while you walk.', unicorn: 'Pure magic: catches pay 30% more and XP is doubled.',
  };

  const WEATHER_LINES = {
    sunny: ['What a sunny day!', 'Warm sun on my back.', 'Perfect weather for running!'],
    rain: ['Puddles! Splash!', 'I am getting soggy.', 'Rain is loud on my ears.'],
    wind: ['Whoosh! My ears are flapping!', 'The wind smells like adventure.', 'Hold on to your hat!'],
    snow: ['Snow! Cold toes!', 'I made a snow angel.', 'Brrr, find me a blanket.'],
    storm: ['Thunder scares me!', 'Hide! Big boom!', 'I want to be inside.'],
  };

  // Breeds. speed in pixels per second, pay in dollars per catch.
  const BREEDS = [
    ['dog', 'Labrador', 95, 10, '#d9a441', '#b5832c'],
    ['dog', 'Bulldog', 55, 9, '#c9a27a', '#f3eee6'],
    ['dog', 'Greyhound', 190, 18, '#9a8f87', '#d8d0c8', { rare: 1 }],
    ['dog', 'Dalmatian', 120, 14, '#f7f5f0', '#222222'],
    ['dog', 'Corgi', 105, 12, '#d98b3a', '#fbf3e6'],
    ['dog', 'Husky', 150, 16, '#8c949c', '#f4f4f4', { rare: 1 }],
    ['dog', 'Poodle', 100, 13, '#f2efe9', '#d9d0c4'],
    ['dog', 'Shiba Inu', 130, 15, '#d4762f', '#fbefe0'],
    ['cat', 'Tabby', 140, 12, '#c08a4a', '#7a5328'],
    ['cat', 'Siamese', 150, 15, '#efe2c8', '#5a4030'],
    ['cat', 'Black Cat', 160, 18, '#2b2b2b', '#4a4a4a', { night: 1 }],
    ['cat', 'Persian', 110, 14, '#e8e2d8', '#c9bfb2'],
    ['cat', 'Maine Coon', 130, 16, '#8a6a4a', '#d9c4a8', { rare: 1 }],
    ['rabbit', 'Holland Lop', 120, 6, '#b88a5c', '#f0e0c8'],
    ['rabbit', 'Dutch', 130, 7, '#f7f5f0', '#2a2a2a'],
    ['rabbit', 'Lionhead', 115, 8, '#e6d3b3', '#c9a77a'],
    ['rabbit', 'Flemish Giant', 90, 10, '#8d8a86', '#b8b4ae', { rare: 1 }],
    ['guineapig', 'Abyssinian', 80, 5, '#a0643a', '#f2e6d6'],
    ['guineapig', 'Peruvian', 70, 6, '#e8d6b0', '#a07a50'],
    ['guineapig', 'Teddy', 75, 6, '#7a5a40', '#c9a67e'],
    ['hamster', 'Syrian', 100, 4, '#e0a96d', '#fbf1e2'],
    ['hamster', 'Dwarf', 110, 5, '#b6aea4', '#f2efea'],
    ['hamster', 'Roborovski', 140, 7, '#d9b98f', '#fbf6ec', { night: 1 }],
    ['ferret', 'Sable', 170, 16, '#6b4b33', '#e9dccb'],
    ['ferret', 'Albino', 165, 18, '#f4efe6', '#e8c8c0', { rare: 1 }],
    ['ferret', 'Cinnamon', 170, 17, '#a5683f', '#efd9c0', { night: 1 }],
    ['bird', 'Parakeet', 210, 20, '#5cc85a', '#f5e14a'],
    ['bird', 'Cockatiel', 200, 22, '#d9d6c4', '#f5d24a'],
    ['bird', 'Cockatoo', 190, 26, '#f8f8f0', '#f5e04a', { rare: 1 }],
    ['bird', 'Lovebird', 220, 24, '#7dd36a', '#f07a4a'],
    ['bird', 'Owl', 200, 30, '#9a774f', '#f1e0bd', { night: 1, rare: 1, zones: ['woods', 'orchard'] }],
    ['turtle', 'Box Turtle', 25, 3, '#6b7a3a', '#c9a24a'],
    ['turtle', 'Red-eared Slider', 30, 4, '#4f7a3a', '#c94a3a'],
    ['turtle', 'Tortoise', 18, 5, '#8a7a4a', '#c9b07a'],
    // Saves remember breeds by position, so only add new ones at the end.
    ['frog', 'Tree Frog', 90, 14, '#7ed04b', '#f4f7b8', { weather: 'rain' }],
    ['frog', 'Strawberry Frog', 105, 24, '#f0503f', '#4a78e0', { weather: 'rain', rare: 1 }],
    ['axolotl', 'Pink Axolotl', 60, 28, '#ffb3c9', '#f0608f', { weather: 'rain', rare: 1 }],
    ['penguin', 'Little Penguin', 75, 16, '#5b7fc4', '#ffffff', { weather: 'snow' }],
    ['penguin', 'Emperor Penguin', 65, 26, '#3c4358', '#ffc94d', { weather: 'snow', rare: 1 }],
    ['fox', 'Red Fox', 165, 20, '#f07f34', '#fff3e2', { zones: ['woods'] }],
    ['fox', 'Arctic Fox', 170, 30, '#eef4fb', '#ffffff', { weather: 'snow', rare: 1 }],
    ['hedgehog', 'Forest Hedgehog', 45, 9, '#8a6446', '#f3dcb8', { zones: ['woods'] }],
    ['redpanda', 'Red Panda', 120, 28, '#d9632b', '#fff0dc', { zones: ['woods'], rare: 1 }],
    ['capybara', 'Capybara', 40, 18, '#b0794a', '#8f5d36', { zones: ['beach'] }],
    ['crab', 'Beach Crab', 85, 8, '#ff6a4d', '#ffd0a8', { zones: ['beach'] }],
    ['unicorn', 'Rainbow Unicorn', 185, 200, '#ffffff', '#ff9ad5', { weather: 'rainbow', rare: 1, legend: 1 }],
  ].map(([species, name, speed, pay, color, accent, f], i) => ({
    i, species, name, speed, pay, color, accent,
    rare: !!(f && f.rare), night: !!(f && f.night), legend: !!(f && f.legend), weather: (f && f.weather) || null, zones: (f && f.zones) || null,
    care: Math.max(1, Math.round(pay * 0.25)),
  }));

  const HOMES = [
    { id: 'studio', name: 'Cozy Studio', price: 0, cap: 2, mult: 1, kind: 'apartment', features: [], blurb: 'A tiny apartment. Everyone starts here.' },
    { id: 'apt', name: 'City Apartment', price: 3000, cap: 4, mult: 1.1, kind: 'apartment', features: ['balcony'], blurb: 'A sunny apartment with a pet balcony.' },
    { id: 'town', name: 'Townhouse', price: 20000, cap: 6, mult: 1.25, kind: 'house', features: ['backyard', 'doghouse'], blurb: 'A backyard with a red doghouse.' },
    { id: 'pool', name: 'Pool House', price: 85000, cap: 9, mult: 1.5, kind: 'house', features: ['backyard', 'doghouse', 'pool'], blurb: 'Backyard, doghouse and a dog pool.' },
    { id: 'ranch', name: 'Country Ranch', price: 300000, cap: 14, mult: 2, kind: 'house', features: ['backyard', 'doghouse', 'pool', 'barn'], blurb: 'Huge yard, a barn and a big pool.' },
    { id: 'mansion', name: 'Hilltop Mansion', price: 900000, cap: 24, mult: 3, kind: 'house', features: ['backyard', 'doghouse', 'pool', 'barn', 'fountain'], blurb: 'The biggest home in Pawville.' },
  ];

  const SHOP = [
    { id: 'food', name: 'Food bag', price: 15, gives: { meals: 5 }, desc: '5 meals for any animal.' },
    { id: 'shampoo', name: 'Shampoo', price: 10, gives: { washes: 5 }, desc: '5 baths.' },
    { id: 'treats', name: 'Treats', price: 20, gives: { treats: 5 }, desc: '5 treats. Toss one with Q to call pets over, or feed it at home.' },
    { id: 'net', name: 'Big net', price: 400, perm: 'net', desc: 'A bigger hoop. Catch pets from farther away.' },
    { id: 'golden', name: 'Golden net', price: 5000, perm: 'golden', desc: 'The biggest reach, and catches pay 10% more.' },
    { id: 'sneakers', name: 'Fast sneakers', price: 1500, perm: 'sneakers', desc: 'Run 25% faster.' },
    { id: 'board', name: 'Skateboard', price: 3000, perm: 'board', desc: 'Roll 35% faster on streets and the boardwalk.' },
    { id: 'springs', name: 'Spring shoes', price: 800, perm: 'springs', desc: 'Jump much higher. Boing!' },
    { id: 'ball', name: 'Ball', price: 60, perm: 'ball', desc: 'Play pays $1 more.' },
    { id: 'frisbee', name: 'Frisbee', price: 300, perm: 'frisbee', desc: 'Play pays $2 more.' },
    { id: 'collar', name: 'Sparkly collar', price: 50, gives: { collars: 1 }, desc: 'Put on a pet: it earns 10% more.' },
    { id: 'gnome', name: 'Garden gnome', price: 80, decor: 'gnome', desc: 'Yard decoration.' },
    { id: 'flowers', name: 'Flower bed', price: 200, decor: 'flowers', desc: 'Yard decoration.' },
    { id: 'lights', name: 'String lights', price: 600, decor: 'lights', desc: 'Yard decoration. Glows at night.' },
    { id: 'statue', name: 'Dog statue', price: 2500, decor: 'statue', desc: 'Yard decoration.' },
  ];

  const HATS = [
    { id: 'party', name: 'Party hat', price: 50 }, { id: 'flower', name: 'Flower crown', price: 120 }, { id: 'catears', name: 'Cat ears', price: 200 },
    { id: 'bunny', name: 'Bunny ears', price: 200 }, { id: 'santa', name: 'Santa hat', price: 250 }, { id: 'cowboy', name: 'Cowboy hat', price: 400 },
    { id: 'froggy', name: 'Froggy hat', price: 600 }, { id: 'propeller', name: 'Propeller hat', price: 900 }, { id: 'wizard', name: 'Wizard hat', price: 2000 },
    { id: 'unihorn', name: 'Unicorn horn', price: 5000 }, { id: 'crown', name: 'Royal crown', price: 25000 },
  ];
  const HAIRSTYLES = ['short', 'long', 'curly', 'bun', 'spiky', 'pony', 'cap'];

  // Pet races at the beach. Each cup is unlocked by winning the one before it.
  const CUPS = [
    { id: 'puppy', name: 'Puppy Cup', prizes: [40, 20, 10, 5], pace: 0.9, hurdles: 11, blurb: 'An easy first race.' },
    { id: 'silver', name: 'Silver Cup', prizes: [120, 60, 30, 10], pace: 1, hurdles: 15, blurb: 'Faster rivals and more hurdles.' },
    { id: 'gold', name: 'Gold Cup', prizes: [350, 150, 70, 20], pace: 1.1, hurdles: 19, blurb: 'Only for champions!' },
  ];

  // Weather changes on its own and changes how fast everyone moves (kids and animals).
  const WEATHER = {
    sunny: { name: 'Sunny', speed: 1, effect: 'Normal speed.' },
    wind: { name: 'Windy', speed: 1.15, effect: 'The wind pushes everyone 15% faster.' },
    rain: { name: 'Rainy', speed: 0.85, effect: 'Slippery puddles. Everyone is 15% slower.' },
    storm: { name: 'Thunderstorm', speed: 0.75, effect: 'Stormy! Everyone is 25% slower.' },
    snow: { name: 'Snowy', speed: 0.7, effect: 'Deep snow. Everyone is 30% slower.' },
  };
  const WEATHER_ODDS = { sunny: 4, wind: 1.5, rain: 2, storm: 1.2, snow: 1.3 };

  // Catching nets. Reach is how close you need to be; the pet is caught automatically.
  const TOOLS = {
    net: { name: 'Starter net', reach: 90, hoop: 10, rim: '#5a8fd6', bonus: 0 },
    bignet: { name: 'Big net', reach: 120, hoop: 13, rim: '#ff7a59', bonus: 0 },
    golden: { name: 'Golden net', reach: 150, hoop: 16, rim: '#ffc94d', bonus: 0.1 },
  };

  const MAX_MONEY = 1000000;
  const DAY_LENGTH = 600; // seconds for a full day and night
  const NIGHT_START = 0.68; // fraction of the day when night begins

  const PAW = { W, H, TOWN_W, WOODS_Y, BOARD_X, BOARD_W, CAMP, FRUIT, BOUNCERS, STOPS, HOTSPOTS, ZONES, PERKS, HATS, HAIRSTYLES, CUPS, GOLD_PAY: 5, shore, zoneOf, ROADS, BUILDINGS, TREES, LAMPS, PATHS, DECOR, FENCES, WEATHER, WEATHER_ODDS, TOOLS, SPECIES, WEATHER_LINES, BREEDS, HOMES, SHOP, MAX_MONEY, DAY_LENGTH, NIGHT_START };

  PAW.blocked = function (x, y, r, flying, jumping) {
    if (x < r || y < r || x > W - r || y > H - r) return true;
    if (x > shore(y) + (flying ? 60 : 14)) return true;
    if (flying) return false;
    for (const b of BUILDINGS)
      if (b.type === 'pond') { if (((x - b.x - b.w / 2) / (b.w / 2 + r)) ** 2 + ((y - b.y - b.h / 2) / (b.h / 2 + r)) ** 2 < 1) return true; }
      else if (x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) return true;
    if (!jumping) for (const [fx, fy, fw] of FENCES)
      if (x > fx - 4 && x < fx + fw + 4 && y > fy - 10 && y < fy + 4) return true;
    return false;
  };
  // is a breed out right now?
  PAW.isOut = (br, night, weather, rainbow) => (!br.night || night) &&
    (!br.weather || (br.weather === 'rainbow' ? !!rainbow : br.weather === 'rain' ? weather === 'rain' || weather === 'storm' : br.weather === weather));
  PAW.onStreet = (x, y) => (x > BOARD_X - 4 && x < BOARD_X + BOARD_W + 4) || ROADS.some(r => x > r[0] - 6 && x < r[0] + r[2] + 6 && y > r[1] - 6 && y < r[1] + r[3] + 6);
  PAW.isNight = t => ((t / DAY_LENGTH) % 1) >= NIGHT_START;

  if (typeof module !== 'undefined' && module.exports) module.exports = PAW;
  else root.PAW = PAW;
})(this);
