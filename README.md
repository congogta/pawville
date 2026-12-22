# Pawville

A multiplayer pet game that runs in any web browser on PC, Mac, tablets and phones.
Catch pets roaming the city, take care of them for cash, and buy homes you keep forever.
Friends can play together in private rooms with text chat, emotes and Whereby video calls.

## What's in the game

- **Three places to explore:** Pawville town with its park, shops and orchard, the Sunny Beach with palms and a boardwalk, and the Whispering Woods with a campfire. Free buses take you between them (press M for the map).
- **46 breeds across 17 animals:** dogs, cats, rabbits, guinea pigs, hamsters, ferrets, birds, turtles, frogs, axolotls, penguins, foxes, hedgehogs, red pandas, capybaras, crabs and one very rare unicorn. Some only live in the woods or at the beach, or only come out at night, in the rain or in the snow.
- **Easy catching:** every kid carries a net. Walk close to a pet and it's caught automatically. Better nets reach farther, and catching pets one after another raises a streak bonus of up to 2x.
- **Jump, dash and bounce:** jump up to pop balloons for coins, bounce on trampolines and giant mushrooms, dash after fast pets, and toss treats to call shy ones.
- **Buddy pets:** pick a pet to walk with you. Every kind of animal has its own power, like finding rare pets or giving you higher jumps.
- **Pet races:** a one-button hurdle race at the beach with three cups to win.
- **Pet album:** collect every breed. Finishing a set pays a big bonus.
- **Town events:** every few minutes there's a pet parade, presents falling from the sky or a golden pet that pays five times more. Everyone in the room sees the same one.
- **Lost pets:** neighbor kids ask you to find a pet for them and pay you when you bring one back.
- **Daily present:** a new one waits in front of your home every day.
- **Dress up:** hairstyles, clothes and hats, from cat ears to a wizard hat.
- **Pet care:** feed, wash, play with, give treats to and talk to your pets. Caring for them fills their hearts.
- **Money and homes:** you start at $0 and money stops at $1,000,000. Buy six homes, from a free studio up to a $900,000 mansion, and decorate the yard. Pets earn money while you're offline (up to 4 hours), and Jo the babysitter looks after them.
- **Day and night:** a full day lasts 10 minutes and everyone in a room shares it. Lamps, windows and fireflies light up the town at night.
- **Weather:** changes by itself every 2 to 4 minutes, the same for everyone in a room. Wind makes everyone (kids and pets) 15% faster. Rain is 15% slower, thunderstorms 25% slower and snow 30% slower. Sometimes a rainbow follows the rain.
- **Goals:** a goal card under your name always has something new to try and pays a small bonus.
- **Sound and music:** cheerful sound effects and music, all made by the game itself. The speaker button turns them off.
- **Multiplayer:** the public Town room, or private rooms with a code. Chat is filtered for kids: swear words, links, phone numbers and emails are removed.
- **Video:** Whereby video chat works in private rooms only.

## Controls

| | Computer | Phone or tablet |
|---|---|---|
| Move | WASD, arrow keys or click | Thumb stick or tap |
| Jump | Space | Jump button |
| Dash | Shift or F | Dash button |
| Toss a treat | Q | Treat button |
| Catch, pick, talk, open | E | Big yellow button |
| Map | M | Tap the little map |

Progress is saved in each player's browser. In the game, **Me → Back up your progress** gives a code for moving it to another device.

## Run it on your computer

```bash
npm install
npm start
```

Then open http://localhost:3000. To try video chat locally, start it with your key:

```bash
WHEREBY_API_KEY=your-key npm start
```

## Put it online with Render

1. Push this folder to a GitHub repository.
2. In Render, choose **New → Blueprint** and pick the repository. Render reads `render.yaml`.
3. When Render asks for `WHEREBY_API_KEY`, paste your Whereby API key. It stays on the server and is never sent to players' browsers.
4. After the deploy finishes, open the `https://pawville-xxxx.onrender.com` address Render gives you.
5. In your Whereby dashboard, add that address to the **allowed domains** for embedding. Without this step, video calls won't load inside the game.

The free Render plan sleeps after about 15 minutes with no visitors. The next visitor waits about a minute while it wakes up, and pets roaming the city reset when that happens. Players' own progress is safe because it's saved in their browsers. A paid Render plan stays awake.

## Files

- `server.js`: web server, multiplayer rooms, shared pet roaming, chat filter, and Whereby room creation.
- `public/data.js`: breeds, speeds, pay, homes, shop items and the city map. Edit this to rebalance the game.
- `public/art.js`: the cartoon drawing: kids, hats, houses, trees, the ground and the backyard scene.
- `public/pets.js`: how each animal is drawn and moves.
- `public/fx.js`: confetti, coins, weather bits, fireflies and big cartoon words.
- `public/audio.js`: sound effects and music.
- `public/race.js`: the pet races.
- `public/game.js`: the game you see and play.
- `public/style.css`, `public/index.html`: screen layout.

## Testing tips

Weather and town events normally take minutes to change. To see them quickly, start the game with shorter times (in seconds):

```bash
WEATHER_SECONDS=20 EVENT_SECONDS=20 npm start
```

Add `?debug` to the address to get a `__paw` helper in the browser console.
