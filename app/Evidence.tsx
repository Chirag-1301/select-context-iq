import {
  approvalCost,
  passRate,
  pilot,
  pilotCases,
  profile,
  sampleProof,
  sampleRPM,
  type Pilot,
} from "../engine";
import { auditSummary, dealTopics, dropped, guides } from "../audit";
import { tune, useStore } from "./store";
import { Fold, Uplift } from "./controls";
const rupees = (n: number) =>
  (n < 0 ? "−₹" : "₹") + Math.abs(Math.round(n)).toLocaleString("en-IN");
const about = (n: number, step: number) =>
  (Math.round(n / step) * step).toLocaleString("en-IN");
const inputs: [keyof Pilot, string, number, number, number, string][] = [
  ["watch", "Watch sections", 0, 40, 1, "%"],
  ["hydration", "Hydration and nutrition sections", 0, 40, 1, "%"],
  ["recovery", "Recovery sections", 0, 40, 1, "%"],
  ["bids", "Matched requests with a deal bid", 0, 100, 1, "%"],
  ["rate", "Media.net rate on media spend", 5, 30, 1, "%"],
  ["lookup", "Lookup cost per 10 lakh requests", 0, 400, 10, "₹"],
  ["perApproval", "Lakh requests served per label approval", 0.5, 20, 0.5, ""],
  ["cpm", "Open CPM in the category", 50, 500, 10, "₹"],
];
export function PilotModel() {
  const { pilotCase, market } = useStore();
  const m = pilot(pilotCase, market);
  return (
    <div className="card mb-5 pilotModel">
      <small>Value model · 10 lakh requests</small>
      <h2>
        {rupees(m.gain)} more media revenue (+{m.lift.toFixed(2)}%)
      </h2>
      <p>
        {m.sells
          ? "Media.net keeps " +
            rupees(m.income) +
            " and spends " +
            rupees(m.cost) +
            " on lookups and label approval, so it " +
            (m.net < 0 ? "loses " : "makes ") +
            rupees(Math.abs(m.net)) +
            ". Break-even needs an open CPM of about " +
            rupees(m.breakEvenCPM ?? 0) +
            "."
          : "No buyer accepts a deal at this uplift and floor, so nobody gains."}
      </p>
      <div className="row flex-wrap my-3">
        {Object.entries(pilotCases).map(([name, c]) => (
          <button
            key={name}
            className={c === pilotCase ? "purple" : "pill"}
            aria-pressed={c === pilotCase}
            onClick={() => tune({ pilotCase: c })}
          >
            {name}
          </button>
        ))}
      </div>
      <Uplift plain />
      <div className="duo mt-3">
        {inputs.map(([k, label, min, max, step, unit]) => (
          <label key={k}>
            {label} · {unit === "₹" ? "₹" + pilotCase[k] : pilotCase[k] + unit}
            <input
              type="range"
              min={min}
              max={max}
              step={step}
              value={pilotCase[k]}
              onChange={(e) =>
                tune({ pilotCase: { ...pilotCase, [k]: +e.target.value } })
              }
            />
          </label>
        ))}
      </div>
      <p>
        Section shares come from the guide audit below. The rest are
        assumptions. Shoes are left out because Nike already wins those slots.
        Watches use a ₹{market.deals[1].floor} floor. Hydration and recovery use
        ₹{market.deals[2].floor}. Approval costs ₹{approvalCost} per guide.
        Higher CPMs assume the same percentage gain, and ₹300 is an example, not
        a quote.
      </p>
    </div>
  );
}
const check = guides.flatMap((g) =>
  g.headings.flatMap(([text, topic]) => {
    const id = Object.keys(dealTopics).find((k) => dealTopics[+k] === topic);
    return id === undefined
      ? []
      : [
          {
            guide: g.name,
            text,
            topic,
            found: profile(text).topics.includes(+id),
          },
        ];
  }),
);
export const labelCheck = {
  total: check.length,
  found: check.filter((c) => c.found).length,
};
const proofClicks = Math.ceil(sampleProof(118 / 105 - 1) / 100) * 400;
export const testBudget: [string, number, string][] = [
  [
    "Media",
    ((proofClicks / 0.005) * 110) / 1000,
    about(proofClicks, 100) + " clicks at 0.50% CTR and ₹110 CPM",
  ],
  ["Engineering", 300000, "4 person-weeks at ₹75,000"],
  ["Tracking and analysis", 75000, "1 person-week"],
  ["Label review", 200 * approvalCost, "200 guides at ₹25"],
];
export default function Evidence() {
  const s = auditSummary();
  const mark = 118 / 105 - 1,
    clicks = Math.ceil(sampleProof(mark) / 100) * 100;
  const chance = (u: number) =>
    Math.round(passRate(u, clicks, mark) * 100) + "%";
  return (
    <>
      <div className="card mt-5">
        <h3>What the pilot must prove, in order</h3>
        <div className="compare">
          <div className="note">
            <b>1. Does matching help Garmin?</b>
            <p>
              Run the Garmin ad and a neutral ad, such as a bank card, in the
              watch and shoe sections. The neutral ad shows what slot position
              does on its own. What remains is Garmin’s uplift. About{" "}
              {about(clicks, 100)} clicks per cell.
            </p>
          </div>
          <div className="note">
            <b>2. Is the result reliable?</b>
            <p>
              The pass mark is 12.4%. A true uplift of 20% passes {chance(0.2)}{" "}
              of the time, 5% passes {chance(0.05)} and zero passes {chance(0)}.
              Near the pass mark it is a coin flip.
            </p>
          </div>
          <div className="note">
            <b>3. Do revenue and sales hold?</b>
            <p>
              Run the deal and compare watch slots with and without it. About{" "}
              {about(sampleRPM((0.6 * 8) / 110), 1000)} matched requests per
              group detect the expected 4.4% lift. Garmin tracks its real cost
              per sale and can leave at any time.
            </p>
          </div>
        </div>
        <p>
          Test 1 measures engaged visits, assumed at 40% of clicks, because
          sales are too rare to measure cheaply. It is a stand-in, so test 3
          must confirm sales. Test 3 uses 80% power, 5% significance, 90% fill,
          CPM that varies by twice its average, and 1.5 times the sample for
          repeat visits.
        </p>
        <h3 className="mt-5">What the test costs</h3>
        <table>
          <tbody>
            {testBudget.map(([a, b, c]) => (
              <tr key={a}>
                <td>{a}</td>
                <td>{c}</td>
                <td>
                  <b>₹{(b / 1e5).toFixed(2)} lakh</b>
                </td>
              </tr>
            ))}
            <tr>
              <td>
                <b>Total</b>
              </td>
              <td>Staff time and rates are assumed</td>
              <td>
                <b>
                  ₹{(testBudget.reduce((s, x) => s + x[1], 0) / 1e5).toFixed(2)}{" "}
                  lakh
                </b>
              </td>
            </tr>
          </tbody>
        </table>
        <Fold title="How we decide">
          <p>
            Stop if Garmin’s uplift is below 12.4%. Expand only if revenue per
            request rises, Garmin’s cost per sale holds, and the next category’s
            open CPM clears the break-even shown above, recalculated with
            measured costs. Hold if the result is unclear or fill drops more
            than half a percentage point. Roll back for a safety breach,
            sustained added P99 latency of 10 ms or more, or a cost per sale
            more than 5% above target.
          </p>
        </Fold>
      </div>
      <div className="card mt-5">
        <h3>
          Guide audit · {s.guides} running guides, {s.sections} product sections
        </h3>
        <p>
          The median guide covers {s.medianTopics} product topics, and its
          largest topic fills {Math.round(s.medianLargest)}% of sections.
          Watches fill {Math.round(s.watch)}% overall. {s.indian} guides come
          from Indian publishers.
        </p>
        <Fold title="See the guides and limits">
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Guide</th>
                  <th>Country</th>
                  <th>Sections</th>
                  <th>Watch sections</th>
                </tr>
              </thead>
              <tbody>
                {guides.map((g) => (
                  <tr key={g.url}>
                    <td>
                      <a className="link" href={g.url} rel="noreferrer">
                        {g.name}
                      </a>
                    </td>
                    <td>{g.country}</td>
                    <td>{g.headings.length}</td>
                    <td>
                      {g.headings.filter(([, t]) => t === "Watches").length}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            Small sample from three searches for running and marathon gear, read
            on 20 December 2026, some from stored copies. Claude assigned the
            topics and no person has checked them. Sections stand in for ad
            slots, which were not observed. It shows how mixed these guides are,
            not how common they are. Left out: {dropped.join(", ")}.
          </p>
        </Fold>
      </div>
      <div className="card mt-5">
        <h3>
          Label check · Keywords found {labelCheck.found} of {labelCheck.total}{" "}
          real headings
        </h3>
        <p>
          These headings cover watches, shoes or hydration and nutrition in the
          audited guides. Product names such as “Garmin Forerunner 165” carry no
          keyword, which is why the product needs a language model. Headings
          only, without body text. The LLM topics below still need a human check
          before anyone quotes an accuracy figure.
        </p>
        <Fold title="See every heading">
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Heading</th>
                  <th>LLM topic</th>
                  <th>Keywords</th>
                </tr>
              </thead>
              <tbody>
                {check.map((c, i) => (
                  <tr key={i}>
                    <td>
                      {c.text}
                      <br />
                      <small>{c.guide}</small>
                    </td>
                    <td>{c.topic}</td>
                    <td>{c.found ? "✓ Found" : "✗ Missed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Fold>
      </div>
    </>
  );
}
