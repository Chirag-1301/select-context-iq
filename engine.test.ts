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
test("CPC and CPM", () => {
  assert.equal(value("CPC", 20, 0.005), 100);
  assert.equal(value("CPM", 12, 0.005), 12);
});
test("offline custom content", () => {
  assert.equal(classify(examples[0]).page.category, "Travel");
  assert.equal(profile("Unknown").topics.length, 0);
});

import { accident, reviseGuide, type Article } from "./data";
import { examples as labelled, findLabel } from "./labels";
import { buyerPreview, measure } from "./buyer";
import { auditSummary, guides, share } from "./audit";
import { labelCheck, testBudget } from "./app/Evidence";
import {
  buyers,
  costCap,
  dealTerms,
  defaultDeals,
  defaultMarket,
  economics,
  experiment,
  groups,
  pilot,
  pilotCases,
  passRate,
  sampleProof,
  sampleRPM,
  summarize,
  type Market,
} from "./engine";
import {
  editArticle,
  recover,
  reset,
  setDeal,
  startTour,
  endTour,
  tune,
  useStore,
  visit,
} from "./app/store";
const at = (change: Partial<Market> = {}): Market => ({
  ...defaultMarket,
  ...change,
});
const allOn = Object.fromEntries(
  Object.entries(defaultDeals).map(([k, d]) => [k, { ...d, on: true }]),
);
function pairs(a: Article, market = at(), fault = 0, bids = {}) {
  const c = new Map([[a.url, classify(a)]]);
  return a.sections.map((_, i) => ({
    page: decide(a, i, false, c, fault, bids, false, market),
    hybrid: decide(a, i, true, c, fault, bids, false, market),
  }));
}
const brands = (ps: ReturnType<typeof pairs>) =>
  ps.map((p) => p.hybrid.winner?.brand);
const typed = (text: string) => reviseGuide(guide, guide.title, "Notes", text);
const everyArticle = [
  ...articles,
  ...examples,
  accident,
  ...labelled.map(([, h, x]) => reviseGuide(guide, guide.title, h, x)),
  typed("Plant tomatoes in May."),
];

test("pilot default: one live deal changes one slot at its floor", () => {
  const ps = pairs(guide);
  assert.deepEqual(brands(ps), ["Nike", "Garmin", "Nike"]);
  assert.equal(ps[1].hybrid.winner!.expected, 118);
  assert.equal(economics(ps).to?.toFixed(2), "112.67");
  assert.equal(economics(ps).change?.toFixed(2), "2.42");
});
test("a buyer pays the floor, never its full value, and declines what it cannot afford", () => {
  for (const uplift of [13, 20, 40])
    assert.equal(pairs(guide, at({ uplift }))[1].hybrid.winner!.expected, 118);
  for (const uplift of [0, 5, 12]) {
    const d = pairs(guide, at({ uplift }))[1].hybrid;
    assert.equal(d.winner?.brand, "Nike");
    assert.match(d.reason, /below the ₹118 floor/);
  }
  const low = at({ deals: { ...defaultDeals, 1: { on: true, floor: 108 } } });
  assert.match(pairs(guide, low)[1].hybrid.reason, /does not beat/);
});
test("deal terms quoted in the deck", () => {
  const t = dealTerms(1, 118, 20);
  assert.deepEqual(
    [t.open, t.worth, t.needed, t.costPerSale].map((n) => +n.toFixed(1)),
    [105, 126, 12.4, 655.6],
  );
  // Below the 12.4% pass mark the buyer would pay more than its target.
  assert.ok(dealTerms(1, 118, 12).costPerSale > 700);
  assert.ok(dealTerms(1, 118, 13).costPerSale < 700);
  for (const id of [0, 1, 2, 3])
    assert.equal(
      +(buyers[id].cpa * buyers[id].cvr).toFixed(2),
      [22, 21, 20, 25][id],
    );
});
test("hybrid never loses a fill or earns less, whatever fails", () => {
  for (const a of everyArticle)
    for (const deals of [defaultDeals, allOn])
      for (const uplift of [0, 20, 40])
        for (const mode of [0, 1, 2, 3])
          for (const fault of [0, 1, 2, 3, 4, 5])
            for (const { page, hybrid } of pairs(
              a,
              at({ uplift, mode, deals }),
              fault,
            )) {
              assert.ok(!page.winner || hybrid.winner);
              assert.ok(
                (hybrid.winner?.expected ?? 0) >= (page.winner?.expected ?? 0),
              );
            }
});
test("missing, stale, unmapped or late labels drop the deal and keep every slot", () => {
  for (const fault of [1, 2, 3, 4]) {
    const ps = pairs(guide, at(), fault);
    assert.deepEqual(brands(ps), ["Nike", "Nike", "Nike"]);
    assert.ok(ps.every((p) => !p.hybrid.viaDeal && p.hybrid.mappingFailure));
  }
  for (const p of pairs(guide, at(), 5)) {
    assert.equal(p.page.winner, undefined);
    assert.equal(p.hybrid.winner, undefined);
  }
});
test("no deal runs on an unapproved label", () => {
  const text = "A GPS watch tracks your pace.";
  const draft = pairs(typed(text))[1].hybrid;
  assert.equal(draft.local?.approved, false);
  assert.match(draft.reason, /Label not approved/);
  const reviewed = reviseGuide(guide, guide.title, "Notes", text, {
    product: 1,
    intent: "Product research",
    why: "ok",
    by: "Reviewed label",
  });
  assert.equal(pairs(reviewed)[1].hybrid.winner?.brand, "Garmin");
  const [, h, x] = labelled[0];
  assert.equal(findLabel(h, x.replace("buzzes", "vibrates")), undefined);
});
test("safety: harm to people is flagged, broken gadgets are not", () => {
  for (const x of [
    "Two runners passed away on this course last year.",
    "A runner was paralysed after a fall here.",
    "Three athletes never made it home.",
    "Two runners lost their lives at kilometre 30.",
    "He died near the finish line.",
    "A spectator suffered a fatal heart attack.",
  ])
    assert.ok(profile(x).safety.includes("Severe coverage"), x);
  for (const x of [
    "A watch that dies at kilometre 35 is useless.",
    "A dead battery is the most common GPS watch complaint.",
    "Try a few dead lifts and an easy pace.",
    "A runner says her watch died twice.",
    "Meet the registration deadline.",
  ])
    assert.deepEqual(profile(x).safety, [], x);
  for (const x of [
    "Skip the GPS watch. Your phone does the same job.",
    "I returned my GPS watch. Save your money.",
    "Do not buy a GPS watch.",
  ])
    assert.equal(profile(x).negative, true, x);
});
test("page exclusions stop a deal and keep other demand", () => {
  const ps = pairs(incident, at({ deals: allOn }));
  assert.deepEqual(brands(ps), ["Haven", "Haven", "Haven"]);
  assert.match(ps[0].hybrid.reason, /Aero North’s deal is withheld/);
  for (const p of pairs(accident, at({ uplift: 40, deals: allOn })))
    assert.equal(p.hybrid.winner, undefined);
});
test("simulator and buyer view name the same winner and price", () => {
  for (const a of everyArticle)
    for (const mode of [0, 1, 2, 3])
      for (const { hybrid } of pairs(a, at({ mode, deals: allOn }))) {
        const b = buyerPreview(a, hybrid, at({ mode, deals: allOn }));
        assert.equal(b.event.win, hybrid.viaDeal);
        if (hybrid.viaDeal) {
          assert.equal(
            b.response.seatbid[0].bid[0].price,
            hybrid.winner!.expected,
          );
          assert.match(JSON.stringify(b.request), /"bidfloor":/);
        }
        if (mode === 1 || mode === 2)
          assert.ok(!JSON.stringify(b.request).includes("DEMO"));
      }
});
test("value model", () => {
  const row = (k: string) => {
    const p = pilot(pilotCases[k]);
    return [p.gain, p.lift, p.income, p.cost, p.net].map((n) => +n.toFixed(2));
  };
  assert.deepEqual(row("One deal"), [604.8, 0.61, 90.72, 73.33, 17.39]);
  assert.deepEqual(row("Three deals"), [1117.8, 1.13, 167.67, 73.33, 94.34]);
  assert.equal(
    Math.round(pilot(pilotCases["Three deals at ₹300 CPM"]).net),
    384,
  );
  const three = pilotCases["Three deals"];
  const even = pilot(three).breakEvenCPM!;
  assert.equal(Math.round(even), 48);
  assert.ok(Math.abs(pilot({ ...three, cpm: even }).net) < 1e-9);
  const one = pilot(pilotCases["One deal"]);
  assert.equal(one.needed!.toFixed(1), "5.9");
  assert.equal(Math.round(one.spend), 8316);
  // ₹118 clears the break-even. ₹117 is the lowest whole-rupee floor that does.
  for (const [floor, pays] of [
    [118, true],
    [117, true],
    [116, false],
  ] as [number, boolean][])
    assert.equal(
      pilot(
        pilotCases["One deal"],
        at({ deals: { ...defaultDeals, 1: { on: true, floor } } }),
      ).net > 0,
      pays,
    );
  const none = pilot(pilotCases["One deal"], at({ uplift: 10 }));
  assert.equal(none.gain, 0);
  assert.equal(Math.round(none.net), -73);
});
test("a brand that already wins a slot gets no deal there", () => {
  const ps = pairs(guide, at({ deals: allOn }));
  assert.deepEqual(brands(ps), ["Nike", "Garmin", "Gatorade"]);
  assert.equal(ps[0].hybrid.winner!.expected, 110);
  assert.match(ps[0].hybrid.reason, /already wins this slot/);
});
test("buyer test size, reliability and budget quoted in the deck", () => {
  const mark = 118 / 105 - 1;
  assert.equal(Math.ceil(sampleProof(mark) / 100) * 100, 2100);
  assert.deepEqual(
    [0.2, mark, 0.05, 0].map((u) => Math.round(passRate(u, 2100, mark) * 100)),
    [90, 50, 10, 1],
  );
  assert.equal(Math.round(sampleRPM((0.6 * 8) / 110) / 1000), 56);
  const paid = (who: string) =>
    testBudget.filter((x) => x[3] === who).reduce((s, x) => s + x[1], 0);
  assert.deepEqual([paid("Buyer"), paid("Media.net")], [184800, costCap]);
});
test("an approved label survives a day and lapses after 180", () => {
  const day = 86400000;
  const seen = (age: number) =>
    decide(
      guide,
      1,
      true,
      new Map([[guide.url, classify(guide, 0.35, Date.now() - age * day)]]),
    ).status;
  assert.deepEqual([seen(1), seen(179), seen(181)], ["Hit", "Hit", "Stale"]);
});
test("audit shares used by the model match the headings", () => {
  const s = auditSummary();
  assert.deepEqual(
    [guides.length, s.indian, s.sections, s.medianTopics],
    [14, 4, 133, 5],
  );
  const three = pilotCases["Three deals"];
  assert.deepEqual(
    ["Watches", "Hydration and nutrition", "Recovery"].map((x) =>
      Math.round(share([x])),
    ),
    [three.watch, three.hydration, three.recovery],
  );
  assert.deepEqual(labelCheck, { total: 61, found: 27 });
});
test("rollout decisions follow contribution and guardrails", () => {
  const run = (k: string, e = {}, situation = 0) => {
    const p = pilot(pilotCases[k]);
    const [c, x] = groups(
      p.average,
      p.cost / 1000,
      situation,
      pilotCases[k].cpm,
    );
    return experiment(1e6, c, x, { contribution: p.net, ...e }).decision;
  };
  assert.match(run("One deal"), /Worth a revenue test/);
  assert.match(run("One deal", { contribution: -1 }), /Test only/);
  assert.match(run("Three deals"), /Worth a revenue test/);
  assert.match(run("Three deals at ₹300 CPM"), /Worth a revenue test/);
  assert.match(run("Three deals at ₹300 CPM", {}, 1), /Hold/);
  assert.match(run("Three deals at ₹300 CPM", {}, 2), /Roll back/);
  assert.equal(
    run("Three deals at ₹300 CPM", { lower95: 1, cpaRise: 0 }),
    "Expand",
  );
  assert.match(
    run("Three deals at ₹300 CPM", { lower95: 1, cpaRise: 0.1 }),
    /Pause/,
  );
});
test("one uplift and one floor drive every page", () => {
  reset();
  const rpm = () => useStore.getState().values[1][2];
  const start = rpm();
  tune({ market: { uplift: 0 } });
  assert.equal(rpm(), 110);
  tune({ market: { uplift: 20 } });
  assert.equal(rpm(), start);
  setDeal(1, { floor: 124 });
  assert.ok(rpm() > start);
  setDeal(1, { on: false });
  assert.equal(rpm(), 110);
  reset();
});
test("an article edit drops the deal, keeps the slot, and recovers", () => {
  reset();
  editArticle();
  assert.deepEqual(
    useStore.getState().logs.map((l) => [l.strategy, l.winner]),
    [
      ["Page-level", "Nike"],
      ["Hybrid", "Nike"],
    ],
  );
  reset();
  tune({ market: { uplift: 33 } });
  startTour();
  for (let i = 1; i <= 4; i++) visit(i);
  recover();
  assert.equal(useStore.getState().logs.at(-1)!.winner, "Garmin");
  visit(5);
  visit(6);
  visit(7);
  assert.equal(useStore.getState().market.uplift, 0);
  endTour();
  assert.equal(useStore.getState().market.uplift, 33);
  reset();
});
test("summary and reachable share", () => {
  assert.deepEqual(summarize(pairs(guide)), {
    switches: 1,
    lost: 0,
    gained: 0,
    pageFilled: 3,
    hybridFilled: 3,
  });
  const ps = pairs(guide);
  const e = buyerPreview(guide, ps[1].hybrid, at(), "1").event;
  const miss = buyerPreview(guide, ps[0].hybrid, at(), "2").event;
  assert.deepEqual(measure([e, e, miss]), {
    requests: 2,
    reachable: 1,
    share: 50,
    bids: 1,
    wins: 1,
  });
});
