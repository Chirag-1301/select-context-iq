import { buyerPreview, measure } from "../buyer";
import Link from "next/link";
import { buyerModes, dealTerms } from "../engine";
import { set, tune, useDecision } from "./store";
import { Fold, Uplift } from "./controls";
export default function Buyer() {
  const { a, d, market, events } = useDecision();
  const preview = buyerPreview(a, d, market, "pilot-" + (events.length + 1));
  const { event, request, response, reason, result } = preview;
  const stats = measure(events);
  const terms = d.offer && dealTerms(d.offer.id, d.offer.floor, market.uplift);
  return (
    <section className="card my-4 buyer">
      <small>
        Buyer view · Simulated OpenRTB · Same auction as the simulator
      </small>
      <h2>
        {d.offer
          ? d.offer.product + " deal · " + d.offer.dealId
          : "No deal offered for this slot"}
      </h2>
      <p>
        The curator sets the topic and floor price. The publisher supplies slot{" "}
        <b>{d.section.key}</b>. The ad server checks the section label, page
        safety and buyer access. The DSP chooses whether to bid. Page-level
        demand stays in the auction either way.
      </p>
      <div className="duo my-3">
        <div>
          <label>
            Buyer path
            <select
              value={market.mode}
              onChange={(e) => tune({ market: { mode: +e.target.value } })}
            >
              {buyerModes.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <Uplift />
          <p className="my-2">
            Open bid{" "}
            {d.open
              ? d.open.brand + " ₹" + d.open.expected.toFixed(2) + " CPM"
              : "unavailable"}{" "}
            · {reason} ·{" "}
            {event.bid && d.offer
              ? "Deal pays ₹" + d.offer.floor + " CPM"
              : "No deal bid"}
          </p>
          <b className="link">{result}</b>
          {terms && d.offer && (
            <p>
              Why the buyer accepts · It can afford ₹{terms.worth.toFixed(2)}{" "}
              CPM at {market.uplift}% uplift and pays the ₹{d.offer.floor}{" "}
              floor. Cost per sale is ₹{terms.costPerSale.toFixed(0)} against a
              ₹{terms.target} target.{" "}
              <Link href="/deals/">Change the floor</Link>
            </p>
          )}
        </div>
        <div className="note">
          <small>Pilot sample · This session</small>
          <h3>
            Reachable share ·{" "}
            {stats.share === null ? "Unknown" : stats.share.toFixed(2) + "%"}
          </h3>
          <p>
            {stats.reachable} of {stats.requests} requests · {stats.bids} deal
            bids · {stats.wins} deal wins
          </p>
          <p>
            Reachable share = distinct eligible requests with at least one
            compatible active deal ÷ all pilot-eligible requests.
          </p>
          <button
            className="purple mt-3"
            onClick={() => set({ events: [...events, event] })}
          >
            Log one slot request
          </button>
        </div>
      </div>
      <Fold title="Technical details · Buyer request and DSP response">
        <div className="duo">
          <div>
            <b>Outgoing impression</b>
            <pre>{JSON.stringify(request, null, 2)}</pre>
          </div>
          <div>
            <b>Sample deal response</b>
            <pre>{JSON.stringify(response, null, 2)}</pre>
          </div>
        </div>
      </Fold>
    </section>
  );
}
