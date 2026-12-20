import type { Article } from "./data";
import { findLabel, type Label } from "./labels";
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
    "gps|running watch|watches|smartwatch(?:es)?|fitness trackers?|wrist (?:device|sensor|tracker)|satellite tracking|heart rate|pace|wearables?",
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
      hard: [
        "Severe coverage",
        "Violence",
        "Accident",
        ...(id === 3 ? ["Flight disruption"] : []),
      ],
      negative: id === 0 ? ["attack"] : [],
      exceptions: id === 0 ? ["Sports technique"] : [],
    },
  }),
);
// Curated deals, keyed by campaign. The conversion inputs reproduce each open
// CPC bid: target CPA × conversion rate. All values are illustrative.
export const deals: Record<number, { id: string; cpa: number; cvr: number }> = {
  1: { id: "GPS-DEMO-01", cpa: 700, cvr: 0.03 },
  2: { id: "HYD-DEMO-01", cpa: 500, cvr: 0.04 },
  3: { id: "AIR-DEMO-01", cpa: 1000, cvr: 0.025 },
};
export const buyerModes = [
  "SELECT deal",
  "Open exchange only",
  "Incompatible buyer",
  "Deal no-bid",
];
// uplift: assumed extra conversions beside matching content, in percent.
export type Market = { uplift: number; mode: number };
export const defaultMarket: Market = { uplift: 20, mode: 0 };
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
    ...(/\b(casualt(?:y|ies)|grieving (?:families|relatives)|fatal(?:ity|ities|ly)?|deaths?|dead|died|dies|los(?:e|t|ing) (?:his|her|their) li(?:fe|ves)|traged(?:y|ies)|tragic|cardiac arrest|runners? collapsed)\b/.test(
      text,
    )
      ? ["Severe coverage"]
      : []),
    ...(/\b(flights?|airlines?)\b/.test(text) &&
    /flights? (?:cancel(?:led|ed|lations?)|disruptions?)|cancel(?:led|ed) flights?|flights? (?:was|were|is|are) cancel(?:led|ed)|airline disruptions?/.test(
      text,
    )
      ? ["Flight disruption"]
      : []),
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
    category: safety.some((x) => x !== "Flight disruption")
      ? "News"
      : categories[cats[0] ?? 6],
    topic:
      topics.length === 1
        ? campaigns[topics[0]].product
        : sport
          ? "Marathon preparation"
          : topics.map((i) => campaigns[i].product).join(" · ") || "General",
    safety,
    attack,
    negative:
      /\b(?:do not|don['’]t|never|avoid|stop) (?:buy|buying|use|using|wear|wearing|bother)|\bno need (?:for|to buy)|\bnot worth|\bwaste of money/.test(
        text,
      ),
    by: "Rules",
    why: "Matched on keywords.",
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
function applyLabel(p: Profile, label?: Label): Profile {
  if (!label) return p;
  const c = label.product === null ? undefined : campaigns[label.product];
  return {
    ...p,
    topics: c ? [c.id] : [],
    cats: c ? [...new Set([c.cat, ...p.cats])] : p.cats,
    topic: c ? c.product : "No product topic",
    safety: [...new Set([...p.safety, ...(label.safety ?? [])])],
    negative: p.negative || !!label.negative,
    intent: label.intent,
    by: "LLM label",
    why: label.why,
  };
}
export function classify(a: Article, threshold = 0.35, now = Date.now()) {
  const parts = a.sections.map((s) =>
    applyLabel(profile(s.name + " " + s.text), findLabel(s.name, s.text)),
  );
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
  const whole = profile(
    a.title +
      " " +
      a.sub +
      " " +
      a.sections.map((s) => s.name + " " + s.text).join(" "),
  );
  return {
    key: a.url,
    publisher: a.publisher,
    version: a.version,
    // A risk found in any section restricts the whole page.
    page: {
      ...whole,
      topics: [
        ...new Set([...whole.topics, ...parts.flatMap((p) => p.topics)]),
      ],
      safety: [
        ...new Set([...whole.safety, ...parts.flatMap((p) => p.safety)]),
      ],
    },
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
    model: "labels-2",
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
  "Section timeout",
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
  minScore = cutoff,
  market: Market = defaultMarket,
) {
  const entry = cache.get(a.url);
  const status =
    fault === 1 || !entry
      ? "Miss"
      : fault === 2 ||
          entry.publisher !== a.publisher ||
          entry.key !== a.url ||
          entry.version !== a.version ||
          !Array.isArray(entry.page?.safety) ||
          entry.model !== "labels-2" ||
          entry.hash !== a.hash ||
          !(entry.expires > Date.now())
        ? "Stale"
        : "Hit";
  const data = status === "Hit" ? entry : undefined;
  const page = data?.page,
    section = a.sections[slot];
  const needsMapping = hybrid && !!data && data.variation > data.threshold;
  const local =
    needsMapping && fault !== 3 && fault !== 4
      ? data?.sections[section.key]
      : undefined;
  const mappingFailure =
    needsMapping && !local
      ? fault === 4
        ? "Section timeout"
        : "Missing section mapping"
      : null;
  const source = local ? "Section" : page ? "Page" : "Baseline";
  const ctx = local || page;
  const rank = (ctx?: Profile) =>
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
                  : local && ctx === local && matched && ctx.negative
                    ? "Negative coverage"
                    : !matched
                      ? "Missing product match" +
                        (score < minScore ? " · below " + minScore : "")
                      : score < minScore
                        ? "Below minimum score of " + minScore
                        : "Eligible";
            const bid = bids[c.id] ?? c.bid;
            return {
              ...c,
              parts,
              score,
              bid,
              reason,
              expected: value(c.kind, bid, c.ctr),
            };
          })
          .sort((x, y) => y.expected - x.expected)
      : [];
  // Page-level demand always competes. A section match can only add a deal.
  const openList = rank(page);
  const eligible = openList.filter((c) => c.reason === "Eligible");
  const open = eligible[0] as (typeof openList)[number] | undefined;
  const list = local ? rank(local) : openList;
  const offers = local
    ? list
        .filter((c) => deals[c.id] && c.reason === "Eligible")
        .map((c) => {
          const bid = c.bid * (1 + market.uplift / 100);
          return {
            ...c,
            dealId: deals[c.id].id,
            base: c.expected,
            bid,
            expected: value(c.kind, bid, c.ctr),
          };
        })
        .sort((x, y) => y.expected - x.expected)
    : [];
  const offer = offers[0] as (typeof offers)[number] | undefined;
  const bidding = market.mode === 0 ? offer : undefined;
  const viaDeal = !!bidding && bidding.expected > (open?.expected ?? 0);
  const winner: (typeof openList)[number] | undefined = viaDeal
    ? bidding
    : open;
  const latency =
    mappingFailure === "Section timeout" ? 9 : page ? (local ? 6 : 4) : 2;
  const cpm = (n: number) => "₹" + +n.toFixed(2);
  const pageReason = !page
    ? "Page safety unverified. Withhold bids requiring verification. Refresh queued."
    : !open
      ? "No eligible bid after page safety and product checks."
      : eligible.length === 1
        ? open.brand + " is the only eligible open bidder."
        : open.brand +
          " wins the page-level auction with the highest open bid, " +
          cpm(open.expected) +
          " CPM.";
  const fallbackText = open
    ? " " + open.brand + "’s open bid still serves."
    : " No bid passes the page safety and product checks.";
  const blocked = list.find(
    (c) => deals[c.id] && c.reason !== "Eligible" && ctx?.topics.includes(c.id),
  );
  const reason =
    !page || !local
      ? pageReason
      : viaDeal && bidding
        ? bidding.brand +
          "’s deal bids " +
          cpm(bidding.expected) +
          (open
            ? " and beats " +
              open.brand +
              "’s " +
              cpm(open.expected) +
              " open bid."
            : ".")
        : bidding
          ? bidding.brand +
            "’s deal bids " +
            cpm(bidding.expected) +
            ", which does not beat the open bid." +
            fallbackText
          : offer
            ? buyerModes[market.mode] + ". No deal bid." + fallbackText
            : blocked
              ? blocked.brand +
                "’s deal is withheld. " +
                blocked.reason +
                "." +
                fallbackText
              : (local.topics.length
                  ? "No deal is configured for this topic."
                  : "No product match in this section.") + fallbackText;
  return {
    open,
    offer,
    viaDeal,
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
    hybrid,
    mappingFailure,
    delivery: winner ? "Simulated delivery" : "No fill",
    fallback: !page
      ? status + " · unverified page safety"
      : (mappingFailure ?? (!winner ? "No eligible bid" : null)),
    reason:
      (mappingFailure
        ? mappingFailure + ". Page-level demand continues. Refresh queued. "
        : "") + reason,
  };
}
export type Decision = ReturnType<typeof decide>;
export function payloads(a: Article, d: Decision, partner: boolean) {
  const imp = {
    id: "imp-" + d.slot,
    tagid: d.section.key,
    banner: { w: 728, h: 90 },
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

// Pilot model for one deal on running guides. Every input is an assumption
// except the matched share, which follows the guide audit in audit.ts.
export type Pilot = {
  matched: number;
  bids: number;
  uplift: number;
  rate: number;
};
export const pilotCases: Record<string, Pilot> = {
  Low: { matched: 4, bids: 30, uplift: 10, rate: 15 },
  Base: { matched: 15, bids: 60, uplift: 20, rate: 15 },
  High: { matched: 25, bids: 80, uplift: 30, rate: 15 },
};
const openCPM = 110,
  garminCPM = 105;
export const extraCost = 0.16;
export function pilot(c: Pilot, n = 1e6, fill = 90) {
  const deal = garminCPM * (1 + c.uplift / 100);
  const premium = Math.max(0, deal - openCPM);
  const impressions = (n * fill) / 100;
  const won = premium ? (((impressions * c.matched) / 100) * c.bids) / 100 : 0;
  const before = (impressions * openCPM) / 1000,
    gain = (won * premium) / 1000,
    income = (gain * c.rate) / 100,
    cost = (n * extraCost) / 1000;
  const perShare = (impressions * c.bids * premium * c.rate) / 1e7;
  return {
    deal,
    premium,
    won,
    before,
    gain,
    lift: before ? (gain / before) * 100 : 0,
    income,
    cost,
    net: income - cost,
    average: impressions ? ((before + gain) / impressions) * 1000 : 0,
    // Share of slots a deal must match before Media.net covers its costs.
    breakEvenMatched: perShare > 0 ? (cost / perShare) * 100 : null,
  };
}
// Uplift at which a deal equals the open bid.
export const breakEvenUplift = (open: number, base: number) =>
  base > 0 ? (open / base - 1) * 100 : null;
const z2 = (1.959964 + 0.841621) ** 2; // 5% two-sided significance, 80% power
export function sampleRPM(lift: number, fill = 0.9, cv = 2, design = 1.5) {
  const spread = (fill * (1 + cv * cv) - fill * fill) / (fill * fill);
  return ((2 * z2 * spread) / lift ** 2) * design;
}
export function sampleRate(from: number, to: number) {
  return (z2 * (from * (1 - from) + to * (1 - to))) / (to - from) ** 2;
}
const base = pilot(pilotCases.Base).average;
export const scenariosRPM = [
  [90, 0.5, openCPM, 0, 3, 97, 0.3],
  [90, 0.5, base, 0, 6, 95, 0.46],
  [90, 0.5, openCPM, 0, 6, 95, 0.46],
  [87, 0.5, base, 0, 9, 92, 0.46],
  [90, 0.5, base, 3, 14, 82, 0.65],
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

export function delta(from: number, to: number) {
  return from > 0 ? (to / from - 1) * 100 : null;
}
export function percent(change: number | null) {
  return change === null
    ? "Change unavailable"
    : (change < 0 ? "−" : change > 0 ? "+" : "") +
        (change === 0 ? "0" : Math.abs(change).toFixed(2)) +
        "%";
}
export function economics(pairs: { page: Decision; hybrid: Decision }[]) {
  const average = (arm: "page" | "hybrid") =>
    pairs.reduce((s, p) => s + (p[arm].winner?.expected ?? 0), 0) /
    pairs.length;
  const from = average("page"),
    to = average("hybrid");
  const both =
    pairs.length > 0 && pairs.every((p) => p.page.winner && p.hybrid.winner);
  const switches = summarize(pairs).switches;
  const price = (n: number) => "₹" + +n.toFixed(2);
  const subject =
    switches === 0
      ? "No placement changes. "
      : switches === 2
        ? "Two placements change. "
        : switches === 1
          ? "One placement changes. "
          : switches + " placements change. ";
  const movement =
    from === to
      ? "stays at " + price(from)
      : (from > to ? "falls" : "rises") +
        " from " +
        price(from) +
        " to " +
        price(to);
  const headline = both
    ? subject + "Average" + " expected CPM " + movement + "."
    : "Average unavailable while placements are unfilled.";
  return {
    from: both ? from : null,
    to: both ? to : null,
    change: both ? delta(from, to) : null,
    headline,
  };
}
export function stressFill(
  control: number[],
  treatment: number[],
  missFill: number,
) {
  const hit = control[5] / 100,
    next = treatment[5] / 100;
  const conditional = (control[0] - (1 - hit) * missFill) / hit;
  return hit > 0 && conditional >= 0 && conditional <= 100
    ? next * conditional + (1 - next) * missFill
    : null;
}
export function deliveryNote(
  n: number,
  control: number[],
  treatment: number[],
) {
  const { a, b, floor, lift, decision } = experiment(n, control, treatment);
  if (
    !n ||
    treatment[0] >= floor ||
    !decision.startsWith("Hold") ||
    lift === null
  )
    return "";
  const count = (v: number) =>
    v.toLocaleString("en-IN", { maximumFractionDigits: 2 });
  return (
    "RPM " +
    percent(lift) +
    ". Hold expansion. At " +
    (n >= 100000 ? count(n / 100000) + " lakh" : count(n)) +
    " requests, " +
    count(a.impressions - b.impressions) +
    " fewer paid impressions exceed the proposed " +
    count((n * (control[0] - floor)) / 100) +
    " limit. Check which publishers lost fill."
  );
}
