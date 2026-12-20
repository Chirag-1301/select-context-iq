import { useState } from "react";
import { campaigns, dealTerms, openCPM, pilot, buyers } from "../engine";
import { dealTopics, guides, share } from "../audit";
import { setDeal, useStore } from "./store";
import { Hero } from "./App";
import { Fold, Tabs, Uplift } from "./controls";
const rupees = (n: number) => "₹" + +n.toFixed(2);
const ids = [1, 0, 2];
export default function Deals() {
  const { market, pilotCase } = useStore();
  const [pick, P] = useState(0);
  const id = ids[pick],
    c = campaigns[id],
    deal = market.deals[id],
    terms = dealTerms(id, deal.floor, market.uplift);
  const matched = Math.round(share([dealTopics[id]]));
  const buys = terms.worth >= deal.floor,
    beats = deal.floor > openCPM,
    owns = c.bid * c.ctr * 1000 >= openCPM;
  const requests = 1e6 * (matched / 100);
  const won =
    buys && beats && !owns ? requests * 0.9 * (pilotCase.bids / 100) : 0;
  const verdict = owns
    ? c.brand +
      " already wins these slots at " +
      rupees(openCPM) +
      ", so a deal adds nothing."
    : !beats
      ? "Floor too low. Nike’s " + rupees(openCPM) + " open bid wins anyway."
      : !buys
        ? "Priced too high. " +
          c.brand +
          " would pay more per sale than its target."
        : "Both sides gain at this price.";
  const list = guides
    .map((g) => ({
      ...g,
      hits: g.headings.filter(([, t]) => t === dealTopics[id]),
    }))
    .filter((g) => g.hits.length);
  return (
    <>
      <Hero
        title="Deal"
        accent="builder"
        desc="For SELECT curators. Pick a topic, set a floor price and check that both sides gain before the deal goes live."
      />
      <Tabs
        names={ids.map((i) => campaigns[i].product)}
        index={pick}
        action={P}
      />
      <div className="gridMain">
        <div className="card">
          <small>
            {buyers[id].id} · {deal.on ? "Live in the simulator" : "Draft"}
          </small>
          <h2>
            {c.brand} beside “{c.product}” sections
          </h2>
          <label className="uplift">
            Deal floor price · ₹{deal.floor} CPM
            <input
              type="range"
              min="100"
              max="150"
              value={deal.floor}
              onChange={(e) => setDeal(id, { floor: +e.target.value })}
            />
          </label>
          <Uplift plain />
          <div className="note" aria-live="polite">
            <b>{verdict}</b>
            <p>
              {c.brand} can afford up to {rupees(terms.worth)} CPM. It needs{" "}
              {Math.max(0, terms.needed).toFixed(1)}% more conversions for this
              floor to cost no more per sale.
            </p>
          </div>
          <button
            disabled={owns}
            className={deal.on ? "pill" : "pink"}
            onClick={() => setDeal(id, { on: !deal.on })}
          >
            {deal.on ? "Pause deal" : "Make deal live"}
          </button>
        </div>
        <div className="card">
          <h3>Forecast per 10 lakh requests</h3>
          <table>
            <tbody>
              {[
                ["Sections that match", matched + "% · guide audit"],
                [
                  "Impressions won",
                  Math.round(won).toLocaleString("en-IN") + " · modelled",
                ],
                [
                  "Extra media revenue",
                  rupees((won * Math.max(0, deal.floor - openCPM)) / 1000),
                ],
                [
                  c.brand + " cost per sale",
                  "₹" +
                    terms.costPerSale.toFixed(0) +
                    " · target ₹" +
                    terms.target,
                ],
              ].map(([a, b]) => (
                <tr key={a}>
                  <td>{a}</td>
                  <td>
                    <b>{b}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3">
            Assumes 90% fill and a deal bid on {pilotCase.bids}% of matched
            requests. Revenue is before Media.net’s rate.
          </p>
        </div>
      </div>
      <div className="card mt-5">
        <h3>Before a slot can carry this deal</h3>
        <div className="checks">
          {[
            ["Topic matches", "The section label equals the deal topic."],
            ["Label approved", "A person has accepted the current label."],
            ["Not negative", "The text does not advise against the product."],
            ["Page is safe", "No exclusion applies anywhere on the page."],
          ].map(([a, b]) => (
            <div className="note" key={a}>
              <b>{a}</b>
              <p>{b}</p>
            </div>
          ))}
        </div>
        <Fold title={"Where it could run · " + list.length + " audited guides"}>
          {list.map((g) => (
            <div className="note" key={g.url}>
              <b>
                {g.name} · {g.hits.length} of {g.headings.length} sections
              </b>
              <p>{g.hits.map(([h]) => h).join(" · ")}</p>
            </div>
          ))}
        </Fold>
        <Fold title="Technical details · deal object">
          <pre>
            {JSON.stringify(
              {
                pmp: {
                  private_auction: 0,
                  deals: [
                    {
                      id: buyers[id].id,
                      bidfloor: deal.floor,
                      bidfloorcur: "INR",
                      at: 1,
                    },
                  ],
                },
              },
              null,
              2,
            )}
          </pre>
        </Fold>
      </div>
    </>
  );
}
