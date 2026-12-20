import { payloads, type Decision } from "./engine";
import type { Article } from "./data";
export const dealId = "GPS-DEMO-01";
export const buyerModes = [
  "Open exchange",
  "SELECT deal",
  "Incompatible buyer",
  "Deal no-bid",
];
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
// Independent CPM bids, with the open pool still eligible when a deal is offered.
export function buyerPreview(
  a: Article,
  d: Decision,
  ordinary: Decision,
  mode: number,
  price: number,
  id = "preview",
) {
  const base = payloads(a, d, false)[2] as {
    imp: { id: string; tagid: string }[];
  };
  const match =
    d.section.key === "marathon-1" &&
    d.source === "Section" &&
    !!d.local?.terms[1]?.includes("gps") &&
    d.list.some((c) => c.id === 1 && c.reason === "Eligible");
  const reason = !d.page
    ? "Unverified safety"
    : d.page.safety.length
      ? "Page safety exclusion"
      : !match
        ? "No eligible GPS mapping"
        : mode === 0
          ? "Open exchange only"
          : mode === 2
            ? "Incompatible buyer"
            : "Eligible";
  const reachable = reason === "Eligible";
  const request = {
    ...base,
    id,
    imp: base.imp.map((imp) =>
      reachable
        ? { ...imp, pmp: { private_auction: 0, deals: [{ id: dealId }] } }
        : imp,
    ),
  };
  const bid = reachable && mode !== 3 && price > 0;
  const open = ordinary.winner ? 110 : 0;
  const win = bid && price > open;
  const response = {
    id,
    seatbid: bid
      ? [
          {
            seat: "sample-dsp",
            bid: [
              { id: "bid-1", impid: base.imp[0].id, dealid: dealId, price },
            ],
          },
        ]
      : [],
    cur: "INR",
  };
  return {
    request: { ...request, cur: ["INR"] },
    response,
    reason,
    open,
    event: { id, reachable, bid, win },
    result: win ? "Deal wins" : open ? "Open bid wins" : "No fill",
  };
}
