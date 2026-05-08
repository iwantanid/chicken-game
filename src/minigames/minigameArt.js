const SVG_NS = "http://www.w3.org/2000/svg";

const ICONS = {
  foodBean: [
    ["ellipse", { cx: 32, cy: 34, rx: 19, ry: 15, fill: "#f7c948" }],
    ["path", { d: "M21 31c7 2 16 1 23-5", fill: "none", stroke: "#8f6b20", "stroke-width": 4, "stroke-linecap": "round" }]
  ],
  foodLeaf: [
    ["path", { d: "M13 39c16-29 35-23 39-22 2 16-14 31-39 22Z", fill: "#5fbf75" }],
    ["path", { d: "M18 37c12-2 21-8 31-18", fill: "none", stroke: "#286239", "stroke-width": 4, "stroke-linecap": "round" }]
  ],
  foodBerry: [
    ["circle", { cx: 25, cy: 36, r: 13, fill: "#d76599" }],
    ["circle", { cx: 39, cy: 34, r: 14, fill: "#f27868" }],
    ["path", { d: "M31 20c4-7 10-7 15-4", fill: "none", stroke: "#286239", "stroke-width": 4, "stroke-linecap": "round" }]
  ],
  droplet: [
    ["path", { d: "M32 10c12 15 19 25 19 34 0 10-8 17-19 17s-19-7-19-17c0-9 7-19 19-34Z", fill: "#54a9d8" }],
    ["circle", { cx: 25, cy: 41, r: 5, fill: "#e9f8ff", opacity: 0.9 }]
  ],
  cloud: [
    ["path", { d: "M18 45h29c7 0 12-5 12-11 0-7-5-11-12-11-2-9-10-15-20-13-8 2-13 8-14 16-7 1-11 5-11 10 0 6 6 9 16 9Z", fill: "#def4ff", stroke: "#54a9d8", "stroke-width": 3 }]
  ],
  basket: [
    ["path", { d: "M12 26h40l-5 27H17l-5-27Z", fill: "#ffe2a8", stroke: "#c7834a", "stroke-width": 4, "stroke-linejoin": "round" }],
    ["path", { d: "M22 27c0-10 20-10 20 0", fill: "none", stroke: "#c7834a", "stroke-width": 4, "stroke-linecap": "round" }],
    ["path", { d: "M18 36h28M20 45h24", stroke: "#c7834a", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  sparkle: [
    ["path", { d: "M32 7l7 18 18 7-18 7-7 18-7-18-18-7 18-7 7-18Z", fill: "#f7c948", stroke: "#8f6b20", "stroke-width": 3, "stroke-linejoin": "round" }]
  ],
  star: [
    ["path", { d: "M32 8l7 15 16 2-12 11 3 16-14-8-14 8 3-16L9 25l16-2 7-15Z", fill: "#f7c948", stroke: "#8f6b20", "stroke-width": 3, "stroke-linejoin": "round" }]
  ],
  soap: [
    ["circle", { cx: 28, cy: 34, r: 16, fill: "#ffffff", stroke: "#54a9d8", "stroke-width": 3 }],
    ["circle", { cx: 44, cy: 24, r: 8, fill: "#ffffff", stroke: "#54a9d8", "stroke-width": 3 }],
    ["circle", { cx: 22, cy: 18, r: 6, fill: "#ffffff", stroke: "#54a9d8", "stroke-width": 3 }]
  ],
  creature: [
    ["path", { d: "M16 35c0-16 9-26 16-26s16 10 16 26c0 13-7 21-16 21s-16-8-16-21Z", fill: "#dffbd5", stroke: "#5fbf75", "stroke-width": 4 }],
    ["circle", { cx: 26, cy: 32, r: 3, fill: "#243126" }],
    ["circle", { cx: 38, cy: 32, r: 3, fill: "#243126" }],
    ["path", { d: "M26 42c4 3 8 3 12 0", fill: "none", stroke: "#243126", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  sleepyCreature: [
    ["path", { d: "M16 36c0-16 9-26 16-26s16 10 16 26c0 13-7 20-16 20s-16-7-16-20Z", fill: "#e9f8ff", stroke: "#54a9d8", "stroke-width": 4 }],
    ["path", { d: "M23 33h8M36 33h8M27 43c3 2 7 2 10 0", fill: "none", stroke: "#243126", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  blanket: [
    ["rect", { x: 12, y: 20, width: 40, height: 31, rx: 7, fill: "#fff7bf", stroke: "#c7834a", "stroke-width": 4 }],
    ["path", { d: "M20 30h24M20 40h24", stroke: "#c7834a", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  pillow: [
    ["rect", { x: 14, y: 22, width: 36, height: 24, rx: 10, fill: "#ffffff", stroke: "#54a9d8", "stroke-width": 4 }],
    ["path", { d: "M20 31h24", stroke: "#def4ff", "stroke-width": 4, "stroke-linecap": "round" }]
  ],
  cushion: [
    ["path", { d: "M32 11l6 14 15 2-11 10 3 15-13-8-13 8 3-15-11-10 15-2 6-14Z", fill: "#d76599", stroke: "#8f3e65", "stroke-width": 3, "stroke-linejoin": "round" }]
  ],
  cardBack: [
    ["rect", { x: 15, y: 10, width: 34, height: 44, rx: 6, fill: "#def4ff", stroke: "#54a9d8", "stroke-width": 4 }],
    ["path", { d: "M24 24h16M24 33h16M24 42h16", stroke: "#54a9d8", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  water: [
    ["path", { d: "M32 12c10 12 15 20 15 28 0 8-6 14-15 14s-15-6-15-14c0-8 5-16 15-28Z", fill: "#54a9d8" }]
  ],
  seed: [
    ["ellipse", { cx: 32, cy: 35, rx: 13, ry: 18, fill: "#c7834a", stroke: "#7a4d2c", "stroke-width": 4 }],
    ["path", { d: "M28 25c7 5 10 13 8 22", fill: "none", stroke: "#ffe2a8", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  soil: [
    ["path", { d: "M10 44c9-12 34-12 44 0v8H10v-8Z", fill: "#8f6b20" }],
    ["circle", { cx: 22, cy: 42, r: 5, fill: "#c7834a" }],
    ["circle", { cx: 38, cy: 40, r: 6, fill: "#c7834a" }]
  ],
  sun: [
    ["circle", { cx: 32, cy: 32, r: 13, fill: "#f7c948", stroke: "#8f6b20", "stroke-width": 3 }],
    ["path", { d: "M32 7v9M32 48v9M7 32h9M48 32h9M14 14l7 7M43 43l7 7M50 14l-7 7M21 43l-7 7", stroke: "#f7c948", "stroke-width": 5, "stroke-linecap": "round" }]
  ],
  sprout: [
    ["path", { d: "M32 52V30", stroke: "#286239", "stroke-width": 5, "stroke-linecap": "round" }],
    ["path", { d: "M32 34c-13-14-22-5-23 5 9 6 17 2 23-5Z", fill: "#5fbf75" }],
    ["path", { d: "M32 31c12-13 21-4 22 6-9 5-17 1-22-6Z", fill: "#5fbf75" }]
  ],
  paw: [
    ["circle", { cx: 22, cy: 24, r: 6, fill: "#c7834a" }],
    ["circle", { cx: 32, cy: 19, r: 6, fill: "#c7834a" }],
    ["circle", { cx: 42, cy: 24, r: 6, fill: "#c7834a" }],
    ["path", { d: "M18 45c3-14 25-14 28 0 1 7-29 7-28 0Z", fill: "#c7834a" }]
  ],
  feather: [
    ["path", { d: "M15 50c8-30 25-39 39-36-2 17-14 34-39 36Z", fill: "#def4ff", stroke: "#54a9d8", "stroke-width": 4 }],
    ["path", { d: "M18 48c12-7 21-18 33-31", fill: "none", stroke: "#357092", "stroke-width": 3, "stroke-linecap": "round" }]
  ],
  stone: [
    ["path", { d: "M13 43c2-15 15-25 31-19 12 5 13 21 3 27H20c-5 0-8-3-7-8Z", fill: "#dce8d1", stroke: "#657068", "stroke-width": 4 }]
  ]
};

export function createSvgIcon(name, className = "minigame-svg") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", className);
  svg.setAttribute("viewBox", "0 0 64 64");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");

  for (const [tag, attrs] of ICONS[name] ?? ICONS.sparkle) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      node.setAttribute(key, String(value));
    }
    svg.append(node);
  }

  return svg;
}

export function getMinigameDifficulty(context) {
  if (context?.difficulty) return context.difficulty;
  const minigameId = context?.minigame?.id;
  const playedCount = minigameId ? (context?.run?.minigames?.playedById?.[minigameId] ?? 0) : 0;
  return playedCount >= 2 ? "normal" : "easy";
}
