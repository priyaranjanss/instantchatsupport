# SEO keyword map

Research date: 28 Nov 2026.

## Sources
- Google autocomplete, India locale (`gl=in`): about 1,500 unique suggestions from about 120 seed phrases. Seeds covered the product, questions, modifiers, the alphabet, and customer problems.
- Live google.com results (`gl=in`), read in a browser. For each search I looked at the top results, People Also Ask, related searches, and pages 2 to 4.
- I have no search volumes or difficulty scores. Demand notes below are inferred from autocomplete and from what ranks, not measured.

## Current state
- `site:instantchatsupport.com` returned **0 results**: the site is not in Google's index.
- A search for the brand name, "instant chat support", shows chatsupport.in, instantchat.in, LiveChat and other sites, but not us.
- Nothing can rank until the site is indexed. See "Indexing steps" at the end.

## Clusters, mapped to pages

| Cluster (example queries) | What ranks today | Page |
|---|---|---|
| ai chatbot for website, ai chatbot for my website free, best ai chatbot for website | Vendor homepages (chatbot.com, wonderchat, chatling), YouTube tutorials, Reddit; small Indian sites (nytrox.in, bot4u.in) on pages 2–3 | `/` |
| chatbot cost in india, chatbot cost per month in india, chatbot pricing india, chatbot cost calculator, ai chatbot for website price | About 30 Indian agency blog posts about "development cost". None compares monthly SaaS prices, and none has a calculator | `/chatbot-cost-in-india` |
| how to add chatbot in website, how to add chatbot in website using html, chatbot for wix / shopify / squarespace / html website | Vendor how-to guides (botpress, elfsight, pickaxe), Wix's own help pages, YouTube | `/integrations` |
| wordpress chatbot plugin, wordpress ai chatbot plugin free, how to add chatbot in wordpress website | wordpress.org plugin pages, plugin vendors, "best plugins" lists | `/integrations/wordpress` |
| train chatbot on your own data, faq chatbot for website, pdf chatbot, chatbot for knowledge base | Developer tutorials, OpenAI forum, Reddit, yourgpt and dante-ai guides | `/ai-chatbot-trained-on-your-data` |
| live chat for website, live chat on website free, website chat widget, live chat software india | tawk.to, crisp, hubspot, roundup posts, Indian directories (techimply, capterra.in) | `/live-chat` |
| ticketing system for small business, support ticket system, customer complaint management system, how to reduce customer support tickets | desk365, zoho, solarwinds, eesel, roundup posts | `/help-desk-ticketing` |
| enquiry management software, enquiry management system, website enquiry form | Small Indian vendors (terotam, spinsolite, cwd.co.in, zenoxerp) and softwaresuggest | `/enquiry-management` |
| customer support software for small business (india), customer service software, ai customer support, how to automate customer support | salesforce, zapier, zendesk, capterra.in roundups | `/customer-support-software` (hub) |
| chatbot for lead generation, lead generation chatbot for website | salesforce, botpress, landbot, roundup posts | covered on `/enquiry-management` and `/features#leads`; a dedicated page is a possible next step |
| chatbot human handoff | sendbird, fin.ai, kommunicate, njin | covered on `/live-chat`; a dedicated page is a possible next step |
| tidio alternative in india, intercom alternative in india, freshchat alternative, wati alternative, crisp alternative | Vendor "alternative" pages | `/alternatives` and `/alternatives/tidio`, `/intercom`, `/freshchat`, `/wati`, `/crisp`. Prices dated 3 December 2026. |
| woocommerce chatbot india, shopify chatbot | Plugin roundups | `/woocommerce-chatbot`. No order lookup. |
| chatbot for school website, coaching institute chatbot, ai chatbot for real estate india | Niche vendors and roundup posts | `/industries/education` and `/industries/real-estate` |

## Searched, but not worth targeting
- **"chatbot for college enquiry":** the results are student projects (GitHub repos, IEEE papers, project reports), so there are no buyers to win here.
- **"whatsapp chatbot" and "whatsapp chat button for website":** very large demand, but the product has no WhatsApp channel. Revisit if one ships.
- **"live chat for [brand]" (e.g. Amazon, Uber):** people want those companies' own support. Avoid.
- **"chatbot vs ai agent", "what is a chatbot", "chatbot kya hai":** informational only. Worth covering later in guides, once commercial pages are indexed.

## Indexing steps (do these first)
1. Deploy.
2. Add the property `https://www.instantchatsupport.com` in Google Search Console. Choose the HTML-tag verification method and put its content value in `GOOGLE_SITE_VERIFICATION`, then redeploy and verify.
3. In Search Console, submit `https://www.instantchatsupport.com/sitemap.xml`.
4. Use URL Inspection → Request indexing for `/`, `/chatbot-cost-in-india`, `/customer-support-software`, `/live-chat`, `/integrations` and `/integrations/wordpress`.
5. Do the same in Bing Webmaster Tools, using `BING_SITE_VERIFICATION`. Bing also powers DuckDuckGo and ChatGPT search results.
6. Get the first links from other sites:
   - Product Hunt, Capterra India, SoftwareSuggest, Techjockey, G2.
   - The founder's LinkedIn and X profiles.
   - The WordPress.org plugin directory, if the plugin can be listed there.
7. After the December 2026 pages ship, also request indexing for `/woocommerce-chatbot`, `/alternatives`, `/alternatives/tidio`, `/alternatives/intercom`, `/alternatives/freshchat`, `/alternatives/wati`, `/alternatives/crisp`, `/industries/education`, `/industries/real-estate`, and `/about`.
8. Create a Google Business Profile for the Bengaluru contact only if the business can verify the address. Do not invent a street address.
9. hreflang `en-IN` is in the page metadata. There is no second language to translate.
