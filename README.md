# SELECT | Context IQ

[Live prototype](https://select-context-iq.vercel.app/) · [Screenshots](screenshots/)

Independent APM case study for IIM Bangalore. The baseline is illustrative. No affiliation or endorsement by Media.net or featured brands is implied.

## Run

Use Node.js 22.14+ or 24 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:3000. No API keys, accounts, environment files, remote database or exchange are needed. The app uses a local dictionary, memory cache and simulated auctions. Reloading clears the session.

The six-feature tour opens once per visitor, on the simulator only. Links to Integration or Performance open on that page. Use **Take a tour** or /?tour=1 to replay it. Use Back and Next or the arrow keys. Skip and Escape restore the previous view and edits. Finish opens Performance.

The tour uses sample content and the current applied bids. Show recovery classifies the edited article and runs a fresh request. The original pair remains visible on step six, even after going back. Live session data returns on exit. Reset demo clears all simulated events and edits.

Use Marathon guide, Single-topic article or Brand safety. From Decision details, choose Integration details for the desired strategy. A direct visit to /how-it-works/ starts with the marathon GPS slot. /methodology/ redirects to the simulator. The footer contains assumptions and credits.

Scroll through the article to compare the same paragraphs and ads side by side. Each explanation shows the section scores and expected CPM when both campaigns are available. Hover over, focus or tap the info button for context, intent, suitability, targeting score, cache and latency. Open Decision details for both auctions and request previews.

## How the auction works

- **Page-level demand always competes.** The highest eligible open bid wins unless a deal beats it. A section match can only add a deal bid, so a missed match never empties a slot. Tests check this for every article, cache fault and buyer path.
- **A buyer pays more only if matched clicks convert better.** Garmin's open bid is ₹700 target cost per sale × 3.0% conversion = ₹21 per click, or ₹105 CPM at 0.50% CTR. Nike's open bid is ₹110 CPM. Garmin needs more than 4.76% extra conversions to win. The default 20% uplift gives ₹126 CPM and is an assumption. At 0% the open bids win every slot.
- **Labels come from a language model, offline.** labels.ts stores labels written by Claude for the sample sections and four editor examples. They have not been checked by human reviewers. A label applies only while the text is unchanged. Other text uses English keyword rules, which can miss paraphrases and safety risks. The site never calls a model.
- **Page safety overrides relevance.** A risk found in any section restricts the whole page. Advice against a product withholds its deal.
- **The simulator and buyer view share one decision**, so they always name the same winner.

## Pilot model and guide audit

- pilot() in engine.ts models one watch deal across a guide. In the base case it adds ₹1,296 per 10 lakh requests (+1.31%). Media.net keeps ₹194 at an assumed 15% rate and spends ₹160, a net ₹34. Deals must match at least 12.3% of slots to cover the cost.
- audit.ts lists 11 publisher-owned guides found with three searches for multi-product guides and read on 20 December 2026. Some pages came from stored copies. Claude grouped the headings. The sample shows how mixed these guides are, not how common they are. Product sections stand in for ad slots, which were not observed.
- sampleRate() and sampleRPM() calculate the sample sizes quoted in the deck.

## Build and deploy

Run `npm test` for engine and state tests, `npx tsc --noEmit` for TypeScript checks and `npm run build` for type checking and static export to out/. Run `npm start` to serve that production build. For browser checks install Chromium via `npx playwright install chromium` or set CHROME_PATH to an installed binary. With the app running, run `npm run browser` from a second terminal. Set BASE_URL for a different server. The suite writes images to screenshots/.

The existing release workflow builds the static export from main. The browser suite exercises the export at six sizes and writes the guided walkthrough for 1440×900 and 390×844 to screenshots/tour-*.png.

## Presentation screenshots

[Slide 1 · Simulator](screenshots/slide-1.png) · [Slide 3 · GPS comparison](screenshots/slide-3.png) · [Slide 5 · Auction](screenshots/slide-5.png) · [Slide 5 · Buyer](screenshots/slide-5-buyer.png)

## Guided tour screenshots

| View | Desktop | Mobile |
| --- | --- | --- |
| Hybrid contextual targeting | [1440 × 900](screenshots/tour-1440-1.png) | [390 × 844](screenshots/tour-390-1.png) |
| Section relevance scoring | [1440 × 900](screenshots/tour-1440-2.png) | [390 × 844](screenshots/tour-390-2.png) |
| Page-level safety override | [1440 × 900](screenshots/tour-1440-3.png) | [390 × 844](screenshots/tour-390-3.png) |
| Asynchronous classification | [1440 × 900](screenshots/tour-1440-4.png) | [390 × 844](screenshots/tour-390-4.png) |
| Cache invalidation and fallback | [1440 × 900](screenshots/tour-1440-5.png) | [390 × 844](screenshots/tour-390-5.png) |
| Auction logging and measurement | [1440 × 900](screenshots/tour-1440-6.png) | [390 × 844](screenshots/tour-390-6.png) |
| Recovery | [1440 × 900](screenshots/tour-1440-recovery.png) | [390 × 844](screenshots/tour-390-recovery.png) |
| Base case | [1440 × 900](screenshots/tour-1440-base.png) | [390 × 844](screenshots/tour-390-base.png) |
| No uplift | [1440 × 900](screenshots/tour-1440-low.png) | [390 × 844](screenshots/tour-390-low.png) |

## Design and limits

- data.ts defines the synthetic fixtures. engine.ts holds the cache schema, classifier, policy filters, scoring, CPC/CPM comparison, OpenRTB preview and experiment maths. app/store.ts manages the shared Zustand session. The existing ad server retains auction execution, budgets, pacing, frequency controls, pricing and delivery.
- Product-vector cosine distance above 0.35 triggers section profiles. Product, topic, intent and page alignment carry 40/30/20/10 points. Scores decide whether a deal may be offered and never change a bid or CTR.
- The one-hour TTL, relevance weights, bids, conversion rates, uplift, traffic, timings and costs are assumptions. No statistical or production claims are made. This cannot be used as a production safety system. No actual DSP traffic occurs.
- OpenRTB 2.6 Content.cat and cattax use IAB Content Taxonomy 1.0. The private partner-only extension is illustrative.

## Assets

Fonts are locally bundled by next/font from Fontsource (SIL OFL). Watch and drink artwork is CSS. Photos are local copies from Unsplash under https://unsplash.com/license. Source URLs follow.
- 1.jpg https://images.unsplash.com/photo-1538805060514-97d9cc17730c
- 2.jpg https://images.unsplash.com/photo-1552674605-db6ffd4facb5
- 3.jpg https://images.unsplash.com/photo-1476480862126-209bfaa8edc8
- 4.jpg https://images.unsplash.com/photo-1461896836934-ffe607ba8211
- 5.jpg https://images.unsplash.com/photo-1542291026-7eec264c27ff
- 8.jpg https://images.unsplash.com/photo-1436491865332-7a61a109cc05
- 9.jpg https://images.unsplash.com/photo-1496181133206-80ce9b88a853
- 10.jpg https://images.unsplash.com/photo-1503220317375-aaad61436b1b
- 11.jpg https://images.unsplash.com/photo-1481627834876-b7833e8f5570
