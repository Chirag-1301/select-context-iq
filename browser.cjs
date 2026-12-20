require("node:fs").mkdirSync("screenshots", { recursive: true });
const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({ reducedMotion: "reduce" });
    p.setDefaultTimeout(6000);
    const errors = [];
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("pageerror", (e) => errors.push(e.message));
    const url = process.env.BASE_URL || "http://localhost:3000";
    const click = (name) => p.getByText(name, { exact: true }).first().click();
    const shot = async (name) => {
      await p.waitForTimeout(500);
      await p.screenshot({
        fullPage: true,
        path: "screenshots/" + name + ".png",
      });
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        name,
      );
      console.log(name);
    };
    await p.goto(url, { timeout: 60000 });
    const first = async () => {
      await p.locator(".guide").waitFor();
      assert.equal(await p.locator(".guide").count(), 1);
      assert.equal(
        await p.locator("#guideTitle").innerText(),
        "Hybrid contextual targeting",
      );
    };
    await first();
    const icon = await p
      .locator('link[rel="icon"]')
      .last()
      .getAttribute("href");
    assert.ok((await p.request.get(new URL(icon, url).href)).ok());
    await click("Skip");
    const noTour = async () => {
      await p.waitForTimeout(450);
      assert.equal(await p.locator(".guide,.invitation").count(), 0);
    };
    await p.reload();
    await first();
    await click("Skip");
    await noTour();
    assert.deepEqual(
      await p
        .locator(".paragraph")
        .evaluateAll((nodes) =>
          nodes.map(
            (node) =>
              node.querySelectorAll(".articleLines i, .inlineLine").length,
          ),
        ),
      [6, 6, 6, 6, 6, 6],
    );
    const row = (i) => p.locator(".placement").nth(i);
    const winners = async (pair, index = 0) =>
      assert.deepEqual(
        await row(index)
          .locator(".banner .ad")
          .evaluateAll((els) =>
            els.map((el) => el.querySelector("b")?.textContent ?? null),
          ),
        pair,
      );
    assert.equal(await p.locator(".placement").count(), 3);
    assert.equal(await p.locator(".slots").count(), 0);
    await winners(["Nike", "Garmin"], 1);
    await p.waitForTimeout(500);
    for (const [width, height] of [
      [390, 844],
      [768, 1024],
      [1280, 800],
      [1366, 768],
      [1920, 1080],
      [1440, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await shot(width + "x" + height);
      for (let i = 0; i < 3; i++) {
        const texts = await row(i).locator(".paragraph p").allTextContents();
        assert.equal(texts[0], texts[1]);
        const aligned = await row(i)
          .locator(".paragraphText")
          .evaluateAll((spans) =>
            spans.every((span) => {
              const range = document.createRange();
              range.setStart(span, 0);
              range.setEndBefore(span.querySelector(".inlineLine"));
              const last = Array.from(range.getClientRects())
                .filter((r) => r.height > 5 && r.width > 0)
                .at(-1);
              const line = span
                .querySelector(".inlineLine")
                .getBoundingClientRect();
              return (
                line.width > 12 &&
                line.left > last.right &&
                line.y + line.height / 2 >= last.top &&
                line.y + line.height / 2 <= last.bottom
              );
            }),
          );
        assert.ok(
          aligned,
          "First simulated line follows the final word at " +
            width +
            "px in section " +
            i,
        );
        const ads = await row(i)
          .locator(".ad")
          .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().y));
        if (width >= 768) assert.ok(Math.abs(ads[0] - ads[1]) < 1);
      }
      const info = row(1).locator(".infoWrap button");
      await info.click();
      const box = await p.locator(".metricBox").boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= width);
      await p.keyboard.press("Escape");
      await p.mouse.move(0, 0);
      await p.evaluate(() => scrollTo(0, 0));
    }
    await winners(["Nike", "Nike"]);
    await winners(["Nike", "Gatorade"], 2);
    const info = row(1).locator(".infoWrap button");
    await info.hover();
    await p.locator(".metricBox").waitFor();
    await shot("hybrid");
    await p.mouse.move(0, 0);
    await info.focus();
    await p.keyboard.press("Enter");
    await p.locator(".metricBox").waitFor();
    await p.keyboard.press("Escape");
    await row(1).getByText("Decision details").click();
    await p.getByText(/Auction score 73.*0.50%/).waitFor();
    await p.getByText(/Auction score 100.*0.50%/).waitFor();
    await p
      .locator(".pricing")
      .getByText(/0.524%/)
      .waitFor();
    await click("Campaign relevance comparison");
    await p.keyboard.press("Escape");
    await click("Shared cache inspector");
    await click("Simulate article edit");
    await winners([null, null], 1);
    await row(1).getByText("Decision details").click();
    await click("Auction log · 2 simulated requests");
    await p.keyboard.press("Escape");
    await p
      .getByText(
        /Page-level · 0 of 3 slots filled.*Hybrid · 0 of 3 slots filled/,
      )
      .waitFor();
    await click("Simulate background classification");
    const status = async (text) =>
      p.locator(".cachePanel").getByText(text).waitFor();
    await status(/Cache now · v2 ready/);
    await status(/Last request · v2 Stale/);
    await click("Simulate next ad request");
    await status(/Last request · v2 Hit/);
    await winners(["Nike", "Garmin"], 1);
    await click("Take a tour");
    await click("Skip");
    await noTour();
    await row(1).getByText("Decision details").click();
    await click("Auction log · 4 simulated requests");
    assert.equal(await p.locator(".eventPair .note").count(), 4);
    await p.keyboard.press("Escape");
    const fallback = p.getByLabel("Test fallback");
    if (!(await fallback.isVisible())) await click("Shared cache inspector");
    for (const v of ["3", "4"]) {
      await fallback.selectOption(v);
      await winners(["Nike", "Nike"], 1);
      await status(/Verified page fallback/);
    }
    await click("Single-topic article");
    await winners(["Nike", "Nike"]);
    await click("Brand safety");
    await winners(["Haven", null]);
    await p.getByText(/0 advertiser switches · 1 lost fill/).waitFor();
    await click("Reset demo");
    await noTour();
    await winners(["Nike", "Garmin"], 1);
    await row(2).getByText("Decision details").click();
    await click("Integration details · Page-level");
    await p.getByText("Run pipeline").waitFor({ timeout: 30000 });
    assert.equal(
      await p.getByLabel("Placement", { exact: true }).inputValue(),
      "2",
    );
    await click("Ad Server Integration");
    await shot("integration");
    await click("Hybrid targeting");
    const path = p.getByLabel("Buyer path");
    await path.selectOption("1");
    await p
      .locator(".buyer")
      .getByText(/No eligible GPS mapping/)
      .waitFor();
    await p.getByLabel("Placement", { exact: true }).selectOption("1");
    await click("Technical details · Buyer request and DSP response");
    assert.ok(
      (await p.locator(".buyer pre").allTextContents()).every((x) =>
        x.includes("GPS-DEMO-01"),
      ),
    );
    await click("Log one slot request");
    await path.selectOption("3");
    await p.locator(".buyer").getByText("Open bid wins").waitFor();
    await path.selectOption("2");
    assert.ok(
      !(await p.locator(".buyer pre").first().innerText()).includes(
        "GPS-DEMO-01",
      ),
    );
    await path.selectOption("1");
    await p.getByLabel(/Illustrative DSP bid/).fill("120");
    await p.locator(".buyer").getByText("Deal wins", { exact: true }).waitFor();
    await click("Log one slot request");
    await p.getByText(/2 deal bids · 1 deal wins/).waitFor();
    await click("Technical details · Buyer request and DSP response");

    await click("Targeting Logic");
    await p.locator(".compare input").first().fill("200");

    assert.equal(await p.locator(".compare input").first().inputValue(), "200");
    await click("Recalculate auction");
    await click("Take a tour");
    await click("Next");
    await p.keyboard.press("ArrowLeft");
    await p.getByText("Hybrid contextual targeting", { exact: true }).waitFor();
    await p.keyboard.press("Escape");
    await noTour();
    assert.match(await p.locator(".compare input").first().inputValue(), /200/);
    await click("Reset bids");
    const gator = p
      .locator(".compare .note")
      .filter({ hasText: "Gatorade" })
      .locator("input");
    await gator.fill("21");
    await click("Recalculate auction");
    await click("Simulator");
    await p
      .locator(".average")
      .getByText(/106.67.*−3.03%/)
      .waitFor();
    await row(1)
      .getByText(/−4.55%/)
      .waitFor();
    await click("Take a tour");
    await p
      .locator(".guide p")
      .getByText(/−3.03%.*−4.55%/)
      .waitFor();
    await click("Skip");
    await row(1).getByText("Decision details").click();
    await p
      .locator(".pricing")
      .getByText(/−4.55%/)
      .waitFor();
    await p.keyboard.press("Escape");
    await click("Reset demo");
    await click("Test your own section");
    await click("Paraphrase");
    await p.getByLabel("Compare local embeddings").check();
    await p.getByText(/Fitness wearables · top cosine/).waitFor();
    await click("Unrelated");
    await p.getByText(/Abstain · weak/).waitFor();
    await click("Safety exclusion");
    await p
      .locator(".previewResult")
      .getByText(/No fill → No fill/)
      .waitFor();
    await p.getByLabel("Section text").fill("A climbing wall in a museum.");
    await click("Apply section");
    await winners(["Nike", null], 1);
    await click("Take a tour");
    await click("Skip");
    await winners(["Nike", null], 1);
    await click("Reset demo");
    await click("Performance");
    await p
      .getByText("Promising. Run a controlled test.")
      .waitFor({ timeout: 30000 });
    await shot("performance");
    await click("Neutral");
    await p.getByText("₹90 → ₹90").waitFor();
    await click("Low fill");
    await p
      .getByText("Hold. Fewer filled slots outweigh higher eCPM.")
      .waitFor();
    await p.getByText(/₹90 → ₹85.80/).waitFor();
    await click("Safety or latency deterioration");
    await p.getByText("Roll back to page-level targeting").waitFor();
    await click("Illustrative upside");
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("performance-mobile");
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.getByText(/Configure assumptions/).click();
    const price = p.getByRole("textbox", { name: "Publisher eCPM" }).last();
    await p.getByText(/Stress test · Cache/).click();
    await p.getByText(/88.14% total paid fill/).waitFor();
    await price.fill("90");
    await p
      .getByText(
        "Fill must rise by 10 percentage points to 100% to match the control.",
      )
      .waitFor();
    await click("Take a tour");
    await p.locator(".guide").waitFor();
    await click("Skip");
    await p.getByText(/Fill must rise by 10/).waitFor();
    await click("Illustrative upside");
    const slider = p.getByRole("slider");
    await slider.fill("85");
    await p.getByText(/₹90 → ₹93.50/).waitFor();
    await p.getByText(/Hold. Fill fell/).waitFor();
    await slider.fill("88");
    await p.getByText(/RPM .*7.56%.*20,000 fewer/).waitFor();
    await slider.fill("89");
    await p.getByText(/₹90 → ₹97.90/).waitFor();
    await click("Take a tour");
    for (let i = 0; i < 5; i++) await click("Next");
    await click("Finish");
    await p.getByText(/₹90 → ₹97.90/).waitFor();
    assert.ok(
      await p
        .getByRole("textbox", { name: "Publisher eCPM" })
        .last()
        .isVisible(),
    );
    await click("Simulator");
    await noTour();
    await click("Reset demo");
    await row(1).getByText("Decision details").click();
    await click("Auction log · 0 simulated requests");
    await p.keyboard.press("Escape");
    await p.goto(url + "/how-it-works/");
    await first();
    await click("Skip");
    await p.getByText("Run pipeline").waitFor();
    assert.equal(
      await p.getByLabel("Placement", { exact: true }).inputValue(),
      "1",
    );
    await p.goto(url + "/methodology/");
    await p.waitForURL(url + "/");
    await first();
    await click("Skip");
    await noTour();
    const tourWalk = async (width, height) => {
      await p.setViewportSize({ width, height });
      await p.goto(url + "/?tour=1");
      await first();
      assert.ok(!p.url().includes("tour="));
      const take = async (id, pattern) => {
        const spot = p.locator(".illuminated");
        await spot.waitFor();
        await p.waitForTimeout(560);
        const txt = await spot.innerText();
        console.log(id, txt.slice(0, 90));
        await p.screenshot({
          path: "screenshots/tour-" + width + "-" + id + ".png",
        });
        assert.match(txt, pattern);
        const a = await spot.boundingBox(),
          b = await p.locator(".guide").boundingBox();
        assert.ok(
          a.y >= 0 &&
            a.y + a.height < b.y &&
            b.y + b.height <= height &&
            a.x >= 0 &&
            a.x + a.width <= width,
        );
        assert.ok(
          await p.evaluate(
            () =>
              document
                .querySelector(".guide")
                .contains(document.activeElement) &&
              [...document.querySelectorAll(".illuminated,.guide")].every(
                (x) =>
                  x.scrollHeight <= x.clientHeight + 1 &&
                  x.scrollWidth <= x.clientWidth + 1,
              ),
          ),
        );
      };
      const checks = [
        /Nike[\s\S]*Garmin/i,
        /40.*30.*20.*10[\s\S]*45\/100/,
        /Aero North.*disruption/i,
        /v1 Hit/,
        /Rejected v1 mapping/,
        /Hybrid · No fill[\s\S]*Page-level · No fill/,
      ];
      for (let i = 0; i < 6; i++) {
        assert.ok(
          (await p.locator(".guide").innerText())
            .toLowerCase()
            .includes("feature " + (i + 1) + " of 6"),
        );
        await take(i + 1, checks[i]);
        if (i === 4) {
          await click("Show recovery");
          await take("recovery", /v2 Hit/);
        }
        if (i === 5) {
          const log = await p.locator(".eventPair").innerText();
          await click("Back");
          await click("Show recovery");
          await click("Next");
          assert.equal(await p.locator(".eventPair").innerText(), log);
        }
        await click(i === 5 ? "Compare scenarios" : "Next");
      }
      await take("base", /₹90 → ₹99/);
      await click("Show low fill");
      await take("low", /₹90 → ₹85.80[\s\S]*Hold/);
      await click(
        width === 390 ? "Return to simulator" : "Explore assumptions",
      );
      await p.locator(".guide").waitFor({ state: "hidden" });
      await p.waitForURL(width === 390 ? url + "/" : url + "/performance/");
    };
    await tourWalk(1440, 900);
    await tourWalk(390, 844);

    await p.reload();
    await first();
    await p.keyboard.press("Escape");
    await noTour();
    await p.goto(url + "/performance/");
    await first();
    await click("Skip");
    await p.locator(".outcome").waitFor();
    await p.getByLabel("Menu").click();
    await click("Take a tour");
    await first();
    for (let i = 0; i < 5; i++) await click("Next");
    await click("Finish");
    await noTour();
    await p.reload();
    await first();
    await click("Skip");
    await p.setViewportSize({ width: 1440, height: 900 });
    await click("Simulator");
    await noTour();
    await p.goBack();
    await noTour();
    await p.goto(url + "/simulator/");
    await first();
    await click("Skip");
    await noTour();
    await p.setViewportSize({ width: 1440, height: 900 });
    await p.mouse.move(0, 0);
    await p.evaluate(() => {
      window.scrollTo(0, 0);
      document.activeElement.blur();
    });
    await p.waitForTimeout(600);
    const firstSlot = await row(0).boundingBox();
    await p.screenshot({
      path: "screenshots/slide-1.png",
      clip: {
        x: 0,
        y: 0,
        width: 1440,
        height: Math.ceil(firstSlot.y + firstSlot.height + 10),
      },
      fullPage: true,
    });
    await row(1).screenshot({ path: "screenshots/slide-3.png" });
    await row(1).getByText("Decision details").click();
    await p.setViewportSize({ width: 1440, height: 1170 });
    await p.locator("dialog").evaluate((el) => (el.scrollTop = 0));
    await p.locator("dialog").screenshot({ path: "screenshots/slide-5.png" });
    await click("Integration details · Hybrid");
    await path.selectOption("1");
    await p
      .locator(".buyer")
      .screenshot({ path: "screenshots/slide-5-buyer.png" });
    assert.deepEqual(errors, []);
    const offline = await b.newPage({ viewport: { width: 390, height: 844 } });
    offline.setDefaultTimeout(6000);
    const sent = [];
    offline.on("request", (r) => {
      if (
        new URL(r.url()).origin !== new URL(url).origin ||
        r.url().includes("PrivateText") ||
        r.postData()
      )
        sent.push(r.url());
    });
    await offline.route("**/lsa.json", (r) =>
      r.fulfill({ status: 404, body: "missing" }),
    );
    await offline.goto(url);
    const act = (text) =>
      offline.getByText(text, { exact: true }).first().click();
    await act("Skip");
    await act("Test your own section");
    await offline.getByLabel("Section text").fill("PrivateText about clay.");
    await offline.getByLabel("Compare local embeddings").check();
    await offline.getByText(/Model unavailable/).waitFor();
    await act("Apply section");
    await offline.getByText(/Reading tip/).waitFor();
    await offline
      .locator(".placement")
      .nth(1)
      .getByText("Decision details")
      .click();
    await act("Integration details · Hybrid");
    await offline.getByLabel("Buyer path").selectOption("1");
    await offline
      .locator(".buyer")
      .getByText(/No eligible GPS mapping/)
      .waitFor();
    assert.ok(
      await offline.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.deepEqual(sent, []);
    console.log("Offline fallback and privacy checks passed");
    await offline.close();
  } finally {
    await b.close();
  }
})();
