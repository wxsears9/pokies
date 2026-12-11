// Written by tools/simulate.mjs --tune. Scales each machine's pays (pay) and feature prizes (feat) to its target RTP.
// hit = share of spins that win something; freq = a feature starts about once every N spins.
export default {
  opal: {"pay":1.24289,"feat":3.1075,"hit":0.1963,"freq":{"holdspin":123}},
  koi: {"pay":1.27233,"feat":3.02677,"hit":0.2498,"freq":{"holdspin":143,"freespins":634}},
  volcano: {"pay":1.56072,"feat":2.84645,"hit":0.2636,"freq":{"holdspin":98}},
  rhino: {"pay":1.25916,"feat":4.36926,"hit":0.1819,"freq":{"freespins":597,"rush":138}},
  cosmic: {"pay":1.45615,"feat":4.33733,"hit":0.1731,"freq":{"board":100,"freespins":675}},
  kraken: {"pay":0.89461,"feat":0.91556,"hit":0.2839,"freq":{"collect":16,"zone":76,"freespins":1481,"match3":1557}},
  stallion: {"pay":1.8536,"feat":1,"hit":0.3344,"freq":{"freespins":167}},
  panda: {"pay":4.50729,"feat":1,"hit":0.2211,"freq":{"freespins":367}},
  reef: {"pay":1.34606,"feat":1,"hit":0.3097,"freq":{"freespins":277}},
  neon: {"pay":0.49723,"feat":0.48592,"hit":0.1573,"freq":{"wheel":81}},
  carnival: {"pay":2.00707,"feat":2.1607,"hit":0.187,"freq":{"wheel":140,"freespins":2028}},
  sapphire: {"pay":0.67031,"feat":1,"hit":0.154,"freq":{}},
  ruby: {"pay":0.72043,"feat":1,"hit":0.1312,"freq":{}},
  fruit: {"pay":1.58846,"feat":1,"hit":0.5155,"freq":{}},
};
