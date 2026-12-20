import { buyerModes, buyerPreview, measure, dealId } from "../buyer";
import { set, useDecision } from "./store";
import { Fold } from "./controls";
export default function Buyer() {
  const { a, d, slot, get, buyerMode, dealPrice, events } = useDecision();
  const preview = buyerPreview(
    a,
    d,
    get(slot, false),
    buyerMode,
    dealPrice,
    "pilot-" + (events.length + 1),
  );
  const { event, request, response, open, reason, result } = preview;
  const stats = measure(events);
  return (
    <section className="card my-4 buyer">
      <small>Buyer view · Simulated OpenRTB · Separate CPM auction</small>
      <h2>Fitness wearables beside GPS watch content</h2>
      <p>
        The curator selects this rule for {dealId}. The publisher supplies slot{" "}
        <b>{d.section.key}</b>. The ad server checks the current mapping, page
        safety and buyer compatibility. The DSP chooses whether to bid.
      </p>
      <div className="duo my-3">
        <div>
          <label>
            Buyer path
            <select
              value={buyerMode}
              onChange={(e) => set({ buyerMode: +e.target.value })}
            >
              {buyerModes.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {buyerMode === 1 && (
            <label>
              Illustrative DSP bid · ₹ CPM
              <input
                type="number"
                min="0"
                value={dealPrice}
                onChange={(e) =>
                  set({ dealPrice: Math.max(0, +e.target.value) })
                }
              />
            </label>
          )}
          <p className="my-2">
            Ordinary demand {open ? "₹" + open + " CPM" : "unavailable"} ·{" "}
            {event.reachable ? dealId : reason} ·{" "}
            {event.bid ? "Deal bid ₹" + dealPrice : "No deal bid"}
          </p>
          <b className="link">{result}</b>
          <p>
            Open competition stays active. A higher ordinary bid wins, including
            when the deal receives no bid. Ties favour ordinary demand.
          </p>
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
