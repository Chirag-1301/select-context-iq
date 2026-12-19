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
    await p.locator(".slots button").nth(2).click();
    await p.locator(".switch button").nth(1).click();
    assert.deepEqual(await p.locator(".choiceWinner").allTextContents(), [
      "Nike",
      "Garmin",
    ]);
    await p.getByText("Why Garmin?").waitFor();
    await p.waitForTimeout(650);
    await shot("hybrid");
    await click("View comparison");
    await p.keyboard.press("Escape");
    await click("Single-topic article");
    await p.getByText(/Additional section profiles/).waitFor();
    await click("Brand safety");
    await p.getByText("Why Haven?").waitFor();
    await click("Breaking news");
    await click("Simulate background classification");
    await click("Simulate next ad request");
    await p.getByText("Why Vertex?").waitFor();
    await click("Keyword ambiguity");
    await p.getByText("Why PeakForm?").waitFor();
    await p.locator(".slots button").nth(2).click();
    await click("Review recommendation");
    await click("Approve simulated exception");
    await p.getByText("Why Nike?").waitFor();
    await click("Test your own article");
    await p.locator("dialog select").selectOption("0");
    await click("Analyse article");
    await p.getByText("Why Aero North?").waitFor();
    await click("Reset demo");
    await p.getByText("Why Nike?").waitFor();
    await click("Take a tour");
    await click("Next");
    await click("Next");
    await p.getByText("Why Garmin?").waitFor();
    await p.keyboard.press("Escape");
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
