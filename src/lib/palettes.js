export const PALETTES = [
  { id: "meadow", name: "Meadow", note: "Bright garden", bg: "#EEF7EF", primary: "#16794D", accent: "#F5A524" },
  { id: "blossom", name: "Blossom", note: "Warm rose", bg: "#FFF1F6", primary: "#B32A67", accent: "#FF8A3D" },
  { id: "citrus", name: "Citrus", note: "Sunny amber", bg: "#FFFAEB", primary: "#A45A00", accent: "#E5A100" },
  { id: "lagoon", name: "Lagoon", note: "Fresh teal", bg: "#EBFBFA", primary: "#0C7C7C", accent: "#FFB020" },
  { id: "grape", name: "Grape", note: "Bold violet", bg: "#F6F0FF", primary: "#6A28C9", accent: "#FF6FA5" },
  { id: "ocean", name: "Ocean", note: "Cool and clear", bg: "#EBF8FB", primary: "#0A7288", accent: "#FF7A45" },
  { id: "plum", name: "Plum", note: "Warm and quiet", bg: "#FBF2FB", primary: "#8B2C86", accent: "#2FBFA6" },
  { id: "dusk", name: "Dusk", note: "Evening study", bg: "#101728", primary: "#9DB0FF", accent: "#FFA07A" },
];

export function applyPalette(id) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-palette", id || "meadow");
}
