export const plotsPerTerritory = 9;

export const worlds = [
  {
    code: "AU", number: 1, name: "Aureon", theme: "The Pioneer", palette: ["#f7ce88", "#ad5a36", "#382014"],
    description: "A copper world at the edge of dawn. Number 1 is a symbol of beginnings, independence, and the courage to take the first step.",
    territories: [
      ["First Light Ridge", "Long shadows trace the rim of the first sunrise."],
      ["Copper Dunes", "Wind carves the copper sand into long, luminous arcs."],
      ["Ember Basin", "A sheltered hollow, still warm after the sun has set."],
    ],
  },
  {
    code: "SE", number: 2, name: "Selene", theme: "The Diplomat", palette: ["#e8e7d3", "#7d9b9a", "#202b36"],
    description: "Two small moons keep time above a silver ocean. Number 2 evokes partnership, patience, and the places where different paths meet.",
    territories: [
      ["Mirror Shoals", "Still water holds the reflection of both moons."],
      ["Twin Tides", "Two currents meet at a narrow ribbon of pale sand."],
      ["Pearl Estuary", "Reeds and shell banks shelter a quiet inlet."],
    ],
  },
  {
    code: "LU", number: 3, name: "Lumina", theme: "The Storyteller", palette: ["#f2c3ae", "#af698b", "#42293a"],
    description: "Rose-colored storms paint a different sky each evening. Number 3 is a symbol of imagination, expression, and the delight of making things.",
    territories: [
      ["Prism Fields", "Crystals scatter the daylight over a meadow of violet stone."],
      ["Echo Canyon", "The cliffs carry every voice for one extra beat."],
      ["Orchid Reach", "Low clouds brush the petals of a cliffside garden."],
    ],
  },
  {
    code: "VE", number: 4, name: "Vesper", theme: "The Builder", palette: ["#ddb894", "#8a7554", "#393629"],
    description: "Terraced mountains rise in deliberate steps. Number 4 represents foundations, persistence, and the satisfaction of careful work.",
    territories: [
      ["Keystone Plain", "Square terraces step from the plain up into the hills."],
      ["Basalt Steps", "Dark columns mark an old path up the mountainside."],
      ["Meridian Quarry", "A seam of white stone cuts a straight line through the rock."],
    ],
  },
  {
    code: "AR", number: 7, name: "Arcana", theme: "The Seeker", palette: ["#d7cce9", "#726392", "#252037"],
    description: "A violet world where the longest nights offer the clearest skies. Number 7 is associated with inquiry, solitude, and the habit of looking closer.",
    territories: [
      ["Obsidian Vale", "Black glass catches the faint light of distant stars."],
      ["Quiet Observatory", "A high, windless plateau made for watching the sky."],
      ["Veil Crater", "Violet mist gathers at the base of an ancient impact ring."],
    ],
  },
  {
    code: "OR", number: 11, name: "Oraculum", theme: "The Visionary", palette: ["#f3e2a6", "#a88a56", "#453754"],
    description: "A ringed planet with an aurora visible even in daylight. Master Number 11 evokes intuition, inspiration, and the space between an idea and its realization.",
    territories: [
      ["Halo Crossing", "The planet’s rings meet the horizon in a bright, slender arc."],
      ["Aurora Strand", "Pale green light drifts over a coast of gold sand."],
      ["Lantern Plateau", "Stone spires catch the first colors of each new aurora."],
    ],
  },
];

export function plotId(world, territoryIndex, plotIndex) {
  return `${world.code}-${String(territoryIndex + 1).padStart(2, "0")}-${String(plotIndex + 1).padStart(2, "0")}`;
}

const plotIds = new Set(worlds.flatMap((world) => world.territories.flatMap((territory, territoryIndex) =>
  Array.from({ length: plotsPerTerritory }, (plot, plotIndex) => plotId(world, territoryIndex, plotIndex)))));

export function plotExists(id) {
  return plotIds.has(id);
}
