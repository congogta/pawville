# Animal Rescue source code

Built on the Pawville pet simulator, with rescue calls, 26 more breeds, pet
races, gear, badges and town events added on top.

## Play and edit

Extract the ZIP and open `public-src/index.html` in a browser to play solo.
To change the game, open the same file in a text editor, save a change and
refresh the browser. Try searching for `function showSettings` to change
the Settings panel. The file contains the game logic, interface, artwork,
sounds, and embedded fonts with their licenses.

Each browser and site keeps its own progress. To bring your pets along,
choose **Settings → Save to file** in your existing game, then
**Settings → Load file** in your new copy. Save files from the older
Pawville game work too. **Copy save code** does the same job as text, for
places that block downloads. The ZIP contains no player saves.

## Where the new parts are

All of these are in `public-src/index.html`. Search for the text shown.

| Part | Search for |
| --- | --- |
| Rescue calls: wording, clocks and which animals need help | `const callTypes=` |
| Gear shop prices and powers | `const gear=` |
| Rescue ranks and the stars they need | `const ranks=` |
| Badges | `const badges=` |
| Buddy powers | `const perks=` |
| New breeds: names, colors and speed | `const wild=` |
| Race cups and prizes | `const cups=` |
| Presents, golden pet and parade events | `const eventInfo=` |
| Music and sound effects | `window.SND` |
| Styles for the new screens | `Animal Rescue ----------` |

## Chat and multiplayer

- Characters respond offline using handwritten dialogue in
  `public-src/index.html`. Search for `const townTalk` for the reply lists,
  topic matching and riddles. Each conversation has its own history.
- Open **Play together** (T) to host a private room or join by code.
  Use **Copy invite** to share a link. Use a separate browser profile or
  device per player to keep saves independent. Each room has eight seats.
- The room host sets the weather. Players see each other, their walking
  companions, emotes and the same roaming pets. Open the player count
  to meet teammates or see the shared rescue total. A rescue or fruit
  pickup pays the first player to claim it. Cash and home ownership
  remain personal. The host role transfers when someone leaves.
- Each player gets their own rescue calls, balloons, events and races, even
  in a shared room. Golden strays appear in solo play only.
- The shared rules in `public-src/room-engine.mjs` run on both servers.
  The hosted site uses `worker/rooms.mjs` and D1 for temporary encrypted
  room data. The local server runs in memory. No player data is included.
- For the local edition, extract `public-src/Animal-Rescue.zip` and
  follow `Animal-Rescue/Read me.txt`. It includes an optional Node.js Friends server.
  To run the same server from source on a trusted local network, run
  `npm run dev` and open http://localhost:3000. The server listens on
  all interfaces. Stop it with Ctrl+C and keep it off the public internet.

## Rebuild the public web edition

From the folder containing this README, use Bash, Node.js 22 or later
with npm, and Python 3.9 or later available as `python3`. No npm packages
are needed.

```sh
npm run build
npm run validate
```

The build refreshes the offline ZIP and generates `dist/server/index.js`, a Cloudflare Worker containing
the page and both downloads. It also creates `dist/Animal-Rescue-source.zip`.
The list in `scripts/package-source.py` controls which files are shared.
Keep keys, personal data and database contents out of those files.

For your own deployment, use your own project ID in `.openai/hosting.json`.
Bind a D1 database as `DB` and apply `drizzle/0000_private_rooms.sql`.
The placeholder project ID works for local builds. No publishing
credentials are included.
