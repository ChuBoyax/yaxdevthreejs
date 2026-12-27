/* The island plan. Coordinates are block units: +x east, +z south, 256×256.
   Everything that needs to know where a place is (terrain, buildings, map,
   fast travel, tour, companion) reads it from here. */

/** id → place. `spawn` is where fast travel lands: [x, z, facing (radians, 0 = south)] */
export const LOCATIONS = [
  { id: "plaza", name: "Spawn Plaza", section: "home", label: "Home", at: [128, 128], r: 19, spawn: [128, 140, Math.PI],
    blurb: "The heart of the island. Every road starts here." },
  { id: "house", name: "Developer's House", section: "about", label: "About Me", at: [64, 134], r: 17, spawn: [82, 134, -Math.PI / 2],
    blurb: "Three monitors, blue light, and the story behind the code." },
  { id: "lab", name: "Technology Laboratory", section: "resume", label: "Technical Skills", at: [134, 74], r: 18, spawn: [134, 92, Math.PI],
    blurb: "Every tool in the stack, running on its own pedestal." },
  { id: "city", name: "Project City", section: "projects", label: "Projects", at: [184, 118], r: 38, spawn: [154, 104, Math.PI / 2],
    blurb: "Eleven real systems, each with a building of its own." },
  { id: "academy", name: "Academy", section: "resume", label: "Education", at: [187, 177], r: 17, spawn: [187, 160, 0],
    blurb: "From Baldoza Elementary to a BS in Information Technology." },
  { id: "tower", name: "Corporate Tower", section: "experience", label: "Work Experience", at: [148, 175], r: 13, spawn: [148, 160, 0],
    blurb: "Creative Dev Labs and the career timeline." },
  { id: "hall", name: "Achievement Hall", section: "projects", label: "Achievements", at: [168, 208], r: 14, spawn: [168, 193, 0],
    blurb: "One trophy, properly earned." },
  { id: "library", name: "Digital Library", section: "blog", label: "Blog", at: [128, 200], r: 15, spawn: [128, 184, 0],
    blurb: "Pull a book from the shelf and read." },
  { id: "archive", name: "Archive Hall", section: "resume", label: "Résumé", at: [103, 172], r: 12, spawn: [118, 171, -Math.PI / 2],
    blurb: "The full record. The PDF stays under lock and key." },
  { id: "community", name: "Community Plaza", section: "testimonials", label: "Testimonials & Feedback", at: [88, 209], r: 15, spawn: [100, 204, -Math.PI / 2],
    blurb: "Message boards by the water. Leave one of your own." },
  { id: "comms", name: "Communication Tower", section: "contact", label: "Contact", at: [44, 190], r: 14, spawn: [57, 193, -Math.PI / 2],
    blurb: "Best signal on the island. Best sunset, too." },
];
export const LOC = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

/** city lots — `rot` is the direction the front door faces: 0 south, 1 east, 2 north, 3 west */
export const LOTS = {
  lts:      { at: [163, 91], rot: 0, size: [15, 13] },
  ibis:     { at: [180, 91], rot: 0, size: [14, 13] },
  hnvs:     { at: [200, 90], rot: 0, size: [22, 15] },
  idmaker:  { at: [163, 116], rot: 2, size: [13, 11] },
  naturodoc:{ at: [181, 116], rot: 2, size: [14, 11] },
  rfv:      { at: [199, 116], rot: 2, size: [14, 11] },
  mlgcl:    { at: [163, 128], rot: 0, size: [15, 10] },
  christine:{ at: [181, 128], rot: 0, size: [12, 10] },
  yaxdedal: { at: [199, 128], rot: 0, size: [12, 10] },
  hsashs:   { at: [166, 150], rot: 2, size: [18, 12] },
  lmbs:     { at: [220, 104], rot: 3, size: [14, 18] },
};

/** flattened building sites: centre, half-size, height, soft edge */
export const PADS = [
  { x: 128, z: 128, r: 19, h: 16, b: 9 },
  { x: 64, z: 134, hx: 17, hz: 14, h: 16, b: 9 },
  { x: 134, z: 75, hx: 17, hz: 15, h: 19, b: 9 },
  { x: 187, z: 104, hx: 35, hz: 20, h: 16, b: 8 },
  { x: 183, z: 139, hx: 32, hz: 19, h: 16, b: 7 },
  { x: 218, z: 104, hx: 10, hz: 13, h: 15, b: 5 },
  { x: 187, z: 176, hx: 18, hz: 15, h: 16, b: 7 },
  { x: 148, z: 173, hx: 11, hz: 13, h: 16, b: 7 },
  { x: 168, z: 206, hx: 13, hz: 12, h: 15, b: 6 },
  { x: 128, z: 198, hx: 15, hz: 12, h: 15, b: 6 },
  { x: 103, z: 172, hx: 11, hz: 10, h: 15, b: 6 },
  { x: 88, z: 209, r: 15, h: 13, b: 5 },
  { x: 44, z: 190, r: 13, h: 23, b: 9 },
  { x: 74, z: 56, r: 7, h: 48, b: 8 },          // summit viewpoint
  { x: 38, z: 146, hx: 10, hz: 16, h: 13, b: 5 }, // fishing village
  { x: 60, z: 161, hx: 10, hz: 4, h: 17, b: 3 },  // rice terraces
  { x: 60, z: 170, hx: 9, hz: 4, h: 15, b: 3 },
  { x: 206, z: 36, r: 6, h: 17, b: 6 },           // lighthouse islet
];

/** walkable routes: points [x, z, y?]; block + half-width; heights are eased between nodes */
export const PATHS = [
  { k: "path", w: 2, p: [[111, 131, 16], [101, 133, 15], [91, 134, 15], [82, 134, 16]] },
  { k: "path", w: 2, p: [[128, 110, 16], [130, 100, 17], [134, 91, 19]] },
  { k: "path", w: 2, p: [[145, 128, 16], [153, 128, 16]] },
  { k: "path", w: 2, p: [[128, 146, 16], [128, 160, 16], [128, 174, 15], [128, 185, 15]] },
  { k: "path", w: 2, p: [[128, 160, 16], [148, 158, 16], [168, 160, 16], [187, 160, 16]] },
  { k: "path", w: 1.5, p: [[187, 160, 16], [187, 140, 16]] },
  { k: "path", w: 1.5, p: [[128, 160, 16], [120, 168, 15], [114, 171, 15]] },
  { k: "path", w: 1.5, p: [[128, 185, 15], [113, 188, 15], [106, 196, 14], [101, 204, 13]] },
  { k: "path", w: 1.5, p: [[128, 185, 15], [148, 189, 15], [168, 193, 15]] },
  { k: "path", w: 1.5, p: [[76, 203, 13], [74, 201.6, 13], [60, 201.6, 14], [57, 198, 18], [54, 193, 23]] },
  { k: "trail", w: 1.2, p: [[116, 96, 16], [110, 96, 14], [106, 98, 13]] },
  { k: "trail", w: 1.2, p: [[130, 100, 17], [116, 96, 16]] },
  { k: "trail", w: 1.4, p: [[64, 120, 16], [54, 108, 19], [42, 96, 24], [42, 82, 29], [54, 73, 34], [66, 70, 38], [82, 68, 42], [88, 58, 45], [80, 54, 48]] },
  { k: "trail", w: 1.2, p: [[52, 138, 16], [46, 144, 14], [40, 148, 13]] },
  { k: "trail", w: 1.2, p: [[40, 158, 13], [38, 172, 15], [40, 182, 21], [43, 186, 23]] },
  { k: "trail", w: 1.2, p: [[187, 192, 16], [190, 204, 14], [184, 214, 12]] },
];

/** city streets (flat): [x0, z0, x1, z1] inclusive */
export const STREETS = [
  [152, 102, 213, 106], [150, 136, 211, 140], [150, 102, 154, 140], [207, 102, 211, 140],
];

/** river centre-line [x, z, half-width] — water level is the sea's, so it stays swimmable */
export const RIVER = [
  [102, 86, 5.5], [102, 97, 4], [98, 108, 3.4], [97, 122, 3.2], [96, 134, 3.2], [92, 148, 3.2],
  [82, 160, 3.4], [76, 174, 3.4], [71, 188, 3.4], [67, 200, 4], [63, 214, 6], [58, 232, 9],
];

export const WATERFALL = { x: 102, z: 78, w: 5, top: 35, bottom: 12 };
export const ISLETS = [[206, 36, 13, 17], [24, 214, 9, 14], [232, 168, 8, 14]];

export const place = (id) => LOC[id];
export function locationAt(x, z) {
  let best = null, bd = 1e9;
  for (const l of LOCATIONS) {
    const d = Math.hypot(x - l.at[0], z - l.at[1]) - l.r;
    if (d < 3 && d < bd) { bd = d; best = l; }
  }
  return best;
}
