import {
  minimumLift,
  pilot,
  pilotCases,
  profile,
  sampleCell,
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
const inputs: [keyof Pilot, string, number, number, string][] = [
  ["matched", "Sections matched by live deals", 1, 70, "%"],
  ["bids", "Matched requests with a deal bid", 0, 100, "%"],
  ["rate", "Media.net rate on media spend", 5, 30, "%"],
  ["cost", "Extra cost per 10 lakh requests", 0, 400, "₹"],
];
export function PilotModel() {
  const { pilotCase, market } = useStore();
  const m = pilot(pilotCase, market);
  return (
    <div className="card mb-5 pilotModel">
      <small>Value model · 10 lakh requests on running guides</small>
      <h2>
        {rupees(m.gain)} more media revenue (+{m.lift.toFixed(2)}%)
      </h2>
      <p>
        {m.sells
          ? "Media.net keeps " +
            rupees(m.income) +
            ". After the assumed cost it " +
            (m.net < 0 ? "loses " : "makes ") +
            rupees(Math.abs(m.net)) +
            "."
          : "The buyer does not accept the deal at this uplift and floor, so nobody gains."}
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
        {inputs.map(([k, label, min, max, unit]) => (
          <label key={k}>
            {label} · {unit === "₹" ? "₹" + pilotCase[k] : pilotCase[k] + "%"}
            <input
              type="range"
              min={min}
              max={max}
              value={pilotCase[k]}
              onChange={(e) =>
                tune({ pilotCase: { ...pilotCase, [k]: +e.target.value } })
              }
            />
          </label>
        ))}
      </div>
      <p>
        One deal matches 14% of sections and four topics match 53%, from the
        guide audit below. The other inputs are assumptions. Open bid ₹110, deal
        floor ₹{m.floor}, 90% fill. One deal tests the idea. It does not pay for
        the product.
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
export default function Evidence() {
  const s = auditSummary();
  const base = pilotCases.Base;
  const expected = (base.bids / 100) * (8 / 110),
    least = minimumLift();
  return (
    <>
      <div className="card mt-5">
        <h3>What the pilot must prove, in order</h3>
        <div className="compare">
          <div className="note">
            <b>1. Does matching raise conversion?</b>
            <p>
              Show a watch ad and a shoe ad in both the watch and the shoe
              section. Comparing all four cells cancels out slot position. About{" "}
              {about(sampleCell(0.1, 0.12), 100)} clicks per cell detect
              add-to-cart rising from 10% to 12% in the matching section.
            </p>
          </div>
          <div className="note">
            <b>2. Will the buyer accept the floor?</b>
            <p>
              At ₹118 Garmin needs 12.4% more conversions. Stop if the measured
              uplift is lower. Otherwise ask the buyer to accept the deal.
            </p>
          </div>
          <div className="note">
            <b>3. Does the publisher earn enough more?</b>
            <p>
              Compare watch slots with and without the deal. The model expects a{" "}
              {(expected * 100).toFixed(1)}% lift, and{" "}
              {(least * 100).toFixed(0)}% covers the assumed cost once four
              deals run. Telling them apart takes about{" "}
              {about(sampleRPM(expected - 0.02), 10000)} matched requests per
              group.
            </p>
          </div>
        </div>
        <p>
          80% power and 5% two-sided significance. Test 1 assumes both ads gain
          equally from matching. Test 3 assumes 90% fill, CPM that varies by
          twice its average, and 1.5 times the sample for repeat visits.
        </p>
        <Fold title="How we decide">
          <p>
            Expand only if the 95% confidence interval for RPM lift on matched
            slots lies above the lift that covers measured cost, and every
            guardrail holds. Hold if the result is unclear or fill drops more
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
