import test from "node:test";
import assert from "node:assert/strict";
import { article, articles, examples } from "./data";
import { classify, decide, value, metrics, payloads, profile } from "./engine";
const [guide, review, incident, news, hill] = articles;
const cache = new Map(articles.map((a) => [a.url, classify(a)]));
test("single-topic compression", () =>
  assert.equal(Object.keys(classify(review).sections).length, 0));
test("multi-topic profiles", () =>
  assert.equal(Object.keys(classify(guide).sections).length, 3));
test("cold and warm requests", () => {
  assert.equal(decide(news, 0, true, new Map()).status, "Miss");
  assert.equal(decide(news, 0, true, cache).status, "Hit");
});
test("missing mapping", () =>
  assert.equal(decide(guide, 1, true, cache, 3).source, "Page"));
test("fingerprint invalidation", () =>
  assert.equal(decide({ ...guide, hash: 23 }, 0, true, cache).status, "Stale"));
test("timeout", () =>
  assert.equal(decide(guide, 0, true, cache, 4).source, "Page"));
test("CPC and CPM", () => {
  assert.equal(value("CPC", 20, 0.005), 100);
  assert.equal(value("CPM", 12, 0.005), 12);
});
test("experiment", () => {
  assert.deepEqual(metrics(1e6, 90, 0.6, 110), {
    clicks: 5400,
    revenue: 99000,
    impressions: 900000,
    rpm: 99,
  });
  assert.equal(metrics(1e6, 90, 0.5, 100).rpm, 90);
});
test("offline custom content", () => {
  assert.equal(classify(examples[0]).page.category, "Travel");
  assert.equal(profile("Unknown").topics.length, 0);
});
test("outgoing allowlist", () => {
  const d = decide(guide, 1, true, cache);
  for (const approved of [true, false]) {
    const json = JSON.stringify(payloads(guide, d, approved)[2]);
    assert.equal(json.includes("context_iq"), approved);
    assert.ok(!json.includes("Nike") && !json.includes("bid"));
  }
});
test("page-only ranking is independent of slot mapping", () => {
  const altered = classify(guide);
  altered.sections = {};
  const base = decide(guide, 1, false, cache);
  assert.deepEqual(
    decide(guide, 1, false, new Map([[guide.url, altered]])).list,
    base.list,
  );
  assert.equal(base.local, undefined);
});
test("a configurable relevance floor can reject all candidates", () => {
  assert.equal(
    decide(guide, 0, false, cache, 0, {}, false, 90).winner,
    undefined,
  );
});

import { editArticle, logPair, reset, useStore, simulate } from "./app/store";
test("an article edit invalidates both profiles and logs both arms without rendering", () => {
  reset();
  editArticle();
  const s = useStore.getState();
  assert.equal(s.a.version, 2);
  assert.deepEqual(
    s.logs.map((l) => [l.strategy, l.cache, l.delivery]),
    [
      ["Page-level", "Stale", "No fill"],
      ["Hybrid", "Stale", "No fill"],
    ],
  );
  simulate(0);
  logPair();
  assert.deepEqual(
    useStore
      .getState()
      .logs.slice(2)
      .map((l) => l.winner),
    ["Nike", "Garmin"],
  );
  reset();
  assert.equal(useStore.getState().logs.length, 0);
});

import {
  startTour,
  visit,
  recover,
  endTour,
  set,
  classifyCurrent,
  nextRequest,
} from "./app/store";
test("tour reuses edit events and restores the original session", () => {
  reset();
  set({ bids: { 0: 30 }, n: 345, index: 1 });
  logPair();
  const before = useStore.getState();
  startTour();
  for (let i = 1; i <= 4; i++) visit(i);
  const pair = useStore.getState().logs;
  recover();
  visit(5);
  visit(4);
  recover();
  visit(5);
  assert.equal(useStore.getState().logs, pair);
  assert.equal(pair.length, 2);
  visit(6);
  visit(7);
  endTour();
  const restored = useStore.getState();
  assert.equal(restored.logs, before.logs);
  assert.equal(restored.bids, before.bids);
  assert.equal(restored.n, 345);
  reset();
  editArticle();
  classifyCurrent();
  assert.equal(useStore.getState().logs[0].cache, "Stale");
  nextRequest();
  assert.deepEqual(
    useStore.getState().logs.map((x) => x.cache),
    ["Stale", "Stale", "Hit", "Hit"],
  );
  reset();
});

import { accident, reviseGuide } from "./data";
import { examples as labelled, findLabel } from "./labels";
import { buyerPreview, measure } from "./buyer";
import { auditSummary, guides } from "./audit";
import {
  breakEvenUplift,
  cutoff,
  deals,
  economics,
  experiment,
  fillMessage,
  pilot,
  pilotCases,
  sampleRate,
  sampleRPM,
  scenariosRPM,
  summarize,
  type Market,
} from "./engine";
import type { Article } from "./data";
const at = (uplift: number, mode = 0): Market => ({ uplift, mode });
function pairs(a: Article, market = at(20), fault = 0, bids = {}) {
  const c = new Map([[a.url, classify(a)]]);
  return a.sections.map((_, i) => ({
    page: decide(a, i, false, c, fault, bids, false, cutoff, market),
    hybrid: decide(a, i, true, c, fault, bids, false, cutoff, market),
  }));
}
const brands = (ps: ReturnType<typeof pairs>) =>
  ps.map((p) => [p.page.winner?.brand, p.hybrid.winner?.brand]);
const everyArticle = [
  ...articles,
  ...examples,
  accident,
  ...labelled.map(([, h, t]) => reviseGuide(guide, guide.title, h, t)),
  reviseGuide(guide, guide.title, "Garden", "Plant tomatoes in May."),
];

test("base case: deals win the watch and hydration slots", () => {
  const ps = pairs(guide);
  assert.deepEqual(brands(ps), [
    ["Nike", "Nike"],
    ["Nike", "Garmin"],
    ["Nike", "Gatorade"],
  ]);
  assert.deepEqual(
    ps.map((p) => p.hybrid.winner!.expected),
    [110, 126, 120],
  );
  const e = economics(ps);
  assert.equal(
    e.headline,
    "Two placements change. Average expected CPM rises from ₹110 to ₹118.67.",
  );
  assert.equal(e.change?.toFixed(2), "7.88");
});
test("no uplift leaves every slot with its open bid", () => {
  const ps = pairs(guide, at(0));
  assert.deepEqual(summarize(ps), {
    switches: 0,
    lost: 0,
    gained: 0,
    pageFilled: 3,
    hybridFilled: 3,
  });
  assert.equal(economics(ps).to, 110);
  assert.match(ps[1].hybrid.reason, /₹105.*does not beat.*Nike/);
});
test("break-even uplift matches the auction and ties favour the open bid", () => {
  assert.equal(breakEvenUplift(110, 105)?.toFixed(2), "4.76");
  assert.equal(breakEvenUplift(110, 100)?.toFixed(2), "10.00");
  assert.equal(pairs(guide, at(4))[1].hybrid.viaDeal, false);
  assert.equal(pairs(guide, at(5))[1].hybrid.viaDeal, true);
  assert.equal(pairs(guide, at(10))[2].hybrid.viaDeal, false);
  assert.equal(pairs(guide, at(11))[2].hybrid.viaDeal, true);
});
test("hybrid never loses a filled slot or earns less, in any case", () => {
  for (const a of everyArticle)
    for (const uplift of [0, 5, 20, 40])
      for (const mode of [0, 1, 2, 3])
        for (const fault of [0, 1, 2, 3, 4])
          for (const { page, hybrid } of pairs(a, at(uplift, mode), fault)) {
            assert.equal(hybrid.open?.id, page.winner?.id);
            assert.ok(!page.winner || hybrid.winner, a.title);
            assert.ok(
              (hybrid.winner?.expected ?? 0) >= (page.winner?.expected ?? 0),
            );
          }
});
test("simulator and buyer view always name the same winner", () => {
  for (const a of everyArticle)
    for (const mode of [0, 1, 2, 3])
      for (const { hybrid } of pairs(a, at(20, mode))) {
        const b = buyerPreview(a, hybrid, at(20, mode));
        assert.equal(b.event.win, hybrid.viaDeal);
        assert.equal(
          b.result,
          hybrid.viaDeal
            ? "Deal wins"
            : hybrid.open
              ? "Open bid wins"
              : "No fill",
        );
        if (hybrid.viaDeal)
          assert.equal(
            b.response.seatbid[0].bid[0].price,
            hybrid.winner!.expected,
          );
        if (mode === 1 || mode === 2)
          assert.ok(!JSON.stringify(b.request).includes("DEMO"));
      }
});
test("deal inputs reproduce each open bid", () => {
  const list = pairs(guide)[1].page.list;
  for (const c of list)
    if (deals[c.id])
      assert.equal(
        (deals[c.id].cpa * deals[c.id].cvr).toFixed(2),
        c.bid + ".00",
      );
});
test("page safety withholds a matching deal and open demand keeps the slot", () => {
  const ps = pairs(incident);
  assert.deepEqual(brands(ps), [
    ["Haven", "Haven"],
    ["Haven", "Haven"],
    ["Haven", "Haven"],
  ]);
  assert.match(ps[0].hybrid.reason, /Aero North’s deal is withheld.*Flight/);
  for (const p of pairs(accident, at(40)))
    assert.equal(p.hybrid.winner, undefined);
  // A huge bid cannot bypass an exclusion.
  assert.equal(
    pairs(incident, at(40), 0, { 3: 500 })[0].hybrid.winner?.brand,
    "Haven",
  );
});
test("stored labels catch what keywords miss, and stop applying after an edit", () => {
  const [, h, t] = labelled[0];
  assert.equal(profile(h + " " + t).topics.length, 0);
  const a = reviseGuide(guide, guide.title, h, t);
  assert.equal(pairs(a)[1].hybrid.local?.by, "LLM label");
  assert.equal(pairs(a)[1].hybrid.winner?.brand, "Garmin");
  assert.equal(findLabel(h, t + " Edited."), undefined);
  const b = reviseGuide(guide, guide.title, h, t + " Edited.");
  assert.equal(pairs(b)[1].hybrid.local?.by, "Rules");
  assert.equal(pairs(b)[1].hybrid.winner?.brand, "Nike");
});
test("typed text: deaths, negative advice and watch paraphrases", () => {
  const typed = (t: string) =>
    pairs(reviseGuide(guide, guide.title, "Notes", t));
  const deaths = typed(
    "Two runners collapsed and lost their lives at kilometre 30. Their GPS watch data showed spikes.",
  );
  assert.ok(deaths.every((p) => !p.page.winner && !p.hybrid.winner));
  const negative = typed(
    "Do not buy a GPS watch. Leave every gadget at home.",
  )[1];
  assert.equal(negative.hybrid.viaDeal, false);
  assert.match(negative.hybrid.reason, /Negative coverage/);
  assert.equal(
    typed(
      "Pick a wrist device with satellite tracking and long battery life.",
    )[1].hybrid.winner?.brand,
    "Garmin",
  );
});
test("unverified page safety withholds both groups", () => {
  for (const fault of [1, 2])
    for (const p of pairs(guide, at(20), fault)) {
      if (fault === 2) {
        assert.equal(p.page.status, "Stale");
        assert.equal(p.page.winner, undefined);
        assert.equal(p.hybrid.winner, undefined);
      } else assert.equal(p.hybrid.winner, undefined);
    }
});
test("pilot model", () => {
  const b = pilot(pilotCases.Base);
  assert.deepEqual(
    [
      b.won,
      b.gain,
      b.lift,
      b.income,
      b.net,
      b.average,
      b.breakEvenMatched!,
    ].map((n) => +n.toFixed(2)),
    [81000, 1296, 1.31, 194.4, 34.4, 111.44, 12.35],
  );
  assert.equal(pilot(pilotCases.Low).net.toFixed(0), "-151");
  assert.equal(pilot(pilotCases.High).net.toFixed(1), "555.5");
  const none = pilot({ ...pilotCases.Base, uplift: 0 });
  assert.deepEqual(
    [none.gain, none.net, none.breakEvenMatched],
    [0, -160, null],
  );
  // The cost is covered exactly at the break-even share.
  const edge = pilot({ ...pilotCases.Base, matched: b.breakEvenMatched! });
  assert.ok(Math.abs(edge.net) < 1e-9);
});
test("sample sizes quoted in the deck", () => {
  assert.equal(Math.round(sampleRate(0.1, 0.12)), 3838);
  assert.equal(Math.round(sampleRate(0.03, 0.036)), 13911);
  assert.equal(Math.round(sampleRPM(0.05) / 1000), 43);
  assert.equal(Math.round(sampleRPM(0.05 * 0.15) / sampleRPM(0.05)), 44);
});
test("audit summary", () => {
  const s = auditSummary();
  assert.equal(guides.length, 11);
  assert.deepEqual(
    [
      s.sections,
      s.medianTopics,
      Math.round(s.largestShare),
      s.running,
      Math.round(s.watchShare),
    ],
    [106, 8, 29, 4, 15],
  );
});
const [control, base, none, loss, failure] = scenariosRPM;
test("rollout decisions", () => {
  const run = (t: number[], e = {}) => experiment(1e6, control, t, e);
  assert.equal(run(base).decision, "Promising. Run a controlled test.");
  assert.equal(run(base).lift?.toFixed(2), "1.31");
  assert.equal(run(base).breakEven?.toFixed(2), "88.84");
  assert.match(run(none).decision, /Hold/);
  assert.match(run(loss).decision, /Hold. Fewer filled/);
  assert.match(run(failure).decision, /Roll back/);
  const evidence = { lower95: 1, contribution: 0.01, cpaRise: 5 };
  assert.equal(run(base, evidence).decision, "Expand");
  assert.match(run(base, { ...evidence, cpaRise: 5.1 }).decision, /Pause/);
  assert.match(
    run(base, { ...evidence, cpaRise: 6, persistentCPA: true }).decision,
    /Roll back/,
  );
  assert.match(run(base, { ...evidence, lower95: 0 }).decision, /Hold/);
  assert.match(run(base, { ...evidence, contribution: 0 }).decision, /Hold/);
  assert.match(fillMessage(run(base).breakEven, 90), /fall by 1.16/);
});
test("reachable share counts each request once", () => {
  const d = pairs(guide)[1].hybrid;
  const e = buyerPreview(guide, d, at(20), "1").event;
  const miss = buyerPreview(guide, pairs(guide)[0].hybrid, at(20), "2").event;
  assert.deepEqual(measure([e, e, miss]), {
    requests: 2,
    reachable: 1,
    share: 50,
    bids: 1,
    wins: 1,
  });
  assert.equal(measure([]).share, null);
});
