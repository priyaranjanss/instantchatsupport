# Instant Chat Support – WordPress plugin

Source of the plugin shipped two ways:

* **Dashboard ZIP**: `GET /api/chatbots/[id]/wordpress-plugin` zips this folder with the chatbot ID and this deployment's URL filled in.
* **WordPress.org directory copy**: this folder as it is. The owner pastes the chatbot ID; the service defaults to https://www.instantchatsupport.com.

`readme.txt` is the directory readme (keep `Stable tag` equal to the `Version` header and `ICS_VERSION`).

## What it does

* Settings → Instant Chat Support: chatbot ID, show/hide, optional WooCommerce consumer secret (signs a 10-minute token for logged-in customers, see `lib/woo-verify.ts`), service address under Advanced (https only).
* Public pages: an inline loader fetches `widget.js` after `load` when the browser is idle (4 s cap) or on first scroll/tap/key.
* Publish, update, unpublish and delete of viewable post types ping `POST /api/public/knowledge-refresh` with `{chatbotId, url, event}` (non-blocking).
* `uninstall.php` deletes the four options on every site.

## Submitting to WordPress.org (manual)

1. Run the Plugin Check plugin on a test site with this folder installed and fix anything it reports.
2. Zip the `ics-widget` folder and submit it at https://wordpress.org/plugins/developers/add/ from the company's wordpress.org account (`Contributors:` in readme.txt must match that account).
3. After approval, commit this folder to the SVN `trunk/`, copy it to `tags/1.3.0/`, and add banner/icon images under `assets/`.
