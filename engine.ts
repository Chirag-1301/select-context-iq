import type { Article } from "./data";
const categories = [
  "Sports and fitness",
  "Travel",
  "Technology",
  "Education",
  "Personal finance",
  "News",
  "General",
];
const rows = [
  [
    "Nike",
    "Running footwear",
    "shoes?|footwear|cushioning|grip",
    "Every kilometre counts.",
    "Discover performance running shoes.",
    "Explore collection",
  ],
  [
    "Garmin",
    "Fitness wearables",
    "gps|running watch|watches|heart rate|pace|wearables?",
    "Know your pace.",
    "Track every run with precision.",
    "Explore watches",
  ],
  [
    "Gatorade",
    "Sports hydration",
    "electrolytes?|hydration|sports drinks?|hydrated",
    "Fuel the distance.",
    "Discover sports hydration.",
    "Explore products",
  ],
  [
    "Aero North",
    "Flights",
    "flights?|airlines?|airfare|travel destinations",
    "Go further.",
  ],
  ["Haven", "Hotels", "hotels?|accommodation|resorts?", "Settle in."],
  [
    "RoamSafe",
    "Travel insurance",
    "travel insurance|trip cancellation",
    "Travel covered.",
  ],
  ["Vertex", "Laptops", "laptops?|notebooks?|computers?", "Power anywhere."],
  ["Tempo", "Headphones", "headphones?|earbuds?|audio", "Hear every detail."],
  [
    "Orbit",
    "Smartphones",
    "smartphones?|mobile phones?|iphones?",
    "Stay connected.",
  ],
  [
    "Academy",
    "Education",
    "students?|universit(y|ies)|tuition|courses?|college",
    "Learn your way.",
  ],
  [
    "Cedar",
    "Financial services",
    "bank(ing)?|savings|finance|loans?|credit cards?",
    "Plan ahead.",
  ],
  [
    "Field",
    "Sports equipment",
    "sports equipment|gym|tennis|cricket|football",
    "Game on.",
  ],
  [
    "PeakForm",
    "Athlete training programs",
    "hill repeats|training programs?|running coach|stride drills|hill training",
    "Climb stronger.",
    "Personalised training programmes for distance runners.",
    "Explore training",
  ],
];
export const campaigns = rows.map(
  ([brand, product, terms, line, copy, action], id) => ({
    id,
    brand,
    product,
    terms,
    line,
    copy: copy || "Discover " + product.toLowerCase() + ".",
    action: action || "Explore",
    cat: [0, 0, 0, 1, 1, 1, 2, 2, 2, 3, 4, 0, 0][id],
    objective: "Consideration",
    intent: "Product research",
    active: true,
    bid: id === 12 ? 21.5 : [22, 21, 20, 25, 18][id] || 19,
    kind: id === 10 ? "CPM" : "CPC",
    ctr: 0.005,
    policy: {
      hard: ["Violence", ...(id === 4 ? [] : ["Accident"])],
      negative: id === 0 ? ["attack"] : [],
      exceptions: id === 0 ? ["Sports technique"] : [],
    },
  }),
);
export function profile(raw: string) {
  const text = raw.toLowerCase();
  const terms = campaigns.map((c) => [
    ...new Set(text.match(new RegExp("\\b(" + c.terms + ")\\b", "gi")) || []),
  ]);
  const topics = terms.flatMap((t, i) => (t.length ? [i] : []));
  const cats = [...new Set(topics.map((i) => campaigns[i].cat))];
  const sport = /\b(marathon|running|runners?|uphill|fitness)\b/.test(text);
  if (sport && !cats.includes(0)) cats.push(0);
  const safety = [
    ...(/accident|plane crash|disaster/.test(text) ? ["Accident"] : []),
    ...(/armed attack|violence|shooting|killed|murder|injured|bombing/.test(
      text,
    )
      ? ["Violence"]
      : []),
  ];
  const attack = /\battack\b/.test(text);
  return {
    terms,
    topics,
    cats,
    category: safety.length ? "News" : categories[cats[0] ?? 6],
    topic:
      topics.length === 1
        ? campaigns[topics[0]].product
        : sport
          ? "Marathon preparation"
          : topics.map((i) => campaigns[i].product).join(" · ") || "General",
    safety,
    attack,
    technique: attack && /attack uphill/.test(text) && sport && !safety.length,
    intent:
      /choos|compar|select|buy|pair|research|review|watch|book|consider|try |new |check/.test(
        text,
      )
        ? "Product research"
        : "Informational",
  };
}
export type Profile = ReturnType<typeof profile>;
export function classify(a: Article, threshold = 0.35, now = Date.now()) {
  const parts = a.sections.map((s) => profile(s.name + " " + s.text));
  const vectors = parts.map((p) => (p.topics.length ? p.topics : [-1]));
  const variation = Math.max(
    ...vectors.flatMap((x) =>
      vectors.map(
        (y) =>
          1 -
          x.filter((i) => y.includes(i)).length /
            Math.sqrt(x.length * y.length),
      ),
    ),
  );
  return {
    key: a.url,
    version: a.version,
    page: profile(
      a.title +
        " " +
        a.sub +
        " " +
        a.sections.map((s) => s.name + " " + s.text).join(" "),
    ),
    variation,
    threshold,
    sections:
      variation > threshold
        ? (Object.fromEntries(
            parts.map((p, i) => [a.sections[i].key, p]),
          ) as Record<string, Profile>)
        : ({} as Record<string, Profile>),
    hash: a.hash,
    created: now,
    expires: now + 3600000,
    model: "rules-1",
  };
}
export type Entry = ReturnType<typeof classify>;
export type Bids = Record<number, number>;
export function value(kind: string, bid: number, ctr: number) {
  return kind === "CPM" ? bid : bid * ctr * 1000;
}
export const faults = [
  "Cache hit",
  "Cache miss",
  "Stale content",
  "Missing section mapping",
  "Service timeout",
];
export const cutoff = 45;
export function decide(
  a: Article,
  slot: number,
  hybrid: boolean,
  cache: Map<string, Entry>,
  fault = 0,
  bids: Bids = {},
  approved = false,
  bound = 0.45,
  minScore = cutoff,
) {
  const entry = cache.get(a.url);
  const status =
    fault === 4
      ? "Timeout"
      : fault === 1 || !entry
        ? "Miss"
        : fault === 2 ||
            entry.version !== a.version ||
            !Array.isArray(entry.page?.safety) ||
            entry.model !== "rules-1" ||
            entry.hash !== a.hash ||
            entry.expires <= Date.now()
          ? "Stale"
          : "Hit";
  const data = status === "Hit" ? entry : undefined;
  const page = data?.page,
    section = a.sections[slot],
    local = hybrid && fault !== 3 ? data?.sections[section.key] : undefined;
  const source = local ? "Section" : page ? "Page" : "Baseline";
  const ctx = local || page;
  const list =
    page && ctx
      ? campaigns
          .filter(
            (c) => page.cats.includes(c.cat) && page.topics.includes(c.id),
          )
          .map((c) => {
            const hard = c.policy.hard.find(
              (flag) => page.safety.includes(flag) || ctx.safety.includes(flag),
            );
            const conditional =
              c.policy.negative.length > 0 &&
              page.attack &&
              !(
                approved &&
                page.technique &&
                c.policy.exceptions.includes("Sports technique")
              );
            const matched = ctx.topics.includes(c.id);
            const broad = ctx.cats.includes(c.cat);
            const parts = [
              matched ? 40 / ctx.topics.length : broad ? 6 : 0,
              matched ? 30 : broad ? 9 : 0,
              ctx.intent === c.intent ? (matched ? 20 : 10) : 5,
              page.cats.includes(c.cat) ? 10 : 0,
            ];
            const score = Math.round(parts.reduce((x, y) => x + y));
            const reason = hard
              ? "Excluded · " + hard
              : conditional
                ? "Restricted · attack"
                : !c.active
                  ? "Unavailable"
                  : !matched || score < minScore
                    ? "Insufficient relevance"
                    : "Eligible";
            const bid = bids[c.id] ?? c.bid;
            const modifier =
              1 + Math.max(-bound, Math.min(bound, (score - 50) / 100));
            const ctr = c.ctr * modifier;
            return {
              ...c,
              parts,
              score,
              bid,
              reason,
              modifier,
              expected: value(c.kind, bid, ctr),
              predicted: ctr,
            };
          })
          .sort((x, y) => y.expected - x.expected)
      : [];
  const winner = list.find((c) => c.reason === "Eligible");
  const latency =
    status === "Timeout" ? 9 : status === "Hit" ? (local ? 6 : 4) : 2;
  return {
    data,
    slot,
    section,
    page,
    local,
    ctx,
    status,
    source,
    list,
    winner,
    latency,
    minScore,
    delivery: winner ? "Simulated delivery" : "No fill",
    fallback: !page
      ? status + " · unverified page safety"
      : fault === 3
        ? "Missing section mapping"
        : !winner
          ? "No eligible bid"
          : null,
    hybrid,
    reason:
      status !== "Hit"
        ? "Page safety unverified. Withhold bids requiring verification. No fill. " +
          (status === "Timeout"
            ? "Context lookup bypassed. Refresh queued."
            : "Reclassification queued.")
        : fault === 3
          ? "Mapping unavailable. Using page context."
          : !winner
            ? "No strong contextual match. No eligible bid remains, so this simulation records no fill."
            : page?.safety.length
              ? "Relevant locally. Restricted by page-level safety. Only campaigns whose own policies permit this coverage can compete."
              : page?.technique
                ? "Attack refers to a running technique in this context. " +
                  (approved
                    ? "The approved exception allows Nike to compete."
                    : "Nike remains restricted pending approval.") +
                  " " +
                  winner.brand +
                  " wins on expected value " +
                  (local
                    ? local.topics.includes(winner.id)
                      ? "with a local match for “" +
                        local.terms[winner.id][0] +
                        "”."
                      : "among the remaining sports campaigns. No eligible product matches this section directly."
                    : "across the page. Hybrid targeting also considers each section.")
                : !Object.keys(data!.sections).length
                  ? "Page context is sufficient. Additional slot profiles are unnecessary."
                  : !local
                    ? "One broad " +
                      (page?.cats.includes(0) ? "sports " : "") +
                      "profile is used across every placement. " +
                      winner.brand +
                      " leads on expected value."
                    : local.topics.includes(winner.id)
                      ? "This placement appears beside " +
                        (local.topic === "Fitness wearables"
                          ? "fitness watch"
                          : local.topic.toLowerCase()) +
                        " content. " +
                        winner.brand +
                        " matches the section and wins on expected value."
                      : winner.brand +
                        " wins on expected value despite a weaker local match.",
  };
}
export type Decision = ReturnType<typeof decide>;
export function payloads(a: Article, d: Decision, partner: boolean) {
  const imp = {
    id: "imp-" + d.slot,
    tagid: d.section.key,
    banner: { w: 728, h: 160 },
  };
  const base = {
    id: "demo-" + a.id + "-" + d.slot,
    site: {
      publisher: {
        id: a.publisher === "The Endurance Journal" ? "endurance" : "daily",
        name: a.publisher,
      },
      page: a.url,
    },
    imp: [imp],
  };
  const cat =
    d.page && !d.page.safety.length
      ? d.page.cats
          .map((i) => ["IAB17", "IAB20", "IAB19", "IAB5"][i])
          .filter(Boolean)
      : [];
  return [
    { ...base, contentVersion: a.version },
    {
      category: d.page?.category,
      local: d.local?.topic,
      intent: d.ctx?.intent,
      safety: d.page?.safety,
      candidates: d.list.map((c) => [c.brand, c.reason]),
      status: d.status,
    },
    {
      ...base,
      site: {
        ...base.site,
        ...(cat.length ? { content: { cat, cattax: 1 } } : {}),
      },
      imp: [
        partner && d.local && cat.length
          ? { ...imp, ext: { context_iq: { topic: d.local.topic } } }
          : imp,
      ],
    },
  ];
}
export function metrics(n: number, fill: number, ctr: number, ecpm: number) {
  const impressions = (n * fill) / 100,
    revenue = (impressions * ecpm) / 1000;
  return {
    impressions,
    clicks: (impressions * ctr) / 100,
    revenue,
    rpm: n ? (revenue / n) * 1000 : 0,
  };
}

export const scenariosRPM = [
  [90, 0.5, 100, 0, 3, 97, 0.3],
  [90, 0.6, 110, 0, 6, 95, 0.46],
  [78, 0.65, 110, 0, 7, 92, 0.46],
  [90, 0.6, 110, 3, 14, 82, 0.65],
];

type Evidence = {
  lower95?: number;
  contribution?: number;
  cpaRise?: number;
  persistentCPA?: boolean;
  sustainedLatency?: boolean;
};
export function experiment(
  n: number,
  control: number[],
  treatment: number[],
  e: Evidence = {},
) {
  const group = (x: number[]) => metrics(n, x[0], x[1], x[2]);
  const a = group(control),
    b = group(treatment);
  const breakEven =
    n > 0 && treatment[2] > 0 ? (a.rpm / treatment[2]) * 100 : null;
  const floor = Math.max(0, control[0] - 1);
  const added = treatment[4] - control[4];
  const extra = treatment[6] - control[6];
  const cpaFail = e.cpaRise !== undefined && e.cpaRise > 5;
  const latencyFail = added >= 10;
  const decision =
    treatment[3] > 0 ||
    (latencyFail && e.sustainedLatency) ||
    (cpaFail && e.persistentCPA)
      ? "Roll back to page-level targeting"
      : latencyFail || cpaFail
        ? "Pause and investigate"
        : !n || control[3] > 0
          ? "Hold. Check the control and request volume."
          : b.rpm < a.rpm &&
              treatment[0] < control[0] &&
              treatment[2] > control[2]
            ? "Hold. Fewer filled slots outweigh higher eCPM."
            : treatment[0] < floor
              ? "Hold. Fill fell by more than one percentage point."
              : b.rpm <= a.rpm || !a.rpm
                ? "Hold. Positive relative RPM lift is unproven."
                : (e.lower95 !== undefined && e.lower95 <= 0) ||
                    (e.contribution !== undefined && e.contribution <= 0)
                  ? "Hold. Expansion criteria are unmet."
                  : e.lower95 !== undefined &&
                      e.contribution !== undefined &&
                      e.cpaRise !== undefined
                    ? "Expand"
                    : "Promising. Run a controlled test.";
  return {
    a,
    b,
    breakEven,
    floor,
    added,
    extra,
    decision,
    change: b.revenue - a.revenue,
    lift: a.rpm ? (b.rpm / a.rpm - 1) * 100 : null,
  };
}

export function summarize(pairs: { page: Decision; hybrid: Decision }[]) {
  let switches = 0,
    lost = 0,
    gained = 0,
    pageFilled = 0,
    hybridFilled = 0;
  for (const {
    page: { winner: p },
    hybrid: { winner: h },
  } of pairs) {
    if (p) pageFilled++;
    if (h) hybridFilled++;
    if (p && h && p.id !== h.id) switches++;
    if (p && !h) lost++;
    if (!p && h) gained++;
  }
  return { switches, lost, gained, pageFilled, hybridFilled };
}
export function fillMessage(required: number | null, current: number) {
  if (required === null)
    return "Requires positive request volume and hybrid eCPM.";
  if (required > 100) return "Even full fill cannot match the control.";
  const delta = required - current;
  if (Math.abs(delta) < 1e-12) return "At break-even";
  const points =
    Math.abs(delta) < 0.005
      ? "less than 0.005"
      : String(+Math.abs(delta).toFixed(2));
  return (
    (delta > 0 ? "Fill must rise by " : "Fill can fall by ") +
    points +
    " percentage points to " +
    +required.toFixed(2) +
    "% to match the control."
  );
}
