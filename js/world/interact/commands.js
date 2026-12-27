/* Predefined world commands for Yax AI.
   Only the visitor's own words are matched, against this fixed list. Model
   replies are displayed as text and are never parsed or executed. */
import { LOCATIONS, LOC } from "../world/layout.js";

export const SUGGESTIONS = ["Tell me about Boyet", "Show me your projects", "Take me to the technology lab", "Show me your experience", "How can I contact you?", "Open the portfolio map"];
const PLACES = [
  [/\b(tech(nology)?|skills?)\s*(lab(oratory)?)?\b|\blab(oratory)?\b/, "lab"], [/\b(house|home of|bahay)\b/, "house"], [/\b(project(s)?( city)?|city)\b/, "city"], [/\b(academy|school|education)\b/, "academy"], [/\b(corporate|tower office|experience|career)\b/, "tower"], [/\b(achievement|award|trophy|hall)\b/, "hall"], [/\b(library|blog|articles?|books?)\b/, "library"], [/\b(archive|r[eé]sum[eé]|cv)\b/, "archive"], [/\b(community|testimonials?|feedback)\b/, "community"], [/\b(comm(s|unication)?( tower)?|contact|antenna)\b/, "comms"], [/\b(plaza|spawn|start|fountain)\b/, "plaza"],
];
const GO = /\b(take me|bring me|go to|go|visit|travel|teleport|walk me|show me|lead me|dalhin|punta|pasyal|open|see)\b/;
export const SECTION_PLACE = { home: "plaza", about: "house", resume: "archive", projects: "city", experience: "tower", testimonials: "community", blog: "library", contact: "comms" };

/** @returns {null | {say: string, act: [string, any?]}} */
export function matchCommand(text, projects) {
  const q = text.toLowerCase().trim(); if (q.length > 90) return null;
  if (/\bmap\b|\bmapa\b/.test(q) && /\b(open|show|see|view|map|buksan)\b/.test(q)) return { say: "Here's the island map. Pick a place and I'll fly you there.", act: ["map"] };
  if (/\b(guided )?tour\b/.test(q)) return { say: "Starting the guided tour. Just scroll, I'll do the flying.", act: ["tour"] };
  if (/\bclassic\b/.test(q)) return { say: "Switching to the classic portfolio.", act: ["classic"] };
  if (/\bsettings?\b/.test(q)) return { say: "Opening settings.", act: ["settings"] };
  if (/\b(music|radio|lo-?fi|tugtog|kanta)\b/.test(q)) return { say: "Tuning the lo-fi radio from Boyet's house.", act: ["radio"] };
  if (/\b(make it|set|turn).*(night)\b|^night( time)?$/.test(q)) return { say: "Lights out. Watch the windows.", act: ["time", "night"] };
  if (/\b(make it|set|turn).*(day|morning)\b/.test(q)) return { say: "Good morning, island.", act: ["time", "morning"] };
  if (/\bsunset\b/.test(q)) return { say: "Best seat for it is the Communication Tower.", act: ["time", "sunset"] };
  if (GO.test(q)) {
    const p = projects.find((x) => q.includes(x.name.toLowerCase()) || (x.id.length > 2 && new RegExp(`\\b${x.id}\\b`).test(q))); if (p) return { say: `${p.name} is in Project City. Follow me!`, act: ["project", p.id] };
    for (const [re, id] of PLACES) if (re.test(q)) return { say: `On our way to the ${LOC[id].name}. ${LOC[id].blurb}`, act: ["place", id] };
  }
  return null;
}
export const placeName = (id) => LOCATIONS.find((l) => l.id === id)?.name || id;
