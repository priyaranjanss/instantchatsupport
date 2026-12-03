/**
 * Tells IndexNow the sitemap changed. Runs after a production build.
 * The key file must already be reachable at https://<host>/<INDEXNOW_KEY>.txt
 * from a previous deploy. A failed ping does not fail the build.
 */
const https = require("https");

const key = (process.env.INDEXNOW_KEY || "").trim();
const host = "www.instantchatsupport.com";

if (process.env.VERCEL_ENV !== "production" || !key) {
  console.log("IndexNow ping skipped (not a production deploy, or INDEXNOW_KEY is unset).");
  process.exit(0);
}

const body = JSON.stringify({
  host,
  key,
  keyLocation: `https://${host}/${key}.txt`,
  urlList: [`https://${host}/sitemap.xml`, `https://${host}/`],
});

const request = https.request(
  {
    hostname: "api.indexnow.org",
    path: "/indexnow",
    method: "POST",
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-length": Buffer.byteLength(body),
    },
  },
  (response) => {
    console.log(`IndexNow ping status: ${response.statusCode}`);
    response.resume();
  }
);
request.on("error", (error) => {
  console.error("IndexNow ping failed:", error.message);
});
request.write(body);
request.end();
