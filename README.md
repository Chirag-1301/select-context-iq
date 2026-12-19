# SELECT | Context IQ

[Live prototype](https://select-context-iq.vercel.app/) · [Screenshots](screenshots/)

Independent APM case study for IIM Bangalore. The baseline is illustrative. No affiliation or endorsement by Media.net or featured brands is implied.

## Run

Use Node.js 22.14+ or 24 and npm. Run `npm ci`, then `npm run dev`. Open http://localhost:3000. No API keys, accounts, environment files, remote database or exchange are needed. The app uses a local dictionary, memory cache and simulated auctions. Reloading clears the session.

The five-step guided tour opens on every simulator visit and reload. Dismiss it to resume your current scenario. Scroll through the article to compare the same paragraphs and ads side by side. Each explanation shows the section scores and expected CPM when both campaigns are available. Hover over, focus or tap the info button for context, intent, suitability, targeting score, cache and latency. Open Decision details for both auctions and request previews.

## Build and deploy

Run `npm test` for engine tests and `npm run build` for type checking and static export to out/. Run `npm start` to serve that production build. For browser checks install Chromium via `npx playwright install chromium` or set CHROME_PATH to an installed binary. With the app running, run `npm run browser` from a second terminal. Set BASE_URL for a different server. The suite writes images to screenshots/.

To deploy with GitHub and Vercel, create an empty GitHub repository, commit the extracted project files at the root, and push the main branch. In Vercel use Add New → Project, import that repository, select Next.js, use Node 24 and npm, and deploy. The build command is npm run build. Next.js emits a static export with trailing slashes, so static hosting can also serve out/ with directory index support. Check /, /how-it-works/, /performance/ and /methodology/ after deployment.

## Design and limits

- data.ts defines the synthetic fixtures. engine.ts holds the cache schema, classifier, policy filters, scoring, CPC/CPM comparison, OpenRTB preview and experiment maths. app/store.ts manages the shared Zustand session. The existing ad server retains auction execution, budgets, pacing, frequency controls, pricing and delivery.
- Product-vector cosine distance above 0.35 triggers section profiles. Product, topic, intent and page alignment carry 40/30/20/10 points. A score of 50 leaves CPC CTR unchanged. The relative modifier is bounded at ±45%. The comparison counts slots with two distinct winners. Local fit is evaluated separately. Blind reviews would be needed to validate relevance.
- The session log includes simulated requests with no fill. Performance uses separate illustrative inputs. Expansion requires a positive lower bound on the 95% confidence interval for RPM lift, positive incremental contribution and passing guardrails. The simulation cannot establish these conditions.
- Each auction requires product evidence in its own input and at least 45 points by default. Change the minScore parameter of decide to explore this assumption. A high bid never bypasses these requirements. For the uphill article, Nike requires a conditional exception. Before approval, the hybrid footwear slot falls back. After approval, PeakForm, Nike and Garmin match coaching, footwear and pacing respectively.
- The one-hour TTL, relevance weights, bids, traffic, timings and costs are assumptions. No statistical or production claims are made. The classifier recognises a limited English vocabulary and cannot be used as a production safety system. Cache reprocessing is manually advanced for inspection. No actual DSP traffic occurs.
- OpenRTB 2.6 Content.cat and cattax use IAB Content Taxonomy 1.0. The private partner-only extension is illustrative. See the methodology screen for references.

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
