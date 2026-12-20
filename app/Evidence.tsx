import {
  pilot,
  pilotCases,
  sampleRate,
  sampleRPM,
  scenariosRPM,
  type Pilot,
} from "../engine";
import { auditSummary, guides } from "../audit";
import { set, useStore } from "./store";
import { Fold } from "./controls";
const rupees = (n: number, digits = 0) =>
  (n < 0 ? "−₹" : "₹") +
  Math.abs(n).toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
const count = (n: number, step: number) =>
  (Math.round(n / step) * step).toLocaleString("en-IN");
const inputs: [keyof Pilot, string, number, number][] = [
  ["matched", "Slots matched by the deal", 1, 60],
  ["bids", "Matched requests with a deal bid", 0, 100],
  ["uplift", "Extra conversions", 0, 40],
  ["rate", "Media.net rate on media spend", 5, 30],
];
// The outcome table below follows the pilot inputs.
function apply(pilotCase: Pilot) {
  const [control, hybrid] = scenariosRPM;
  const treatment = [...hybrid];
  treatment[2] = pilot(pilotCase).average;
  set({ pilotCase, index: 0, values: [control, treatment] });
}
export function PilotModel() {
  const { pilotCase } = useStore();
  const m = pilot(pilotCase);
  return (
    <div className="card mb-5 pilotModel">
      <small>Pilot model · One watch deal · 10 lakh eligible requests</small>
      <h2>
        {rupees(m.gain)} more media revenue (+{m.lift.toFixed(2)}%)
      </h2>
      <p>
        Media.net keeps {rupees(m.income)} and spends {rupees(m.cost)} on
        processing, a net {rupees(m.net)}.{" "}
        {m.breakEvenMatched === null
          ? "The deal never beats the open bid, so nobody gains."
          : m.breakEvenMatched > 100
            ? "One deal cannot cover the cost at these inputs."
            : "Deals must match at least " +
              m.breakEvenMatched.toFixed(1) +
              "% of slots to cover the cost."}
      </p>
      <div className="row flex-wrap my-3">
        {Object.entries(pilotCases).map(([name, c]) => (
          <button
            key={name}
            className={c === pilotCase ? "purple" : "pill"}
            aria-pressed={c === pilotCase}
            onClick={() => apply(c)}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="duo">
        {inputs.map(([k, label, min, max]) => (
          <label key={k}>
            {label} · {pilotCase[k]}%
            <input
              type="range"
              min={min}
              max={max}
              value={pilotCase[k]}
              onChange={(e) => apply({ ...pilotCase, [k]: +e.target.value })}
            />
          </label>
        ))}
      </div>
      <p>
        The 15% base match comes from the guide audit below. The other inputs
        are assumptions. Open bid ₹110 CPM, deal bid {rupees(m.deal, 2)} CPM,
        90% fill.
      </p>
    </div>
  );
}
export default function Evidence() {
  const s = auditSummary();
  const cart = sampleRate(0.1, 0.12),
    sale = sampleRate(0.03, 0.036),
    rpm = sampleRPM(0.05);
  return (
    <>
      <div className="card mt-5">
        <h3>What the pilot must prove, in order</h3>
        <div className="compare">
          <div className="note">
            <b>1. Do matched clicks convert better?</b>
            <p>
              Show the same Garmin ad in matched and unmatched slots. About{" "}
              {count(cart, 100)} clicks per group detect a rise in add-to-cart
              from 10% to 12%. Confirming sales from 3.0% to 3.6% takes about{" "}
              {count(sale, 1000)}.
            </p>
          </div>
          <div className="note">
            <b>2. Will the buyer bid more?</b>
            <p>
              Share the result with the buyer. Continue only if its deal bid
              beats the open bid without raising cost per sale.
            </p>
          </div>
          <div className="note">
            <b>3. Does the publisher earn more?</b>
            <p>
              Split sessions 50/50 and compare matched slots only. About{" "}
              {count(rpm, 1000)} matched requests per group detect a 5% RPM
              lift. Testing every slot would dilute the effect and need about 44
              times as many.
            </p>
          </div>
        </div>
        <p>
          80% power and 5% two-sided significance. The RPM test assumes 90%
          fill, CPM that varies by twice its average, and 1.5 times the sample
          for repeat visits.
        </p>
        <Fold title="How we decide">
          <p>
            Expand only if the entire 95% confidence interval for RPM lift on
            matched slots is above zero, Media.net’s contribution rises and all
            guardrails pass. Hold if fill declines more than 1 percentage point
            or results are inconclusive. Pause at ≥10 ms added P99 or a relative
            cost-per-sale rise above 5%. Roll back for sustained excess latency,
            persistent buyer harm or any confirmed safety breach.
          </p>
        </Fold>
      </div>
      <div className="card mt-5">
        <h3>
          Guide audit · {s.guides} public guides, {s.sections} product sections
        </h3>
        <p>
          The median guide covers {s.medianTopics} product topics. No topic
          fills more than {Math.round(s.largestShare)}% of a guide’s product
          sections, so one page label misses most of them. On the {s.running}{" "}
          running guides, watches average {Math.round(s.watchShare)}% of
          sections.
        </p>
        <Fold title="See the guides">
          <div style={{ overflowX: "auto" }}>
            <table>
              <thead>
                <tr>
                  <th>Guide</th>
                  <th>Product sections</th>
                  <th>Topics</th>
                  <th>Largest topic</th>
                </tr>
              </thead>
              <tbody>
                {guides.map(([name, url, n, topics, top]) => (
                  <tr key={url}>
                    <td>
                      <a className="link" href={url} rel="noreferrer">
                        {name}
                      </a>
                    </td>
                    <td>{n}</td>
                    <td>{topics}</td>
                    <td>{Math.round((top / n) * 100)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>
            A small sample from three searches for multi-product guides, read on
            20 December 2026. Some pages came from stored copies. Claude grouped
            the headings. It shows how mixed these guides are, not how common
            they are. Sections stand in for ad slots, which were not observed.
          </p>
        </Fold>
      </div>
    </>
  );
}
