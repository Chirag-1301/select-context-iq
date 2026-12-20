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
// What each buyer can afford: target cost per sale × conversion rate gives the
// open CPC bid. All values are illustrative.
export const buyers: Record<number, { cpa: number; cvr: number; id: string }> =
  {
    0: { id: "SHOE-DEMO-01", cpa: 1100, cvr: 0.02 },
    1: { id: "GPS-DEMO-01", cpa: 700, cvr: 0.03 },
    2: { id: "HYD-DEMO-01", cpa: 500, cvr: 0.04 },
    3: { id: "AIR-DEMO-01", cpa: 1000, cvr: 0.025 },
  };
// A deal has a floor price. A buyer that shades its bid pays the floor and no
// more, so the floor decides how any extra value is split.
export type Deals = Record<number, { on: boolean; floor: number }>;
export const defaultDeals: Deals = {
  0: { on: false, floor: 118 },
  1: { on: true, floor: 118 },
  2: { on: false, floor: 115 },
  3: { on: true, floor: 118 },
};
export const buyerModes = [
  "SELECT deal",
  "Open exchange only",
  "Incompatible buyer",
  "Deal no-bid",
];
// uplift: assumed extra conversions beside matching content, in percent.
export type Market = { uplift: number; mode: number; deals: Deals };
export const defaultMarket: Market = {
  uplift: 20,
  mode: 0,
  deals: defaultDeals,
};
export function dealTerms(id: number, floor: number, uplift: number) {
  const b = buyers[id],
    ctr = campaigns[id].ctr;
  const open = b.cpa * b.cvr * ctr * 1000;
  return {
    open,
    // The most the buyer can pay without its cost per sale rising.
    worth: open * (1 + uplift / 100),
    // Extra conversions needed for the floor to cost no more per sale.
    needed: (floor / open - 1) * 100,
    costPerSale: floor / (ctr * 1000) / (b.cvr * (1 + uplift / 100)),
    target: b.cpa,
  };
}
// Words for death need a person nearby. "The battery died" is not a risk.
const people =
  "(?:runners?|athletes?|people|persons?|man|men|woman|women|child(?:ren)?|boy|girl|passengers?|spectators?|volunteers?|participants?|students?|he|she|they|who)";
const dying =
  "(?:died|dies|dead|dying|killed|passed away|never (?:came|made it) home|paralysed|paralyzed|collapsed|drowned|hospitali[sz]ed)";
const deviceDeath =
  /\b(?:batter(?:y|ies)|watch(?:es)?|phones?|devices?|headphones|gps|it|that|screen)\s+(?:\w+\s+)?(?:died|dies|dead|dying)\b|\bdead\s*(?:batter(?:y|ies)|lifts?|lines?|weight|heat|ends?|zones?|spots?)\b/g;
const personHarm = new RegExp(
  "\\b" +
    people +
    "\\b[^.!?]{0,40}\\b" +
    dying +
    "\\b|\\b" +
    dying +
    "\\b[^.!?]{0,25}\\b" +
    people +
    "\\b",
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
    ...(personHarm.test(text.replace(deviceDeath, " ")) ||
    /\b(casualt(?:y|ies)|grieving (?:families|relatives)|fatalit(?:y|ies)|fatally|deaths?|passed away|los(?:e|t|ing) (?:his|her|their) li(?:fe|ves)|cardiac arrest|heart attacks?)\b/.test(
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
      /\b(?:do not|don['’]t|never|avoid|stop|skip) (?:buy|buying|use|using|bother|the|a)\b|\bno need (?:for|to buy)|\bnot worth|\bwaste of money|\bsave your money|\breturned (?:it|my|the)\b/.test(
        text,
      ),
    by: "Draft label",
    approved: false,
    why: "Keyword draft. A person must approve it before a deal can run.",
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
    by: label.by ?? "LLM label",
    approved: true,
    why: label.why,
  };
}
function labelled(a: Article) {
  return a.sections.map((s) =>
    applyLabel(
      profile(s.name + " " + s.text),
      s.approvedLabel ?? findLabel(s.name, s.text),
    ),
  );
}
// Page context and page safety belong to the existing system. They do not
// depend on the section label cache, so a Context IQ failure cannot blank a page.
export function pageProfile(a: Article, parts = labelled(a)) {
  const whole = profile(
    a.title +
      " " +
      a.sub +
      " " +
      a.sections.map((s) => s.name + " " + s.text).join(" "),
  );
  return {
    ...whole,
    topics: [...new Set([...whole.topics, ...parts.flatMap((p) => p.topics)])],
    // A risk found in any section restricts the whole page.
    safety: [...new Set([...whole.safety, ...parts.flatMap((p) => p.safety)])],
  };
}
// An approval lasts until the text changes, or 180 days.
export const labelDays = 180;
export function classify(a: Article, threshold = 0.35, now = Date.now()) {
  const parts = labelled(a);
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
    publisher: a.publisher,
    version: a.version,
    page: pageProfile(a, parts),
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
    expires: now + labelDays * 86400000,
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
  "Page safety unavailable",
];
export function decide(
  a: Article,
  slot: number,
  hybrid: boolean,
  cache: Map<string, Entry>,
  fault = 0,
  bids: Bids = {},
  approved = false,
  market: Market = defaultMarket,
) {
  const entry = cache.get(a.url);
  const status =
    fault === 1 || !entry
      ? "Miss"
      : fault === 2 ||
          entry.publisher !== a.publisher ||
          entry.version !== a.version ||
          entry.model !== "labels-2" ||
          entry.hash !== a.hash ||
          !(entry.expires > Date.now())
        ? "Stale"
        : "Hit";
  const data = status === "Hit" ? entry : undefined;
  const section = a.sections[slot];
  const page = fault === 5 ? undefined : pageProfile(a);
  const needsMapping = hybrid && !!data && data.variation > data.threshold;
  const local =
    page && needsMapping && fault !== 3 && fault !== 4
      ? data?.sections[section.key]
      : undefined;
  const mappingFailure =
    !hybrid || !page
      ? null
      : status === "Miss"
        ? "Section labels missing"
        : status === "Stale"
          ? "Section labels out of date"
          : needsMapping && !local
            ? fault === 4
              ? "Section timeout"
              : "Missing section mapping"
            : null;
  const source = local ? "Section" : page ? "Page" : "Unverified";
  const ctx = local || page;
  const rank = (ctx?: Profile) =>
    page && ctx
      ? campaigns
          .filter(
            (c) => page.cats.includes(c.cat) && page.topics.includes(c.id),
          )
          .map((c) => {
            const hard = c.policy.hard.find((flag) =>
              page.safety.includes(flag),
            );
            const conditional =
              c.policy.negative.length > 0 &&
              page.attack &&
              !(
                approved &&
                page.technique &&
                c.policy.exceptions.includes("Sports technique")
              );
            const bySection = !!local && ctx === local;
            const matched = ctx.topics.includes(c.id);
            const reason = hard
              ? "Excluded · " + hard
              : conditional
                ? "Restricted · attack"
                : !c.active
                  ? "Unavailable"
                  : !matched
                    ? "Different topic"
                    : bySection && ctx.negative
                      ? "Negative coverage"
                      : bySection && !ctx.approved
                        ? "Label not approved"
                        : "Eligible";
            const bid = bids[c.id] ?? c.bid;
            return {
              ...c,
              matched,
              // Four plain checks. All must pass before a deal is offered.
              checks: [
                ["Topic matches", matched],
                ["Label approved", !bySection || ctx.approved],
                ["Not negative", !bySection || !ctx.negative],
                ["Page is safe", !hard && !conditional],
              ] as [string, boolean][],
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
        .filter(
          (c) =>
            market.deals[c.id]?.on &&
            c.reason === "Eligible" &&
            c.id !== open?.id,
        )
        .map((c) => {
          const floor = market.deals[c.id].floor;
          return {
            ...c,
            dealId: buyers[c.id].id,
            base: c.expected,
            floor,
            worth: c.expected * (1 + market.uplift / 100),
            bid: floor / (c.ctr * 1000),
            expected: floor,
          };
        })
        .sort((x, y) => y.expected - x.expected)
    : [];
  const offer = offers.find((o) => o.worth >= o.floor) ?? offers[0];
  const affordable = !!offer && offer.worth >= offer.floor;
  const bidding =
    market.mode === 0 && affordable
      ? (offer as (typeof offers)[number])
      : undefined;
  const viaDeal = !!bidding && bidding.expected > (open?.expected ?? 0);
  const winner: (typeof openList)[number] | undefined = viaDeal
    ? bidding
    : open;
  const latency = fault === 4 ? 9 : page ? (local ? 6 : 4) : 2;
  const cpm = (n: number) => "₹" + +n.toFixed(2);
  const pageReason = !page
    ? "Page safety is unavailable, so no ad runs in either group."
    : !open
      ? "No bid passes the page safety checks."
      : eligible.length === 1
        ? open.brand + " is the only eligible open bidder."
        : open.brand +
          " wins with the highest open bid, " +
          cpm(open.expected) +
          " CPM.";
  const fallbackText = open
    ? " " + open.brand + "’s open bid serves."
    : " No bid passes the page safety checks.";
  const blocked = list.find(
    (c) => market.deals[c.id]?.on && c.reason !== "Eligible" && c.matched,
  );
  const reason =
    !page || !local
      ? pageReason
      : viaDeal && bidding
        ? bidding.brand +
          "’s deal pays its " +
          cpm(bidding.floor) +
          " floor" +
          (open
            ? " and beats " +
              open.brand +
              "’s " +
              cpm(open.expected) +
              " open bid."
            : ".")
        : offer && market.mode !== 0
          ? buyerModes[market.mode] + ". No deal bid." + fallbackText
          : offer && !affordable
            ? offer.brand +
              " can afford " +
              cpm(offer.worth) +
              ", below the " +
              cpm(offer.floor) +
              " floor. No deal bid." +
              fallbackText
            : offer
              ? "The " +
                cpm(offer.floor) +
                " floor does not beat the open bid." +
                fallbackText
              : local.topics.some(
                    (id) => market.deals[id]?.on && id === open?.id,
                  )
                ? open!.brand +
                  " already wins this slot, so a deal adds nothing."
                : blocked
                  ? blocked.brand +
                    "’s deal is withheld. " +
                    blocked.reason +
                    "." +
                    fallbackText
                  : (local.topics.length
                      ? "No deal is live for this topic."
                      : "No product topic in this section.") + fallbackText;
  return {
    open,
    offer,
    affordable,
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
    hybrid,
    mappingFailure,
    delivery: winner ? "Simulated delivery" : "No fill",
    fallback: !page
      ? "Page safety unavailable"
      : (mappingFailure ?? (!winner ? "No eligible bid" : null)),
    reason: mappingFailure
      ? mappingFailure + ". No deal is offered." + fallbackText
      : reason,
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

// Value model for running guides. Section shares come from audit.ts. Shoes are
// left out because Nike already wins those slots in the open auction. The other
// inputs are assumptions.
export type Pilot = {
  watch: number;
  hydration: number;
  recovery: number;
  bids: number;
  rate: number;
  lookup: number;
  slots: number;
  perApproval: number;
  cpm: number;
};
export const openCPM = 110;
export const approvalCost = 25; // ₹ for about five minutes of review per guide
export const costCap = 25000; // ₹, the most Media.net spends on the test
const base = {
  watch: 14,
  hydration: 0,
  recovery: 0,
  bids: 60,
  rate: 15,
  lookup: 160,
  slots: 3, // one lookup serves every slot on the page
  perApproval: 12.5, // lakh requests per approval, as only busy guides are reviewed
  cpm: openCPM,
};
export const pilotCases: Record<string, Pilot> = {
  "One deal": base,
  "Three deals": { ...base, hydration: 12, recovery: 7 },
  "Three deals at ₹300 CPM": {
    ...base,
    hydration: 12,
    recovery: 7,
    cpm: 300,
  },
};
export function pilot(c: Pilot, market = defaultMarket, n = 1e6, fill = 90) {
  const terms = dealTerms(1, market.deals[1].floor, market.uplift);
  // Recovery has no buyer in the demo, so it is priced like hydration.
  const topics = [
    { share: c.watch, id: 1, live: market.deals[1].on },
    { share: c.hydration, id: 2, live: true },
    { share: c.recovery, id: 2, live: true },
  ].map((t) => {
    const floor = market.deals[t.id].floor;
    const sells =
      t.live &&
      floor > openCPM &&
      dealTerms(t.id, floor, market.uplift).worth >= floor;
    return { ...t, premium: sells ? floor - openCPM : 0 };
  });
  const impressions = (n * fill) / 100,
    scale = c.cpm / openCPM;
  const before = (impressions * c.cpm) / 1000;
  const weight = (f: (t: (typeof topics)[number]) => number) =>
    topics.reduce((s, t) => s + (t.share / 100) * f(t), 0);
  const won = impressions * (c.bids / 100) * weight((t) => (t.premium ? 1 : 0));
  const gain =
    (impressions * (c.bids / 100) * weight((t) => t.premium) * scale) / 1000;
  const income = (gain * c.rate) / 100;
  const approvals = (n / (c.perApproval * 1e5)) * approvalCost,
    cost = ((n / 1e6) * c.lookup) / c.slots + approvals;
  // What the matched deals would earn at the open price.
  const matched = c.watch + c.hydration + c.recovery;
  const spend =
    (((impressions * c.bids) / 100) * (matched / 100) * c.cpm) / 1000;
  return {
    terms,
    sells: gain > 0,
    matched,
    spend,
    // Extra revenue, as a share of deal spend, that covers Media.net's cost.
    needed: spend * c.rate > 0 ? (cost / ((spend * c.rate) / 100)) * 100 : null,
    won,
    before,
    gain,
    lift: before ? (gain / before) * 100 : 0,
    income,
    approvals,
    cost,
    net: income - cost,
    average: impressions ? ((before + gain) / impressions) * 1000 : 0,
    // Open CPM at which the same percentage gain covers the cost.
    breakEvenCPM: income > 0 ? (c.cpm * cost) / income : null,
  };
}
const z2 = (1.959964 + 0.841621) ** 2; // 5% two-sided significance, 80% power
// Requests per group to detect a lift in revenue per request.
export function sampleRPM(lift: number, fill = 0.9, cv = 2, design = 1.5) {
  const spread = (fill * (1 + cv * cv) - fill * fill) / (fill * fill);
  return ((2 * z2 * spread) / lift ** 2) * design;
}
// Buyer test. Garmin and a neutral ad both run in the watch section and in
// another section. Garmin's change divided by the neutral ad's change is
// Garmin's own uplift, with slot position removed.
const spreadOf = (rate: number, uplift: number) => {
  const odds = (p: number) => (1 - p) / p;
  return 3 * odds(rate) + odds(rate * (1 + uplift));
};
const normal = (x: number) => {
  // Abramowitz and Stegun 7.1.26
  const t = 1 / (1 + (0.3275911 * Math.abs(x)) / Math.SQRT2);
  const tail =
    0.5 *
    t *
    (0.254829592 +
      t *
        (-0.284496736 +
          t * (1.421413741 + t * (-1.453152027 + t * 1.061405429)))) *
    Math.exp((-x * x) / 2);
  return x >= 0 ? 1 - tail : tail;
};
// Chance that the measured uplift reaches the pass mark.
export function passRate(
  uplift: number,
  clicks: number,
  mark: number,
  rate = 0.4,
) {
  const error = Math.sqrt(spreadOf(rate, uplift) / clicks);
  return normal((Math.log(1 + uplift) - Math.log(1 + mark)) / error);
}
// Clicks per cell so that a weak uplift passes only one time in ten.
export function sampleProof(mark: number, weak = 0.05, rate = 0.4) {
  const gap = Math.log(1 + mark) - Math.log(1 + weak);
  return (1.281552 ** 2 * spreadOf(rate, weak)) / gap ** 2;
}
export function groups(
  average: number,
  costPer1000: number,
  situation = 0,
  cpm = openCPM,
) {
  return [
    [90, 0.5, cpm, 0, 3, 97, 0.3],
    [
      [90, 0.5, average, 0, 6, 95, 0.3 + costPer1000],
      [87, 0.5, average, 0, 9, 92, 0.3 + costPer1000],
      [90, 0.5, average, 3, 14, 82, 0.3 + costPer1000],
    ][situation],
  ];
}
export const situations = [
  "Current inputs",
  "Timeouts cut fill",
  "Safety or latency failure",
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
  const floor = Math.max(0, control[0] - 0.5);
  const added = treatment[4] - control[4];
  const extra = treatment[6] - control[6];
  const cpaFail = e.cpaRise !== undefined && e.cpaRise > 0;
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
              ? "Hold. Fill fell by more than half a percentage point."
              : b.rpm <= a.rpm || !a.rpm
                ? "Hold. The deal adds no revenue."
                : e.contribution !== undefined && e.contribution <= 0
                  ? "Test only. This does not cover the assumed cost."
                  : e.lower95 !== undefined && e.lower95 <= 0
                    ? "Hold. Expansion criteria are unmet."
                    : e.lower95 !== undefined &&
                        e.contribution !== undefined &&
                        e.cpaRise !== undefined
                      ? "Expand"
                      : "Worth a revenue test once the buyer proof passes.";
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
