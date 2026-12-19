import { useState, useEffect } from "react";
import {
  BarChart,
  Bar,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ArrowRight, Play } from "lucide-react";
import { Hero } from "./App";
import { Auction, Cache, Fold, Hint, Picker, Request, Tabs } from "./controls";
import { set, useDecision, simulate } from "./store";
import { Bids, metrics } from "../engine";
const pipeline = [
  [
    "Publisher webpage",
    "Read the public article and its version.",
    "Separate editorial material from ads.",
  ],
  [
    "URL discovery",
    "Normalise the canonical URL and remove tracking parameters.",
    "Avoid duplicate profiles.",
  ],
  [
    "Content extraction",
    "Extract headline and body, excluding navigation.",
    "Reduce noisy terms.",
  ],
  [
    "Section identification",
    "Bind each placement to a stable editorial key.",
    "Keep mappings stable across layout changes.",
  ],
  [
    "Semantic classification",
    "Match topic phrases and compare section vectors.",
    "Save extra signals only for distinct contexts.",
  ],
  [
    "Brand safety",
    "Check sensitive terms across the full article.",
    "Retain global restrictions beside commercial sections.",
  ],
  [
    "Hybrid cache",
    "Write fingerprinted profiles with a one-hour expiry.",
    "Keep classification off the request path.",
  ],
];
const serving = [
  [
    "Ad request",
    "Resolve publisher, page and impression.",
    "Identify the placement without user data.",
  ],
  [
    "Cache lookup",
    "Validate fingerprint, model and freshness.",
    "Avoid stale profiles.",
  ],
  [
    "Retrieve context",
    "Join mapped signals when hybrid mode is active.",
    "Use a broad fallback if mapping fails.",
  ],
  [
    "Check eligibility",
    "Apply advertiser exclusions before bidding.",
    "A high bid cannot override safety.",
  ],
  [
    "Rank campaigns",
    "Score product, topic, intent and page relevance.",
    "Recommend eligible campaigns.",
  ],
  [
    "Existing auction",
    "Compare expected CPM after eligibility.",
    "The ad server owns pacing, price and frequency limits.",
  ],
  [
    "Delivery",
    "Serve the selected creative.",
    "Preserve the publisher’s existing delivery path.",
  ],
];
export function Flow() {
  const { a, slot, d, tab, hybrid, bids, fault } = useDecision();
  const [step, S] = useState(0),
    [run, R] = useState(false),
    [draft, D] = useState<Bids>(bids);
  const miss = d.status !== "Hit",
    path = tab
      ? serving.map((s, i) =>
          miss && i >= 2 && i <= 4
            ? [
                [
                  "Bypass context",
                  "Skip contextual enrichment.",
                  "Bound request latency.",
                ],
                [
                  "Existing safety",
                  "Retain existing restrictions.",
                  "Keep policies active.",
                ],
                [
                  "Baseline ranking",
                  "Use existing candidates.",
                  "Protect fill.",
                ],
              ][i - 2]
            : s,
        )
      : pipeline;
  const outputs = tab
    ? [
        d.section.key,
        d.status,
        d.source,
        d.list.map((c) => c.brand + " · " + c.reason).join(", ") ||
          "Baseline controls",
        d.list.map((c) => c.brand + " " + c.score).join(", ") ||
          "Existing candidates",
        d.winner?.brand || "Existing auction",
        d.winner?.line || "Baseline delivery",
      ]
    : [
        a.title,
        a.url,
        a.body.slice(0, 140) + "…",
        a.sections.map((s) => s.key).join(", "),
        d.page?.topic || "Pending",
        d.page?.safety.join(", ") || (miss ? "Pending" : "No flags"),
        d.data
          ? "1 page + " +
            Object.keys(d.data.sections).length +
            " section profiles"
          : "Awaiting write",
      ];
  useEffect(() => {
    if (!run) return;
    const id = setTimeout(() => {
      if (step < 6) S(step + 1);
      else {
        if (!tab) simulate(0);
        R(false);
      }
    }, 500);
    return () => clearTimeout(id);
  }, [step, run, tab]);
  useEffect(() => {
    S(0);
    R(false);
  }, [a, slot, tab]);
  return (
    <>
      <Hero
        title="How it"
        accent="works"
        desc="Classify content in advance. Retrieve signals when an ad request arrives."
      />
      <div className="row between flex-wrap">
        <Picker />
        <Tabs
          names={["Page-level targeting", "Hybrid targeting"]}
          index={+hybrid}
          action={(i) => set({ hybrid: !!i })}
        />
      </div>
      <Tabs
        names={["Data Pipeline", "Ad Server Integration", "Targeting Logic"]}
        index={tab}
        action={(i) => {
          set({ tab: i });
          S(0);
        }}
      />
      <div className="card">
        <h2>{a.title}</h2>
        {tab !== 2 ? (
          <>
            <p>
              {tab
                ? "Miss or timeout → existing safety checks → baseline auction."
                : "Asynchronous processing keeps expensive inference out of the auction. One topic needs only one profile. Mixed pages can add section signals."}
            </p>
            <div className="path">
              {path.map(([n], i) => (
                <button
                  className={i === step ? "purple" : "note"}
                  key={n}
                  onClick={() => {
                    R(false);
                    S(i);
                  }}
                >
                  0{i + 1}
                  <br />
                  {n}
                </button>
              ))}
            </div>
            <div className="row between flex-wrap">
              <h3>{path[step][0]}</h3>
              <button
                className="pink"
                onClick={() => {
                  S(0);
                  R(true);
                }}
              >
                <Play />
                {tab ? "Run ad request" : "Run pipeline"}
              </button>
            </div>
            <div className="compare">
              {["Input", "Processing", "Output"].map((n, i) => (
                <div className="note" key={n}>
                  <small>{n}</small>
                  <p>
                    {
                      [
                        step ? outputs[step - 1] : tab ? a.url : a.publisher,
                        path[step][1],
                        outputs[step],
                      ][i]
                    }
                  </p>
                </div>
              ))}
            </div>
            <p>{path[step][2]}</p>
            {tab === 1 && (
              <div className="note">
                Simulated lookup {d.latency - 1} ms + handoff 1 ms = {d.latency}{" "}
                ms · Production target &lt;10 ms additional P99. Animation time
                is independent.
              </div>
            )}
          </>
        ) : (
          <>
            <h3>
              01 Safety gate → 02 Contextual relevance → 03 Economic ranking
            </h3>
            <p>
              Adjust bids and run the simplified auction. Hard exclusions always
              take precedence.
            </p>
            <div className="compare">
              {d.list.map((c) => (
                <div className="note" key={c.id}>
                  <h3>{c.brand}</h3>
                  <p>
                    {c.reason} · {c.score}/100
                  </p>
                  <NumberField
                    title={c.kind + " bid"}
                    value={draft[c.id] ?? c.bid}
                    change={(n) => D({ ...draft, [c.id]: n })}
                    unit="₹"
                  />
                </div>
              ))}
            </div>
            <div className="row">
              <button className="pink" onClick={() => set({ bids: draft })}>
                Recalculate auction
              </button>
              <button
                className="pill"
                onClick={() => {
                  D({});
                  set({ bids: {} });
                }}
              >
                Reset bids
              </button>
            </div>
            <h3 className="my-4">
              Winner · {d.winner?.brand || "Existing targeting"}
            </h3>
            <Auction />
          </>
        )}
        <div className="mt-6">
          <Fold title="Cache inspector">
            <Cache />
          </Fold>
          <Request />
        </div>
      </div>
    </>
  );
}
function fmt(n: number, unit = "") {
  const f = (x: number) =>
    x.toLocaleString("en-IN", { maximumFractionDigits: 3 });
  return unit === "₹"
    ? "₹" +
        (n >= 1e7
          ? f(n / 1e7) + " crore"
          : n >= 1e5
            ? f(n / 1e5) + " lakh"
            : f(n))
    : unit === "volume"
      ? n >= 1e6
        ? f(n / 1e6) + "M"
        : n >= 1000
          ? f(n / 1000) + "K"
          : f(n)
      : f(n) + unit;
}
function NumberField({
  title,
  value,
  unit,
  change,
}: {
  title: string;
  value: number;
  unit: string;
  change: (n: number) => void;
}) {
  const [raw, F] = useState<string | null>(null);
  return (
    <label>
      {title}
      <input
        title={String(value)}
        inputMode="decimal"
        value={raw ?? fmt(value, unit)}
        onFocus={(e) => {
          F(String(value));
          e.target.select();
        }}
        onBlur={() => F(null)}
        onChange={(e) => {
          const v = e.target.value;
          if (/^\d*\.?\d*$/.test(v) && Number.isFinite(+v)) {
            F(v);
            change(Math.min(unit === "%" ? 100 : 1e12, +v));
          }
        }}
      />
      {raw !== null && <span>{fmt(value, unit)}</span>}
    </label>
  );
}
const labels = [
  "Fill rate",
  "CTR",
  "Publisher eCPM",
  "Suitability violations",
  "P99 contextual latency",
  "Cache hit rate",
  "Processing cost",
  "Delivered impressions",
  "Clicks",
  "Publisher revenue",
  "Request RPM",
];
const units = [
  "%",
  "%",
  "₹",
  "",
  " ms",
  "%",
  "₹",
  "volume",
  "volume",
  "₹",
  "₹",
];
const hints = [
  "Share of eligible requests filled",
  "Clicks per delivered impression",
  "Publisher earnings per thousand impressions",
  "Count of policy breaches",
  "99th percentile added time, simulated",
  "Requests with valid cached context",
  "Estimated infrastructure expense per group",
  "Requests × fill rate",
  "Impressions × CTR",
  "Impressions × eCPM / 1,000",
  "Revenue per 1,000 eligible requests",
];
const presets = [
  [90, 0.5, 100, 0, 3, 97, 300],
  [90, 0.6, 110, 0, 6, 95, 460],
  [78, 0.65, 110, 0, 7, 92, 460],
  [90, 0.6, 110, 3, 14, 82, 650],
];
export function Performance() {
  const [index, I] = useState(0),
    [n, N] = useState(1e6),
    [values, V] = useState(presets.slice(0, 2));
  const rows = values.map((v, i) => {
    const m = metrics(n, v[0], v[1], v[2]);
    return {
      name: i ? "Hybrid" : "Page-level",
      ...m,
      all: [...v, ...Object.values(m)],
    };
  });
  const [a, b] = rows,
    delta = a.rpm ? (b.rpm / a.rpm - 1) * 100 : null;
  const rec =
    b.all[3] > 0 || b.all[4] >= 10
      ? "Pause and investigate"
      : b.rpm > a.rpm && b.all[0] >= a.all[0]
        ? "Expand the pilot"
        : "Refine targeting thresholds";
  return (
    <>
      <Hero
        title="Performance"
        accent="& experimentation"
        desc="Illustrative experiment · Synthetic results"
      />
      <Tabs
        names={[
          "Successful pilot",
          "Higher relevance but reduced fill rate",
          "Safety or latency deterioration",
        ]}
        index={index}
        action={(i) => {
          I(i);
          V([presets[0], presets[i + 1]]);
        }}
      />
      <div className="card mb-5">
        <Fold
          title={
            "Configure assumptions · " +
            fmt(n, "volume") +
            " requests per group"
          }
        >
          <NumberField
            title="Eligible requests per group"
            unit="volume"
            value={n}
            change={(v) => N(Math.max(1, Math.floor(v)))}
          />
          {values.map((v, i) => (
            <div key={i}>
              <h3>{rows[i].name}</h3>
              <div className="compare">
                {v.map((x, j) => (
                  <NumberField
                    key={j}
                    title={labels[j]}
                    value={x}
                    unit={units[j]}
                    change={(y) =>
                      V(
                        values.map((w, k) =>
                          k === i ? w.map((z, l) => (l === j ? y : z)) : w,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </Fold>
        <p>
          Hypothetical inputs for equal traffic groups. Results have no measured
          significance.
        </p>
      </div>
      <div className="gridMain">
        <div className="card">
          <small>Publisher revenue per 1,000 eligible ad requests</small>
          <h2>
            {fmt(a.rpm, "₹")} → {fmt(b.rpm, "₹")}
          </h2>
          <h3 className="link">
            {delta === null
              ? "Uplift undefined"
              : fmt(delta, "%") + " revenue change"}
          </h3>
          <div style={{ height: 225 }}>
            <ResponsiveContainer>
              <BarChart data={rows}>
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="rpm" barSize={80} radius={[10, 10, 0, 0]}>
                  {rows.map((r, i) => (
                    <Cell key={i} fill={i ? "#4225a6" : "#d51254"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="note">
            <small>Recommendation</small>
            <h3>{rec}</h3>
            <p>
              Require positive RPM lift, stable fill, zero violations and added
              P99 below 10 ms.
            </p>
          </div>
        </div>
        <div className="card">
          <h3>Outcomes by group</h3>
          <table>
            <thead>
              <tr>
                <th>Metric</th>
                <th>Page-level</th>
                <th>Hybrid</th>
              </tr>
            </thead>
            <tbody>
              {labels.map((n, i) => (
                <tr key={n}>
                  <td>
                    {n} <Hint text={hints[i]} />
                  </td>
                  {rows.map((r) => (
                    <td key={r.name} title={String(r.all[i])}>
                      {fmt(r.all[i], units[i])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="card mt-5">
        <h3>Experiment design</h3>
        <p>
          Randomise comparable traffic between page-level control and hybrid
          treatment. Hold bids and campaign rules constant. Predefine guardrails
          and sample size. Evaluate uncertainty before rollout. Track advertiser
          clicks separately from publisher revenue and processing cost.
        </p>
      </div>
    </>
  );
}
const methods = [
  [
    "Problem definition",
    "A page can address several buying needs. A single label can hide those differences. This baseline illustrates the problem and makes no claim about Media.net systems.",
  ],
  [
    "Customers and stakeholders",
    "Publishers need revenue and fill. Advertisers need suitable reach. Readers benefit from relevant placements without behavioural profiling.",
  ],
  [
    "Key assumptions",
    "Publishers provide accessible text and stable slot mappings. Cache TTL is one hour. Maximum pairwise cosine distance above 0.35 on binary product vectors triggers section storage. Validate both assumptions on labelled pages.",
  ],
  [
    "Why hybrid context",
    "Keep a page safety check at every placement. Add local signals where sections differ. These trade-offs are qualitative engineering estimates.",
  ],
  [
    "MVP and future scope",
    "MVP covers editorial text, stable mappings, page and section profiles, caching, campaign suitability, auction integration, fallback and performance simulation. Later work could cover infinite feeds, images and video, richer publisher integrations, personalised bid optimisation with consent, independent verification and premium contextual deals.",
  ],
  [
    "Data pipeline",
    "Normalise URLs, extract editorial text, identify sections, match dictionary phrases, flag risks and store versioned signals. The cache never stores creatives or winners.",
  ],
  [
    "Ad-server integration",
    "Lookup and validate context on request. On a miss, queue classification. On timeout, bypass enrichment. Preserve existing pacing, frequency caps, pricing and delivery.",
  ],
  [
    "Targeting logic",
    "Filter advertiser restrictions first. Score product overlap (40), topic (30), intent (20) and page (10). Divide product credit across detected products. These are heuristic points. Apply a bounded CTR modifier only to CPC bids.",
  ],
  [
    "Technical and commercial trade-offs",
    "Additional profiles cost memory and classification time. Tight filters may cut fill even when CTR rises. Monitor request RPM alongside advertiser outcomes and cost.",
  ],
  [
    "Risks and mitigations",
    "Invalidate changed fingerprints and approvals. Fall back on missing content or cache misses. Check mappings before using local context. Enforce global safety even near buying terms. Audit fill, cap inference costs and allowlist outgoing fields to prevent leakage. Dictionary rules can miss nuance and require human validation.",
  ],
  [
    "Rollout and experimentation",
    "1. Evaluate offline against human labels. 2. Run shadow traffic without affecting delivery. 3. Pilot on limited randomised traffic with stop rules. 4. Expand gradually after statistical review.",
  ],
  [
    "Technical references",
    "OpenRTB 2.6 §3.2.16 defines Content.cat and cattax. This example uses taxonomy 1.0 and a private impression extension by agreement.",
  ],
];
export function Method() {
  return (
    <>
      <Hero
        title="Product"
        accent="methodology"
        desc="An independent product management case study for the Media.net APM process at IIM Bangalore."
      />
      <div className="card">
        {methods.map(([title, text], i) => (
          <Fold
            key={title}
            title={String(i + 1).padStart(2, "0") + "   " + title}
          >
            <p>{text}</p>
            {i === 3 && (
              <table>
                <thead>
                  <tr>
                    <th>Dimension</th>
                    <th>Page</th>
                    <th>Slot</th>
                    <th>Hybrid</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    "Precision|Broad|Local|Selective",
                    "Storage|Low|Per slot|Variable",
                    "Classification cost|Low|High|Selective",
                    "Cache reliability|One key|Many keys|Page fallback",
                    "Dynamic pages|Coarse|Remap|Validate",
                    "Complexity|Low|High|Moderate",
                  ].map((r) => (
                    <tr key={r}>
                      {r.split("|").map((v, i) => (
                        <td key={i}>{v}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {i === 11 && (
              <div className="row link flex-wrap my-3">
                <a href="https://github.com/InteractiveAdvertisingBureau/openrtb2.x/blob/main/2.6.md">
                  OpenRTB 2.6 ↗
                </a>
                <a href="https://github.com/InteractiveAdvertisingBureau/Taxonomies/blob/main/Content%20Taxonomies/Content%20Taxonomy%201.0.tsv">
                  IAB Content Taxonomy ↗
                </a>
              </div>
            )}
          </Fold>
        ))}
      </div>
    </>
  );
}
