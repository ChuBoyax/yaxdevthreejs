/* PortfolioData — the classic page's HTML is the single source of truth.
   Both experiences, the résumé PDF and Yax AI all read the same markup, so an
   edit in index.html shows up everywhere. Nothing here is hard-coded content. */
const txt = (el) => (el ? el.textContent.replace(/\s+/g, " ").trim() : "");
const all = (sel, root = document) => [...root.querySelectorAll(sel)];
const one = (sel, root = document) => root.querySelector(sel);

function readSkills() {
  const cats = all(".resume__skills li").map((li) => ({
    name: txt(one(".resume__skill-cat", li)),
    items: txt(one(".resume__skill-val", li)).split(/,\s*/),
  }));
  const seen = new Set(), out = [];
  for (const el of all(".marquee__item")) {
    const name = el.dataset.name;
    if (!name || seen.has(name)) continue;
    seen.add(name);
    out.push({
      name,
      logo: one("img", el)?.getAttribute("src"),
      category: cats.find((c) => c.items.some((i) => i.toLowerCase() === name.toLowerCase()))?.name || "",
    });
  }
  return { list: out, categories: cats };
}

function readProjects() {
  const notes = Object.fromEntries(all(".resume__plist li[data-project]").map((li) => [li.dataset.project, {
    fullName: txt(one(".resume__pname", li)).replace(/\s*\(/, " ("),
    description: txt(one(".resume__pdesc", li)).replace("& and", "and"),
  }]));
  return all(".proj-card").map((card, i) => {
    const metas = all(".proj-card__meta span", card).map(txt);
    const id = card.dataset.id || `project-${i}`;
    return {
      id, name: txt(one("h3", card)), category: metas[0] || "", year: metas[1] || "",
      url: card.getAttribute("href"), image: one("img", card)?.getAttribute("src"),
      award: txt(one(".proj-card__award", card)),
      stack: (card.dataset.stack || "").split(",").map((s) => s.trim()).filter(Boolean),
      updated: card.dataset.updated || "",
      fullName: notes[id]?.fullName || "", description: notes[id]?.description || "",
    };
  });
}

function resumeSection(label) {
  const sec = all(".resume__section").find((s) => txt(one(".resume__label", s)).toLowerCase() === label);
  return sec ? all(".resume__entry", sec).map((en) => ({
    title: txt(one(".resume__entry-title", en)), date: txt(one(".resume__entry-date", en)),
    sub: txt(one(".resume__entry-sub", en)), bullets: all(".resume__bullets li", en).map(txt),
  })) : [];
}

const readPosts = () => all(".blog__link[data-post]").map((b) => ({
  id: b.dataset.post, title: txt(one(".blog__title", b)), excerpt: txt(one(".blog__excerpt", b)),
  category: txt(one(".blog__cat", b)), date: txt(one(".blog__date", b)), read: txt(one(".blog__read", b)),
  image: one("img", b)?.getAttribute("src"),
}));

export function readPortfolio() {
  const contacts = all(".resume__contact li").map(txt);
  const socials = Object.fromEntries(all(".contact__socials a").map((a) => [txt(a).toLowerCase(), a.href]));
  const cols = Object.fromEntries(all(".studio__cols > div").map((d) => [txt(one("h4", d)).toLowerCase(), all("li", d).map(txt)]));
  const skills = readSkills(), projects = readProjects(), posts = readPosts();
  const experience = resumeSection("experience"), education = resumeSection("education");
  const data = {
    name: txt(one(".resume__name")), role: txt(one(".resume__role")), badge: txt(one(".resume__badge")),
    intro: txt(one(".hero__meta p")), lead: txt(one(".studio__lead")), summary: txt(one(".resume__text")),
    email: txt(one(".contact__mail")), mailto: one(".contact__mail")?.href, location: contacts[1] || "", site: contacts[2] || "",
    github: socials.github, linkedin: socials.linkedin,
    focus: cols.focus || [], currently: cols.currently || [],
    skills: skills.list, skillCategories: skills.categories,
    projects, experience, education, posts,
    achievements: projects.filter((p) => p.award).map((p) => ({ title: p.award, project: p })),
    blogTagline: txt(one(".blog__tag")),
  };
  /** where does the portfolio itself mention this technology? */
  data.evidence = (tech) => {
    const re = new RegExp(`(^|[^a-z])${tech.replace(/[.+]/g, "\\$&")}([^a-z]|$)`, "i");
    return {
      work: experience.flatMap((e) => e.bullets.filter((b) => re.test(b)).map((b) => ({ at: e.sub.split("·")[0].trim(), text: b }))),
      projects: projects.filter((p) => p.stack.some((s) => s.toLowerCase() === tech.toLowerCase())),
      posts: posts.filter((p) => re.test(p.title) || re.test(document.getElementById(p.id)?.content.textContent || "")),
    };
  };
  /** approved testimonials currently on the page (main.js marks the grid once the API answered) */
  data.testimonials = () => {
    const grid = document.getElementById("tmGrid");
    if (!grid || grid.dataset.live !== "1") return null;
    return all(".tm__card", grid).map((c) => ({
      name: txt(one(".tm__name", c)), role: txt(one(".tm__role", c)), message: txt(one("blockquote", c)),
      rating: (one(".tm__stars", c)?.textContent.match(/★/g) || []).length,
    }));
  };
  return data;
}
