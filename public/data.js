// Shared game data: used by the browser (window.PAW) and the server (require).
(function (root) {
  const W = 3000, H = 2200;

  // Roads: [x, y, w, h]
  const ROADS = [
    [0, 680, W, 90], [0, 1440, W, 90],
    [980, 0, 90, H], [1980, 0, 90, H],
  ];

  // Buildings block walking. door = true means you can go in.
  const BUILDINGS = [
    { x: 120, y: 160, w: 240, h: 180, type: 'house', name: 'Maple House', color: '#e57c5b' },
    { x: 520, y: 180, w: 260, h: 170, type: 'house', name: 'Lee Family', color: '#7ab0d6' },
    { x: 1180, y: 120, w: 320, h: 300, type: 'apt', name: 'Sunny Apartments', color: '#d9b44a' },
    { x: 1620, y: 200, w: 260, h: 200, type: 'house', name: 'Blue House', color: '#5f86c9' },
    { x: 2200, y: 150, w: 260, h: 190, type: 'house', name: 'Patel House', color: '#9c6bc0' },
    { x: 2600, y: 220, w: 280, h: 200, type: 'house', name: 'Garcia House', color: '#e0a03c' },
    { x: 250, y: 900, w: 300, h: 220, type: 'home', name: 'My Home', color: '#e0634f', door: true },
    { x: 1350, y: 1000, w: 300, h: 180, type: 'pond', name: 'Duck Pond', color: '#4fa3d9' },
    { x: 2200, y: 880, w: 300, h: 220, type: 'shop', name: 'Pet Shop', color: '#3aa6a0', door: true },
    { x: 2620, y: 900, w: 280, h: 200, type: 'realty', name: 'Home Store', color: '#5a7d4d', door: true },
    { x: 150, y: 1650, w: 260, h: 190, type: 'house', name: 'Kim House', color: '#c96f8f' },
    { x: 560, y: 1700, w: 280, h: 200, type: 'house', name: 'Okafor House', color: '#6fb38a' },
    { x: 2250, y: 1650, w: 300, h: 220, type: 'apt', name: 'Pine Towers', color: '#8a8fa8' },
    { x: 2650, y: 1720, w: 240, h: 180, type: 'house', name: 'Rossi House', color: '#d47a3a' },
  ];

  // Trees. fruit: 'apple' | 'orange' | null
  const TREES = [];
  let tid = 0;
  for (let x = 1150; x <= 1900; x += 150)
    for (let y = 1620; y <= 2120; y += 160)
      TREES.push({ id: tid++, x, y, fruit: ((x + y) / 10) % 2 ? 'orange' : 'apple' });
  [[1200, 880], [1780, 880], [1200, 1300], [1780, 1300], [1500, 860], [1500, 1320]]
    .forEach(([x, y], i) => TREES.push({ id: tid++, x, y, fruit: i % 2 ? 'apple' : 'orange' }));
  [[80, 560], [880, 500], [1120, 560], [1920, 560], [2120, 540], [2940, 600], [80, 1300], [880, 1320],
   [2120, 1320], [2940, 1340], [80, 2100], [900, 2120], [2140, 2120], [2940, 2100], [700, 820], [2560, 1300]]
    .forEach(([x, y]) => TREES.push({ id: tid++, x, y, fruit: null }));


  // Garden paths from each front door toward the street: [x, y, w, h]
  const PATHS = [];
  for (const b of BUILDINGS) {
    if (b.type === 'pond') continue;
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
    { k: 'hydrant', x: 955, y: 655 }, { k: 'hydrant', x: 2095, y: 655 }, { k: 'hydrant', x: 955, y: 1425 }, { k: 'hydrant', x: 2095, y: 1555 },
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

  const LAMPS = [];
  for (let x = 150; x < W; x += 400) { LAMPS.push([x, 665]); LAMPS.push([x, 1425]); }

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
    ['bird', 'Owl', 200, 30, '#8a6b4a', '#e9d9b8', { night: 1, rare: 1 }],
    ['turtle', 'Box Turtle', 25, 3, '#6b7a3a', '#c9a24a'],
    ['turtle', 'Red-eared Slider', 30, 4, '#4f7a3a', '#c94a3a'],
    ['turtle', 'Tortoise', 18, 5, '#8a7a4a', '#c9b07a'],
  ].map(([species, name, speed, pay, color, accent, f], i) => ({
    i, species, name, speed, pay, color, accent,
    rare: !!(f && f.rare), night: !!(f && f.night),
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
    { id: 'treats', name: 'Treats', price: 20, gives: { treats: 5 }, desc: '5 treats. A treat doubles care pay.' },
    { id: 'net', name: 'Big net', price: 400, perm: 'net', desc: 'A bigger hoop. Catch pets from farther away.' },
    { id: 'golden', name: 'Golden net', price: 5000, perm: 'golden', desc: 'The biggest reach, and catches pay 10% more.' },
    { id: 'sneakers', name: 'Fast sneakers', price: 1500, perm: 'sneakers', desc: 'Run 25% faster.' },
    { id: 'ball', name: 'Ball', price: 60, perm: 'ball', desc: 'Play pays $1 more.' },
    { id: 'frisbee', name: 'Frisbee', price: 300, perm: 'frisbee', desc: 'Play pays $2 more.' },
    { id: 'collar', name: 'Sparkly collar', price: 50, gives: { collars: 1 }, desc: 'Put on a pet: it earns 10% more.' },
    { id: 'gnome', name: 'Garden gnome', price: 80, decor: 'gnome', desc: 'Yard decoration.' },
    { id: 'flowers', name: 'Flower bed', price: 200, decor: 'flowers', desc: 'Yard decoration.' },
    { id: 'lights', name: 'String lights', price: 600, decor: 'lights', desc: 'Yard decoration. Glows at night.' },
    { id: 'statue', name: 'Dog statue', price: 2500, decor: 'statue', desc: 'Yard decoration.' },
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

  const PAW = { W, H, ROADS, BUILDINGS, TREES, LAMPS, PATHS, DECOR, FENCES, WEATHER, WEATHER_ODDS, TOOLS, SPECIES, WEATHER_LINES, BREEDS, HOMES, SHOP, MAX_MONEY, DAY_LENGTH, NIGHT_START };

  PAW.blocked = function (x, y, r, flying) {
    if (x < r || y < r || x > W - r || y > H - r) return true;
    if (flying) return false;
    for (const b of BUILDINGS)
      if (x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r) return true;
    for (const [fx, fy, fw] of FENCES)
      if (x > fx - 4 && x < fx + fw + 4 && y > fy - 10 && y < fy + 4) return true;
    return false;
  };
  PAW.isNight = t => ((t / DAY_LENGTH) % 1) >= NIGHT_START;

  if (typeof module !== 'undefined' && module.exports) module.exports = PAW;
  else root.PAW = PAW;
})(this);
