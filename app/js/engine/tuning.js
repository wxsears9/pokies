// Written by tools/simulate.mjs --tune. Scales each machine's pays (pay) and feature prizes (feat) to its target RTP.
// hit = share of spins that win something; freq = a feature starts about once every N spins.
export default {
  opal: {"pay":0.60623,"feat":2.83859,"hit":0.3458,"freq":{"holdspin":112}},
  koi: {"pay":0.65162,"feat":2.25976,"hit":0.3399,"freq":{"holdspin":108,"freespins":647}},
  volcano: {"pay":1.56847,"feat":2.82586,"hit":0.3561,"freq":{"holdspin":98}},
  rhino: {"pay":0.67349,"feat":3.18109,"hit":0.3242,"freq":{"rush":102,"freespins":603}},
  cosmic: {"pay":0.79013,"feat":4.53588,"hit":0.334,"freq":{"board":105,"freespins":699}},
  kraken: {"pay":0.90608,"feat":0.9121,"hit":0.3492,"freq":{"collect":16,"zone":76,"match3":1612,"freespins":1441}},
  stallion: {"pay":1.49108,"feat":1,"hit":0.3833,"freq":{"freespins":170}},
  panda: {"pay":1.51599,"feat":1,"hit":0.3598,"freq":{"freespins":386}},
  reef: {"pay":1.34936,"feat":1,"hit":0.3509,"freq":{"freespins":274}},
  neon: {"pay":0.49671,"feat":0.484,"hit":0.1571,"freq":{"wheel":81}},
  carnival: {"pay":1.04638,"feat":2.24794,"hit":0.3658,"freq":{"wheel":146,"freespins":2230}},
  sapphire: {"pay":0.67031,"feat":1,"hit":0.154,"freq":{}},
  ruby: {"pay":0.72043,"feat":1,"hit":0.1312,"freq":{}},
  fruit: {"pay":1.58846,"feat":1,"hit":0.5155,"freq":{}},
};
