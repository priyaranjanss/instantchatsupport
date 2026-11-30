=== Instant Chat Support – AI Chatbot ===
Contributors: instantchatsupport
Tags: chatbot, live-chat, customer-support, ai, knowledge-base
Requires at least: 5.0
Tested up to: 7.1
Stable tag: 1.2.0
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
2. Download the plugin ZIP from your dashboard, or install this directory copy and paste the chatbot ID.
3. Activate it. The widget loads on your pages.

There is no OpenAI API key to paste. The assistant runs on Instant Chat Support, and usage counts against your plan there.

== Installation ==

1. In WordPress, open Plugins → Add New → Upload Plugin and choose the ZIP. Or install from the directory once it is listed.
2. Activate **Instant Chat Support – AI Chatbot**.
3. Open Settings → ICS.
4. Paste the chatbot ID from your Instant Chat Support dashboard. A ZIP downloaded from that dashboard already has the ID filled in.
5. Leave the service URL as https://www.instantchatsupport.com unless you were given a different host.
6. Save. Open your site and confirm the chat button.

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

The widget sends the chatbot ID and the visitor's chat messages to https://www.instantchatsupport.com. See the privacy policy linked above.

== Changelog ==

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

= 1.2.0 =
Your chatbot now picks up page changes as soon as you publish them.

= 1.1.1 =
Readme and disclosure update. Widget behaviour is unchanged from 1.1.0.
