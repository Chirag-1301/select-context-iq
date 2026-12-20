import Buyer from "./Buyer";
import { stressFill, deliveryNote } from "../engine";
import { flushSync } from "react-dom";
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
import {
  AuctionLog,
  Auction,
  Cache,
  Fold,
  Hint,
  Picker,
  Request,
  Tabs,
} from "./controls";
import { logPair, set, useDecision, classifyCurrent, useStore } from "./store";
import { type Bids, fillMessage, experiment, scenariosRPM } from "../engine";
const pipeline = [
  [
    "Content discovery",
    "Detect a new publication or edit and normalise its canonical URL.",
    "Identify the current content version before classification.",
  ],
  [
    "Content extraction",
    "Extract headline and body, excluding navigation.",
    "Reduce noisy terms.",
  ],
  [
    "Section mapping",
    "Bind each placement to a stable editorial key.",
    "Keep mappings stable across layout changes.",
  ],
  [
    "Rule-based demo",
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
    "Enrich request",
    "Share only approved context with compatible buyers. External DSPs control bidding.",
    "Expected CPM ranking here illustrates the existing auction.",
  ],
  [
    "Existing auction",
    "Compare expected CPM after eligibility.",
    "The ad server owns pacing, price and frequency limits.",
  ],
  [
    "Delivery & logging",
    "Record a delivery or no fill in the assigned experiment group.",
    "Preserve the publisher’s existing delivery path.",
  ],
];
export function Flow() {
  const { a, slot, d, tab, hybrid, draft, fault, tour } = useDecision();
  const [step, S] = useState(0),
    [run, R] = useState(false);
  const D = (draft: Bids) => set({ draft });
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
                  "Withhold all bids requiring unverified context.",
                  "Preserve safety even if the slot goes unfilled.",
                ],
              ][i - 2]
            : s,
        )
      : pipeline;
  const outputs = tab
    ? [
        a.publisher +
          " · " +
          a.url +
          " · " +
          d.section.key +
          " · v" +
          a.version,
        d.status,
        d.source,
        d.list.map((c) => c.brand + " · " + c.reason).join(", ") ||
          "Baseline controls",
        d.list
          .filter((c) => c.reason === "Eligible")
          .map((c) => c.brand + " ₹" + c.expected.toFixed(2))
          .join(", ") || "No eligible candidates",
        d.winner?.brand || "No fill",
        d.delivery + " · " + (d.winner?.brand || "No verified eligible bid"),
      ]
    : [
        a.url + " · v" + a.version,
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
      if (step < path.length - 1) S(step + 1);
      else {
        if (!tab) classifyCurrent();
        else logPair();
        R(false);
      }
    }, 500);
    return () => clearTimeout(id);
  }, [step, run, tab, path.length]);
  useEffect(() => {
    S(0);
    R(false);
  }, [a, slot, tab, hybrid, fault]);
  return (
    <>
      <Hero
        title="Integration"
        accent="details"
        desc="Rule-based demo · Classify content in advance. Retrieve signals when an ad request arrives."
      />
      <div className="row between flex-wrap">
        <Picker />
        <Tabs
          names={["Page-level targeting", "Hybrid targeting"]}
          index={+hybrid}
          action={(i) => set({ hybrid: !!i })}
        />
      </div>
      <Buyer />{" "}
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
                ? "Section miss or timeout → verified page demand and refresh. Unknown safety → withhold bids that require verification."
                : "Asynchronous processing keeps expensive inference out of the auction. One topic needs only one profile. Mixed pages can add section signals."}
            </p>
            <div className={tab ? "path" : "path six"}>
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
                Single simulated request · lookup {d.latency - 1} ms + handoff 1
                ms = {d.latency} ms · Production target &lt;10 ms additional
                P99. Animation time is independent.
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
            <h3 className="my-4">Winner · {d.winner?.brand || "No fill"}</h3>
            <Auction />
          </>
        )}
        <div className="mt-6">
          <Fold expanded={tour === 3 || tour === 4} title="Cache inspector">
            <Cache />
          </Fold>
          <AuctionLog />
          <Request />
        </div>
      </div>
    </>
  );
}
function fmt(n: number, unit = "") {
  const decimals =
    unit === "%" ||
    unit === " pp" ||
    (unit === "₹" && !Number.isInteger(+n.toFixed(2)))
      ? 2
      : 0;
  return (
    (unit === "₹" ? "₹" : "") +
    n.toLocaleString("en-IN", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }) +
    (["₹", "volume"].includes(unit) ? "" : unit)
  );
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
          flushSync(() => F(String(value)));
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
    </label>
  );
}
const labels = [
  "Fill rate",
  "CTR",
  "Publisher eCPM",
  "Confirmed safety breaches",
  "P99 latency",
  "Cache hit rate",
  "Processing cost per 1,000 requests",
  "Delivered impressions",
  "Clicks",
  "Publisher revenue",
  "Request RPM",
  "Total processing cost",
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
  "₹",
];
const hints = [
  "Share of eligible requests filled",
  "Clicks per impression. Does not determine revenue at fixed fill and eCPM.",
  "Publisher earnings per thousand impressions",
  "Actual breaches in the hypothetical scenario. Excludes blocked bids.",
  "99th percentile for each group. The difference is the added latency.",
  "Share with valid profiles",
  "Illustrative platform expense per thousand eligible requests",
  "Requests × fill rate",
  "Impressions × CTR",
  "Impressions × publisher eCPM ÷ 1,000",
  "Publisher revenue ÷ eligible requests × 1,000",
  "Processing rate × eligible requests ÷ 1,000",
];
const signed = (n: number, unit: string) =>
  (n > 0 ? "+" : n < 0 ? "−" : "") + fmt(Math.abs(n), unit);
export function Performance() {
  const { configure, index, n, values, tour, missFill } = useStore();
  const I = (index: number) => set({ index }),
    N = (n: number) => set({ n }),
    V = (values: number[][]) => set({ values });
  const [control, treatment] = values;
  const { a, b, breakEven, floor, extra, added, decision, change, lift } =
    experiment(n, control, treatment);
  const stress = stressFill(control, treatment, missFill);
  const rows = [a, b].map((m, i) => ({
    name: i ? "Hybrid" : "Page-level",
    ...m,
    all: [
      ...values[i],
      m.impressions,
      m.clicks,
      m.revenue,
      m.rpm,
      (values[i][6] * n) / 1000,
    ],
  }));
  const table = (indices: number[]) => (
    <table>
      <thead>
        <tr>
          <th>Metric</th>
          <th>Page-level</th>
          <th>Hybrid</th>
        </tr>
      </thead>
      <tbody>
        {indices.map((i) => (
          <tr key={i}>
            <td>
              {labels[i]} <Hint text={hints[i]} />
            </td>
            {rows.map((r) => (
              <td key={r.name}>
                {!n && i === 10 ? "—" : fmt(r.all[i], units[i])}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <>
      <Hero
        title="Performance"
        accent="& experimentation"
        desc="Independent sensitivity analysis · The analyst supplies publisher eCPM. Illustrative upside assumes a 10% increase, independent of the three example auctions."
      />
      <Tabs
        names={[
          "Illustrative upside",
          "Low fill",
          "Safety or latency deterioration",
          "Neutral",
        ]}
        index={index}
        action={(i) => {
          I(i);
          V([scenariosRPM[0], i === 3 ? scenariosRPM[0] : scenariosRPM[i + 1]]);
        }}
      />
      <div className="card mb-5">
        <Fold
          expanded={configure}
          title={
            "Configure assumptions · " +
            (n >= 100000
              ? fmt(n / 100000) + " lakh (" + fmt(n) + ")"
              : fmt(n)) +
            " eligible requests per group"
          }
        >
          <NumberField
            title="Eligible requests per group"
            unit="volume"
            value={n}
            change={(v) => N(Math.floor(v))}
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
                          k === i
                            ? w.map((z, l) =>
                                l === j ? (j === 3 ? Math.floor(y) : y) : z,
                              )
                            : w,
                        ),
                      )
                    }
                  />
                ))}
              </div>
            </div>
          ))}
          <Fold title="Stress test · Cache failures">
            <NumberField
              title="Paid fill on misses"
              unit="%"
              value={missFill}
              change={(missFill) => set({ missFill })}
            />
            <p>
              Total paid fill = hit rate × paid fill on hits + miss rate × paid
              fill on misses. Hold the inferred control hit-conditional fill
              fixed and change the hit rate from {fmt(control[5], "%")} to{" "}
              {fmt(treatment[5], "%")}.
            </p>
            <b>
              {stress === null
                ? "Unavailable for these assumptions"
                : fmt(stress, "%") + " total paid fill"}
            </b>
            <p>
              Verified page fallback can preserve paid demand on misses. This
              diagnostic does not change the overall paid fill used in revenue.
            </p>
          </Fold>
        </Fold>
        <p>
          Fill already includes failures. Request RPM = publisher revenue ÷ all
          assigned eligible requests × 1,000. Synthetic P99 and costs are
          assumptions.
        </p>
        <p>
          Count every eligible request in its assigned group, including
          fallbacks and unfilled slots. CTR is a diagnostic. Fill and publisher
          eCPM determine revenue.
        </p>
      </div>
      <div className="gridMain">
        <div className="card outcome">
          <small>Publisher revenue per 1,000 eligible requests</small>
          <h2>
            {n
              ? fmt(a.rpm, "₹") + " → " + fmt(b.rpm, "₹")
              : "RPM unavailable at zero volume"}
          </h2>
          <h3 className="link">
            {signed(change, "₹")} revenue change{" "}
            {lift === null
              ? "· relative change unavailable"
              : "(" + signed(lift, "%") + ")"}
          </h3>
          {tour >= 6 && (
            <p>
              Hybrid fill {fmt(treatment[0], "%")} · CTR{" "}
              {fmt(treatment[1], "%")}
            </p>
          )}
          {n > 0 && (
            <div style={{ height: 190 }}>
              <ResponsiveContainer>
                <BarChart data={rows}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar
                    isAnimationActive={tour < 0}
                    dataKey="rpm"
                    name="Request RPM (₹)"
                    barSize={76}
                    radius={[9, 9, 0, 0]}
                  >
                    {rows.map((r, i) => (
                      <Cell key={r.name} fill={i ? "#4225a6" : "#d51254"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="note">
            <small>Rollout decision</small>
            <h3>{decision}</h3>
            <p>{deliveryNote(n, control, treatment)}</p>
            <p>
              Added P99 {signed(added, " ms")} · Fill change{" "}
              {signed(treatment[0] - control[0], " pp")} · {treatment[3]}{" "}
              confirmed hybrid breaches
            </p>
          </div>
          <p>
            CPA, conversion rate and the 95% confidence interval for RPM lift
            are not measured. Incremental contribution is unknown.
          </p>
        </div>
        <div className="card">
          <h3>Outcomes by group</h3>
          {table([10, 0, 2, 1, 7, 9])}
          <div className="note">
            <small>
              Hybrid fill thresholds at {fmt(treatment[2], "₹")} publisher eCPM
            </small>
            <h3>
              {breakEven === null
                ? "Break-even unavailable"
                : fmt(breakEven, "%") + " to break even"}
            </h3>
            <p>{fillMessage(breakEven, treatment[0])}</p>
            <p>
              <b>Pilot minimum {fmt(floor, "%")}</b> · At most one percentage
              point below control. Proposed delivery safeguard, subject to
              publisher agreement.
            </p>
          </div>
          <label>
            Hybrid fill · {fmt(treatment[0], "%")}
            <input
              type="range"
              min="0"
              max="100"
              step="0.01"
              value={treatment[0]}
              onChange={(e) =>
                V([control, [Number(e.target.value), ...treatment.slice(1)]])
              }
            />
          </label>
          <Fold title="More metrics">{table([8, 3, 4, 5, 6, 11])}</Fold>
        </div>
      </div>
      <div className="card mt-5">
        <h3>Platform economics per 1,000 eligible requests</h3>
        <p>
          Incremental contribution = change in retained platform income after
          publisher payouts − incremental processing and other variable costs.
          No new fee is assumed. Platform income is unknown.
        </p>
        <p>
          {fmt((Math.abs(extra) * n) / 1000, "₹")}{" "}
          {extra < 0
            ? "saved"
            : extra === 0
              ? "change in processing costs"
              : "of additional processing cost"}{" "}
          per {n >= 1e5 ? fmt(n / 1e5) + " lakh" : fmt(n)} requests.
        </p>
        <p>
          Processing costs {fmt(control[6], "₹")} → {fmt(treatment[6], "₹")} (
          {signed(extra, "₹")}). For a positive contribution change, incremental
          platform income must exceed the processing cost change plus other
          incremental costs. Publisher revenue does not establish platform
          income.
        </p>
        <Fold title="How we decide">
          <p>
            Pilot the top 10% of multi-topic buying guides by traffic. Randomise
            sessions 50/50 within publisher and device type. Keep all slots
            together and hold floors and campaign rules fixed. Size for a 3%
            relative RPM lift at 80% power and 5% significance. Allow time for
            conversions.
          </p>
          <p className="mt-3">
            Expand only if the entire 95% confidence interval for RPM lift is
            above zero, contribution per 1,000 requests rises and all guardrails
            pass. Hold if fill declines more than 1 percentage point or results
            are inconclusive. Pause at ≥10 ms added P99 or a relative CPA rise
            above 5%. Roll back for sustained excess latency, persistent CPA
            harm or any confirmed safety breach. A single latency snapshot
            cannot establish duration.
          </p>
        </Fold>
      </div>
    </>
  );
}
