# SELECT | Context IQ

[Live prototype](https://select-context-iq.vercel.app/) · [Screenshots](screenshots/)

Independent APM case study for IIM Bangalore. The baseline is illustrative. No affiliation or endorsement by Media.net or featured brands is implied.

## Run

Use Node.js 22.14+ or 24 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:3000. No API keys, accounts, environment files, remote database or exchange are needed. The app uses a local dictionary, memory cache and simulated auctions. Reloading clears the session.

The six-feature tour opens on every load of the simulator, and only there. Moving between pages does not reopen it. Links to Integration or Performance open on that page. Use **Take a tour** or /?tour=1 to replay it. Use Back and Next or the arrow keys. Skip and Escape restore the previous view and edits. Finish opens Performance.

The tour uses sample content and the current applied bids. Show recovery classifies the edited article and runs a fresh request. The original pair remains visible on step six, even after going back. Live session data returns on exit. Reset demo clears all simulated events and edits.

Use Marathon guide, Single-topic article or Brand safety. From Decision details, choose Integration details for the desired strategy. A direct visit to /how-it-works/ starts with the marathon GPS slot. /methodology/ redirects to the simulator. The footer contains assumptions and credits.

Scroll through the article to compare the same paragraphs and ads side by side. Each explanation shows whether each ad matches the section, and its expected CPM, when both campaigns are available. Hover over, focus or tap the info button for context, intent, suitability, who won, cache and latency. Open Decision details for both auctions and request previews.

## How the auction works

- **Page-level demand always competes.** The highest eligible open bid serves unless a deal beats it. Missing, stale, unmapped or late section labels only drop the deal. Page context and page safety belong to the existing system and do not depend on the label cache. If page safety itself is unavailable, no ad runs in either group.
- **A deal has a floor price and the buyer pays the floor, not its full value.** Garmin's open bid is ₹700 target cost per sale × 3.0% conversion = ₹21 per click, or ₹105 CPM at 0.50% CTR. At 20% more conversions it can afford ₹126. The ₹118 floor splits the gain: the publisher earns ₹8 more than Nike's ₹110 open bid and Garmin pays ₹656 per sale. Garmin declines below 12.4% uplift.
- **Four checks, no score.** The topic matches, the label is approved, the text is not negative and the page is safe.
- **No deal runs on an unapproved label.** labels.ts stores labels written by Claude for the sample sections and four examples written for this demo. They are treated as approved so the demo can run, and the author should check them. Typed text gets a keyword draft that a person must approve.
- **One setting everywhere.** The simulator, Deal builder, Integration page and Performance share one uplift and one set of deals. The demo starts with one live watch deal, as in the pilot.

## Value model, audit and label check

- pilot() models running guides. One watch deal adds ₹605 per 10 lakh requests (+0.61%). Media.net keeps ₹91 and spends ₹73, so it makes ₹17. Watch, hydration and recovery deals together make ₹94. If the deal adds nothing, Media.net loses ₹73. Break-even is 5.9% more revenue on deal spend, and the ₹118 floor adds 7.3%. Shoes are excluded because Nike already wins those slots.
- The ₹73 assumes one lookup serves three slots (₹53) and only busy guides are reviewed (₹20). An earlier version charged every slot for a lookup and reviewed every guide, which cost ₹260 and lost money in every case at ₹110 CPM.
- The buyer test compares Garmin with a neutral ad in two sections, so slot position and other brands cannot pass the test for Garmin. The buyer commits ₹1.85 lakh of media first. Media.net's cost is capped at ₹25,000 for a test run by hand. The cap is assumed and needs Media.net's confirmation. An automated build is not included.
- No users have been interviewed and the section check with two human labellers has not been run. Performance lists both as gates, with pass marks set in advance, next to published comments from publishers, a curation vendor and buyers.
- audit.ts lists every product heading on 14 publisher-owned running guides, four of them Indian, and the pages left out. Claude assigned the topics and nobody has checked them. Sections stand in for ad slots. An earlier version covered seven home-office and camping guides, averaged guides instead of sections, and did not list exclusions.
- The label check runs the keyword rules on 61 real headings about watches, shoes, or hydration and nutrition. They find 27. This measures the keywords, not the language model.
- sampleProof(), passRate() and sampleRPM() calculate the sample sizes and pass rates quoted in the deck.

## Build and deploy

Run `npm test` for engine and state tests, `npx tsc --noEmit` for TypeScript checks and `npm run build` for type checking and static export to out/. Run `npm start` to serve that production build. For browser checks install Chromium via `npx playwright install chromium` or set CHROME_PATH to an installed binary. With the app running, run `npm run browser` from a second terminal. Set BASE_URL for a different server. The suite writes images to screenshots/.

The existing release workflow builds the static export from main. The browser suite exercises the export at six sizes and writes the guided walkthrough for 1440×900 and 390×844 to screenshots/tour-*.png.

## Presentation screenshots

[Slide 1 · Simulator](screenshots/slide-1.png) · [Slide 3 · GPS comparison](screenshots/slide-3.png) · [Slide 5 · Auction](screenshots/slide-5.png) · [Slide 5 · Buyer](screenshots/slide-5-buyer.png)

## Guided tour screenshots

| View | Desktop | Mobile |
| --- | --- | --- |
| Hybrid contextual targeting | [1440 × 900](screenshots/tour-1440-1.png) | [390 × 844](screenshots/tour-390-1.png) |
| Four checks before a deal | [1440 × 900](screenshots/tour-1440-2.png) | [390 × 844](screenshots/tour-390-2.png) |
| Page safety comes first | [1440 × 900](screenshots/tour-1440-3.png) | [390 × 844](screenshots/tour-390-3.png) |
| Asynchronous classification | [1440 × 900](screenshots/tour-1440-4.png) | [390 × 844](screenshots/tour-390-4.png) |
| Cache invalidation and fallback | [1440 × 900](screenshots/tour-1440-5.png) | [390 × 844](screenshots/tour-390-5.png) |
| Auction logging and measurement | [1440 × 900](screenshots/tour-1440-6.png) | [390 × 844](screenshots/tour-390-6.png) |
| Recovery | [1440 × 900](screenshots/tour-1440-recovery.png) | [390 × 844](screenshots/tour-390-recovery.png) |
| Base case | [1440 × 900](screenshots/tour-1440-base.png) | [390 × 844](screenshots/tour-390-base.png) |
| No uplift | [1440 × 900](screenshots/tour-1440-low.png) | [390 × 844](screenshots/tour-390-low.png) |

## Design and limits

- data.ts defines the synthetic fixtures. engine.ts holds the cache schema, classifier, policy filters, scoring, CPC/CPM comparison, OpenRTB preview and experiment maths. app/store.ts manages the shared Zustand session. The existing ad server retains auction execution, budgets, pacing, frequency controls, pricing and delivery.
- Product-vector cosine distance above 0.35 triggers section labels.
- The 180-day label life, approval time, bids, floor prices, conversion rates, uplift, traffic, timings and costs are assumptions. No statistical or production claims are made. This cannot be used as a production safety system. No actual DSP traffic occurs.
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
