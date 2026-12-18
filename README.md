# Pokies

Free-play pokies (slot machines) for fun — no real money. An installable web app that works offline on iPhone and Mac.

**Play:** https://wxsears9.github.io/pokies/

## Machines

14 original machines in five styles, each with its own return to player (RTP) and volatility:

| Style | Machines |
|---|---|
| Hold & Spin | Thunder Opal (90.0%), Golden Koi (88.6%), Volcano Cash (92.1%) |
| Aussie collect features | Rhino Rampage (88.0%), Cosmic Collector (89.1%), Kraken Cash Zone (89.5%) |
| Ways & free games | Wild Stallion (93.0%), Lucky Panda (91.2%), Reef Riches (91.3%) |
| Wheel bonus | Neon Prize Wheel (91.0%), Carnival Wheel (92.8%) |
| Classic Vegas | Sapphire Sevens (92.0%), Triple Ruby (90.0%), Cherry Bells (94.0%) |

**Betting works like an Australian pokie:** pick a denomination (1c to $2), how many lines to play, and the credits bet
per line (ways games bet ×1 to ×10 instead). The total is capped at $10 a spin. Playing fewer lines wins less often but
pays the same per line, so the return doesn't change.

**Jackpot games** use the same panel (lines and bet per line) at 1c, 2c or 5c. Their jackpots
are real amounts: MINI 1,000 credits and MINOR 5,000 credits (so $10 and $50 at 1c, $20 and $100 at 2c, $50 and $250 at
5c), MAJOR from $500 and GRAND from $10,000, both growing with every bet. A bigger bet makes jackpots land more often,
as on Mo' Mummy, so each machine's return stays the same at any bet (checked with `tools/simulate.mjs --bet=1:10`). Balance, stats and the growing Major/Grand jackpots are saved on the device.

**Settings** (⚙︎): a spin-speed slider from 0.25× to 4× (reels, win counts, bonuses), a choice of two looks
(pub cabinet or modern), lobby lights and motion, and sound.

**Symbols:** original hand-painted tiles in `app/img/sym/<machine>/<symbol>.webp`, generated for this app. Any symbol
without a tile falls back to the SVG artwork in `app/js/art.js`. After adding or removing tiles, run
`node tools/sync-painted.mjs` to update the tile list in `app/js/sym.js` and the offline cache in `app/sw.js`.

**Lobby:** a bright gaming-room look: a gold bulb-lettered sign, a linked jackpot sign with LED meters, and each machine
as a little cabinet with a bulb-lit topper. Turned sideways (or on a computer) the lobby stands on a stage with velvet
curtains, footlights, spotlights and a showgirl on each side (original artwork in `app/img`, generated for this app).
The twinkling, chasing bulbs and spotlights stop when Lights & motion is off, or when the device asks for less motion.
The fonts (Lilita One, Doto, Barlow Condensed; SIL Open Font License) are bundled in `app/fonts` so it works offline.

The multi-line machines pay something on about 32–38% of spins, in line with research on Australian pokies
(roughly a third of spins, many of them less than the bet). The 3-reel Vegas machines pay on 13–16%, like the real ones.

**Gamble:** after any win, guess the next card's colour to double it or its suit for 4×, up to 5 times in a row
(gamble limit $5,000). It's a fair guess, so it doesn't change any machine's return. The screen is laid out like the
club machines: suit and colour buttons on each side, the card in the middle, and the last 5 cards, shown by suit only.

## Install

- **iPhone:** open the link in Safari → Share → Add to Home Screen.
- **Mac:** Safari → File → Add to Dock, or Chrome's install button in the address bar.

## How it works

- `app/` is the whole site (no build step). `app/js/engine/` holds the game logic, shared with the simulator.
- Every outcome comes from the browser's crypto random generator and is decided before the reels stop, like a real machine.
- `tools/simulate.mjs` plays millions of spins per machine and writes `app/js/engine/tuning.js`, which scales each
  machine's pays and feature prizes to its target RTP. Classic 3-reel machines are counted exactly over every reel stop.

```
node tools/simulate.mjs            # check every machine
node tools/simulate.mjs --tune     # re-tune after changing machines.js
node tools/buyprice.mjs            # re-price bought features after any re-tune (about 7 minutes)
```

**Feature mode** (top of the lobby): sets the chance of a feature on each spin, from every spin to 1 in 20
(`featureSpin` in the engine; a machine with two features picks between them evenly). It has its own credit and jackpots
and nothing in it reaches the stats: machines play from `store.wallet()`, which swaps all three.

**Names in brackets** (`like` in `machines.js`) say which well-known machine each one plays like. Names, themes and art
here are original.

**Buy a feature** (the BUY button on machines with features): a bought feature is an ordinary spin that starts it,
so it plays out exactly as if it had landed. `tools/buyprice.mjs` sets each price, in bets, to what those spins pay
back divided by the machine's RTP, written to `app/js/engine/buyprices.js`. **Fast spin** (⚡, or F) stops the reels
quickly with no build-up. **Speed** runs 1 to 100 (50 is normal, 1 is ¼ speed, 100 is 4×) and covers reels, win
counts and features; it's on every machine and in Settings.

Local preview: `python3 tools/serve.py 8791 app`, then open http://localhost:8791 (`?force=holdspin` forces a
feature for testing; it only works on localhost). Bump `VERSION` in `app/sw.js` before deploying changes.

Deploy (GitHub Pages serves the `gh-pages` branch, which is the `app/` folder):

```
git push origin main
git push origin $(git subtree split --prefix app):refs/heads/gh-pages
```

**Mac app:** `mac/build.sh` copies the game into a small native app, `mac/build/Pokies.app` (macOS 14 or later, works
offline, about 3 MB). Run it again after changing the game. The app keeps its own balance, separate from the website's.
To test without sound or touching the balance: `mac/build/Pokies.app/Contents/MacOS/Pokies --test script.js shot.png`.
