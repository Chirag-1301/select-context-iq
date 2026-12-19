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
      await p.screenshot({ path: "screenshots/" + name + ".png" });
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
    await p.waitForTimeout(600);
    assert.equal(await p.locator(".tip").count(), 0);
    const winners = async (pair) =>
      assert.deepEqual(
        await p.locator(".result .outcome h3").allTextContents(),
        pair.map((b) => (b ? "Why " + b + "?" : "Existing targeting")),
      );
    await winners(["Nike", "Garmin"]);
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
    }
    const slot = async (i) => p.locator(".slots button").nth(i).click();
    await slot(1);
    await winners(["Nike", "Nike"]);
    await slot(3);
    await winners(["Nike", "Gatorade"]);
    await slot(2);
    await click("Campaign relevance comparison");
    await p.locator(".duo").scrollIntoViewIfNeeded();
    await shot("hybrid");
    await click("Campaign relevance comparison");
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
    await winners(["PeakForm", null]);
    await click("Review recommendation");
    await click("Approve simulated exception");
    await winners(["Nike", "Nike"]);
    await slot(1);
    await winners(["Nike", "PeakForm"]);
    await slot(3);
    await winners(["Nike", "Garmin"]);
    await slot(2);
    await click("Reset exception");
    await winners(["PeakForm", null]);
    await click("Test your own article");
    await p.locator("dialog select").selectOption("0");
    await click("Analyse article");
    await winners(["Aero North", "Aero North"]);
    await slot(2);
    await winners(["Aero North", "Haven"]);
    await click("Reset demo");
    await winners(["Nike", "Garmin"]);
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
    await p.getByText("Expand the pilot").waitFor({ timeout: 30000 });
    await shot("performance");
    await click("Higher relevance but reduced fill rate");
    await p.getByText("Refine targeting thresholds").waitFor();
    await click("Methodology");
    await p.locator("summary").first().click();
    await shot("methodology");
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})();
