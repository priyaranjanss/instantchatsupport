=== Instant Chat Support – AI Chatbot ===
Contributors: instantchatsupport
Tags: chatbot, live-chat, customer-support, ai, knowledge-base
Requires at least: 5.0
Tested up to: 7.1
Stable tag: 1.3.0
Requires PHP: 7.4
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html

Add an AI chatbot to WordPress. Answers come from your own pages and files. You need an Instant Chat Support account.

== Description ==

Instant Chat Support – AI Chatbot places a chat widget on your WordPress site, including a site that also runs WooCommerce.

Visitors type on your pages. The assistant answers from the content you added in your Instant Chat Support workspace. Your team can take over a chat from the inbox on instantchatsupport.com.

**This plugin is a client for a third-party service.**

* The service is Instant Chat Support, at https://www.instantchatsupport.com.
* When the widget is enabled, the browser loads `widget.js` from that host and sends chat messages there.
* You need an Instant Chat Support account. The plugin does nothing useful without one.
* Chat content, the chatbot ID, and the visitor's messages are processed by Instant Chat Support. Read the privacy policy at https://www.instantchatsupport.com/privacy-policy.
* The plugin does not add a public "powered by" or other credit link. There is no opt-in credit link because no credit is printed on your site.

**What you do:**

1. Create a chatbot at Instant Chat Support and add your pages or PDFs.
2. Install this plugin and paste the chatbot ID under Settings → Instant Chat Support. (A ZIP downloaded from your dashboard already has the ID filled in.)
3. Save. The chat button appears on your pages.

There is no API key to paste. The assistant runs on Instant Chat Support, and usage counts against your plan there.

**Light on your pages.** The plugin prints a few lines of inline script. The chat widget itself is fetched only after your page has finished loading and the browser is idle, or when the visitor first scrolls, taps or types, so it does not slow down your page's first paint.

**Stays up to date.** When you publish, update or remove a page, post or product, the plugin tells Instant Chat Support, which re-reads that page if it is one of the chatbot's sources. You can also have new pages added automatically; switch that on in your Instant Chat Support dashboard.

**A narrow store user.** The plugin adds an "ICS order assistant" role. Give it to the WordPress user whose Application Password you use for the store connection: it can read products and read and edit orders, and nothing else.

**Clean uninstall.** Deleting the plugin removes every setting it stored and the role, on every site of a multisite network.

== External services ==

This plugin connects to Instant Chat Support (https://www.instantchatsupport.com), a hosted chat service. It is needed to show the chat and answer visitors.

* **On your public pages**, once the page has loaded, the visitor's browser downloads `widget.js` from instantchatsupport.com. When a visitor opens the chat, their messages, the chatbot ID and the page address are sent to instantchatsupport.com and answered there.
* **For logged-in WooCommerce customers**, only if you saved a consumer secret: a short-lived signed token holding the chatbot ID and the customer's billing email is added to the page so the chat can show that customer their own orders.
* **When you publish, update, unpublish or delete** a public page, post or product, your server sends the chatbot ID, the page's public address and the event (publish or unpublish) to instantchatsupport.com. No page content, user data or credentials are sent; the service reads the public page itself.

Terms of service: https://www.instantchatsupport.com/terms-of-service
Privacy policy: https://www.instantchatsupport.com/privacy-policy

== Installation ==

1. In WordPress, open Plugins → Add New → Upload Plugin and choose the ZIP. Or install from the directory once it is listed.
2. Activate **Instant Chat Support – AI Chatbot**.
3. Open Settings → Instant Chat Support.
4. Paste the chatbot ID from your Instant Chat Support dashboard. A ZIP downloaded from that dashboard already has the ID filled in.
5. Save. Open your site, scroll or wait a moment, and confirm the chat button.

== Frequently Asked Questions ==

= Do I need an account? =

Yes. Create one at https://www.instantchatsupport.com. The free plan includes one chatbot.

= Where is the chatbot ID? =

In your Instant Chat Support dashboard, open Install & integrations and choose the chatbot. A downloaded ZIP is already set to that ID.

= Does this connect to WooCommerce orders? =

Only for a logged-in customer, and only if you paste the same WooCommerce REST consumer secret here and in Instant Chat Support. The secret signs a short-lived token so that customer can see their own orders. It stays off until you save the secret.

= Does the plugin add a credit link on my public site? =

No.

= Which data is sent to Instant Chat Support? =

See "External services" above.

= Will it slow my site down? =

The widget is loaded after your page, when the browser is idle or on the visitor's first interaction. Nothing blocks rendering.

= What does uninstalling remove? =

All of the plugin's settings in WordPress. Your chatbot, its knowledge and its chats stay in your Instant Chat Support account until you delete them there.

== Changelog ==

= 1.3.0 =
* The chat widget now loads after the page, when the browser is idle or on first interaction.
* Unpublished or deleted pages are removed from the chatbot's sources once they stop loading.
* New pages can be added automatically (switch on in your Instant Chat Support dashboard).
* Deleting the plugin removes all of its settings, including on multisite.
* Simpler settings page; the service address moved under Advanced and must be https.
* Removed the "Download bot settings" button.
* Adds an "ICS order assistant" role for the store connection user: read products, read and edit orders, nothing else. Removed on uninstall.

= 1.2.0 =
* When you publish or update a page, post or product that is one of the chatbot's knowledge sources, the chatbot re-reads it.

= 1.1.1 =
* Directory-ready readme: service disclosure, five tags, tested up to WordPress 7.1.
* No public credit link.
* Keeps the optional logged-in order check from 1.1.0.

= 1.1.0 =
* Optional WooCommerce consumer secret so a logged-in customer can look up their own orders.

= 1.0.0 =
* First release. Widget embed from a chatbot ID.

== Upgrade Notice ==

= 1.3.0 =
Faster pages: the chat widget now loads after your page. Settings moved to Settings → Instant Chat Support.

= 1.2.0 =
Your chatbot now picks up page changes as soon as you publish them.

= 1.1.1 =
Readme and disclosure update. Widget behaviour is unchanged from 1.1.0.
