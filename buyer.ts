import { payloads, type Decision, type Market } from "./engine";
import type { Article } from "./data";
export type BuyerEvent = {
  id: string;
  reachable: boolean;
  bid: boolean;
  win: boolean;
};
export function measure(events: BuyerEvent[]) {
  const distinct = Array.from(new Map(events.map((e) => [e.id, e])).values());
  const reachable = distinct.filter((e) => e.reachable).length;
  return {
    requests: distinct.length,
    reachable,
    share: distinct.length ? (reachable / distinct.length) * 100 : null,
    bids: distinct.filter((e) => e.bid).length,
    wins: distinct.filter((e) => e.win).length,
  };
}
// Reads the same decision as the simulator, so both views name one winner.
export function buyerPreview(
  a: Article,
  d: Decision,
  market: Market,
  id = "preview",
) {
  const base = payloads(a, d, false)[2] as {
    imp: { id: string; tagid: string }[];
  };
  const offer = d.offer;
  const withheld = d.list.find(
    (c) => market.deals[c.id]?.on && c.reason !== "Eligible" && c.matched,
  );
  const reason = !d.page
    ? "Unverified safety"
    : !d.local
      ? "No section profile"
      : !offer
        ? withheld
          ? withheld.reason
          : "No deal for this section"
        : market.mode === 1
          ? "Open exchange only"
          : market.mode === 2
            ? "Incompatible buyer"
            : "Eligible";
  const reachable = reason === "Eligible" && !!offer;
  const bid = reachable && market.mode === 0 && d.affordable;
  const request = {
    ...base,
    id,
    imp: base.imp.map((imp) =>
      reachable
        ? {
            ...imp,
            pmp: {
              private_auction: 0,
              deals: [
                {
                  id: offer.dealId,
                  bidfloor: offer.floor,
                  bidfloorcur: "INR",
                  at: 1,
                },
              ],
            },
          }
        : imp,
    ),
    cur: ["INR"],
  };
  const response = {
    id,
    seatbid: bid
      ? [
          {
            seat: "sample-dsp",
            bid: [
              {
                id: "bid-1",
                impid: base.imp[0].id,
                dealid: offer.dealId,
                price: +offer.expected.toFixed(2),
              },
            ],
          },
        ]
      : [],
    cur: "INR",
  };
  return {
    request,
    response,
    reason,
    event: { id, reachable, bid, win: d.viaDeal },
    result: d.viaDeal ? "Deal wins" : d.open ? "Open bid wins" : "No fill",
  };
}
