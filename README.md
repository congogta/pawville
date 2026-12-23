# Pawville

A cartoon game about rescuing, collecting and caring for pets. Answer rescue calls, chase golden pets, race, dress up, decorate your backyard and share the town with other players. It runs in any browser on a computer, tablet or phone.

**Play it:** https://pawville.onrender.com

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
```

```bash
npm start
```

Then open http://localhost:3000. Opening `public/index.html` as a file works too, but then you play alone.

## What's in the game

- **57 breeds of 17 kinds of animals.** Some only come out at night, in the rain, in the snow or after a rainbow.
- **Three areas:** the town, Sunny Beach and Whispering Woods, joined by paths and the free Paw Bus.
- **Rescue calls:** nine kinds, from cats in trees to pets drifting out to sea. Stars raise your rescue rank.
- **Golden pets, balloons, events, buried treasure, neighbor favors and hurdle races.**
- **Six homes** with backyards, a yard shop, pet care, renaming and pet friendship hearts.
- **A wardrobe** with haircuts, colors, outfits and eleven hats.
- **Weather, day and night, music and sound,** all drawn and played by code. There are no image or sound files.

## Playing together

Everyone who opens the website joins a public town with up to eight players. More towns open when one is full. **Play together → Play with friends** makes a private room with a code to share. Your pets, cash and progress always stay on your own device.

The server checks chat messages: it hides swear words, links, phone numbers and email addresses, and stops flooding.

### Video chat (optional)

Private rooms can start a [Whereby](https://whereby.com) video call. Set the `WHEREBY_API_KEY` environment variable on the server to switch it on. The key stays on the server, and the public town never has video.

| Variable | What it does |
| --- | --- |
| `PORT` | Port to listen on. Default 3000. |
| `WHEREBY_API_KEY` | Turns on video chat in private rooms. |
| `WEATHER_SECONDS` | How long each kind of weather lasts in shared towns. Default 240. |

## Files

| File | What's in it |
| --- | --- |
| `server.js` | Web server, towns and rooms, chat filter, video |
| `room-rules.js` | The rules for one shared town |
| `public/js/engine.js` | Movement, camera and the main loop |
| `public/js/scenery.js`, `houses.js` | The map and everything standing on it |
| `public/js/dogs.js`, `cats.js`, `rabbits.js`, `guinea-pigs.js`, `wild.js`, `kids.js` | Animals and people |
| `public/js/rescue.js` | Rescue calls, events, golden pets, gear and badges |
| `public/js/places.js` | Beach, woods, bus, favors, wardrobe and yard shop |
| `public/js/together.js`, `rooms.js` | Shared towns |
| `public/js/data.js` | Breeds, homes, goals and saves |
| `scripts/bundle.mjs` | Packs the whole game into one HTML file |

```bash
node scripts/bundle.mjs pawville.html
```

## Saves

Progress is saved in the browser. **Settings** has a backup code to move it to another device. Saves from the first version of Pawville and from Animal Rescue load by themselves.
