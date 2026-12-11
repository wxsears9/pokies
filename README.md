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

Bets run from $0.25 to $10 a spin. Balance, stats and the growing Major/Grand jackpots are saved on the device.

The multi-line machines pay something on about 32–38% of spins, in line with research on Australian pokies
(roughly a third of spins, many of them less than the bet). The 3-reel Vegas machines pay on 13–16%, like the real ones.

**Gamble:** after any win, guess the next card's colour to double it or its suit for 4×, up to 5 times in a row
(gamble limit $5,000). It's a fair guess, so it doesn't change any machine's return.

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
```

Local preview: `python3 tools/serve.py 8791 app`, then open http://localhost:8791 (`?force=holdspin` forces a
feature for testing; it only works on localhost). Bump `VERSION` in `app/sw.js` before deploying changes.

Deploy (GitHub Pages serves the `gh-pages` branch, which is the `app/` folder):

```
git push origin main
git push origin $(git subtree split --prefix app):refs/heads/gh-pages
```
