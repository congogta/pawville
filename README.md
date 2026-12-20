# Pawville

A multiplayer pet game that runs in any web browser on PC, Mac, tablets and phones.
Catch pets roaming the city, take care of them for cash, and buy homes you keep forever.
Friends can play together in private rooms with text chat, emotes and Whereby video calls.

## What's in the game

- **34 breeds across 8 animals:** dogs, cats, rabbits, guinea pigs, hamsters, ferrets, birds and turtles.
- **Different speeds and pay:** each breed has its own speed and catch reward. Turtles are slow and pay little. Greyhounds, ferrets and birds are fast and pay the most. Rare breeds sparkle and show up less often.
- **Easy catching:** every kid carries a net. Walk close to a pet and it's caught automatically. The Big net ($400) and Golden net ($5,000) reach farther, and the Golden net pays 10% more.
- **Catch streaks:** catching pets within a minute of each other raises a bonus, up to 2x.
- **Day and night:** a full day lasts 10 minutes and everyone in a room shares it. Night-only breeds (Black Cat, Owl, Roborovski hamster, Cinnamon ferret) pay 50% more.
- **Pet care:** feed, wash, play with, give treats to and talk to your pets. Each one has its own lines.
- **Money:** you start at $0 and money stops at $1,000,000. Pets earn money while you're offline (up to 4 hours), and Jo the babysitter looks after them while you're away.
- **Homes:** six homes, from a free studio up to a $900,000 mansion, some with a backyard, doghouse and dog pool.
- **Pet Shop:** food, shampoo, treats, a pet net, fast sneakers, toys, collars and yard decorations.
- **Weather:** changes by itself every 2 to 4 minutes, the same for everyone in a room. Wind makes everyone (kids and pets) 15% faster. Rain is 15% slower, thunderstorms 25% slower and snow 30% slower. Tap the weather to see what it does and when it changes next.
- **Fruit:** pick apples and oranges from trees and sell them.
- **Dog poop:** scoop it for XP.
- **Goals:** a goal card under your name (like "Catch 3 pets" or "Care for pets 3 times") pays a small bonus when you finish it, then gives you the next one.
- **Sound:** small sound effects for catching, caring, picking and scooping. Turn them off with the speaker button.
- **Neighbors:** computer-controlled neighbor kids wander around and chat.
- **Multiplayer:** the public Town room, or private rooms with a code. Chat is filtered for kids: swear words, links, phone numbers and emails are removed.
- **Video:** Whereby video chat works in private rooms only.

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
- `public/art.js`: all the cartoon drawing: kids, pets, houses, trees, the ground and the backyard scene.
- `public/game.js`: the game you see and play.
- `public/style.css`, `public/index.html`: screen layout.
