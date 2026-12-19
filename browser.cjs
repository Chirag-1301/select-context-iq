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
    await p.locator(".tip").waitFor();
    const icon = await p
      .locator('link[rel="icon"]')
      .last()
      .getAttribute("href");
    assert.ok((await p.request.get(new URL(icon, url).href)).ok());
    await click("Skip tour");
    await p.reload();
    await p.locator(".tip").waitFor();
    await click("Skip tour");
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
    await p.getByText(/Auction score 73.*0.615%/).waitFor();
    await p.getByText(/Auction score 100.*0.725%/).waitFor();
    await click("Campaign relevance comparison");
    await p.keyboard.press("Escape");
    await click("Shared cache inspector");
    await click("Simulate article edit");
    await winners([null, null], 1);
    await row(1).getByText("Decision details").click();
    await click("Auction log · 2 simulated requests");
    await p.keyboard.press("Escape");
    await click("Single-topic article");
    await winners(["Nike", "Nike"]);
    await click("Brand safety");
    await winners(["Haven", "Haven"]);
    await click("Breaking news");
    await winners([null, null]);
    await click("Simulate background classification");
    await click("Simulate next ad request");
    await winners(["Vertex", "Vertex"]);
    await click("Keyword ambiguity");
    await winners(["PeakForm", null], 1);
    await click("Review recommendation");
    await click("Approve simulated exception");
    await winners(["Nike", "Nike"], 1);

    await winners(["Nike", "PeakForm"]);

    await winners(["Nike", "Garmin"], 2);

    await click("Reset exception");
    await winners(["PeakForm", null], 1);
    await click("Test your own article");
    await p.locator("dialog select").selectOption("0");
    await click("Analyse article");
    await winners(["Aero North", "Aero North"]);

    await winners(["Aero North", "Haven"], 1);
    await click("Reset demo");
    await winners(["Nike", "Garmin"], 1);
    await click("Take a tour");
    await click("Next");
    await p.keyboard.press("ArrowLeft");
    await click("Skip tour");
    await click("Take a tour");
    for (let i = 0; i < 4; i++) await click("Next");
    await click("Explore simulator");
    await click("Take a tour");
    await p.keyboard.press("Escape");
    await p.locator(".tip").waitFor({ state: "hidden" });
    await click("How it works");
    await p.getByText("Run pipeline").waitFor({ timeout: 30000 });
    await click("Ad Server Integration");
    await shot("integration");
    await click("Targeting Logic");
    await p.locator("input").first().fill("200");
    await click("Recalculate auction");
    await click("Reset bids");
    await click("Performance");
    await p
      .getByText("Promising. Run a controlled test.")
      .waitFor({ timeout: 30000 });
    await shot("performance");
    await click("Low fill");
    await p
      .getByText("Hold. Fewer filled slots outweigh higher eCPM.")
      .waitFor();
    await p.getByText(/₹90 → ₹85.80/).waitFor();
    await click("Safety or latency deterioration");
    await p.getByText("Roll back to page-level targeting").waitFor();
    await click("Base case");
    await p.setViewportSize({ width: 390, height: 844 });
    await shot("performance-mobile");
    await p.setViewportSize({ width: 1440, height: 900 });
    await click("Methodology");
    await p.locator("summary").first().click();
    await shot("methodology");
    await click("Simulator");
    await p.locator(".tip").waitFor();
    await click("Skip tour");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
