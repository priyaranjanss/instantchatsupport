/* ICS Inbox service worker: rings for waiting chats and opens them when tapped.
 * Registered by the dashboard with scope /dashboard/. It caches nothing, so the
 * app is always the live dashboard. */

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (e) {
    data = { title: "ICS", body: event.data ? event.data.text() : "" };
  }
  const title = data.title || "A customer is waiting";
  const options = {
    body: data.body || "",
    tag: data.tag || "ics",
    renotify: !!data.renotify,
    requireInteraction: !!data.requireInteraction,
    icon: "/favicon/web-app-manifest-192x192.png",
    badge: "/favicon/favicon-96x96.png",
    vibrate: data.requireInteraction ? [300, 150, 300, 150, 600] : [200],
    data: { url: data.url || "/dashboard/conversations" },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/dashboard/conversations", self.location.origin);
  if (target.origin !== self.location.origin) return;
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (new URL(client.url).pathname.startsWith("/dashboard")) {
          return client.focus().then((focused) => (focused && "navigate" in focused ? focused.navigate(target.href) : null));
        }
      }
      return self.clients.openWindow(target.href);
    })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // The browser rotated the subscription: save the new one.
  const options = event.oldSubscription ? event.oldSubscription.options : null;
  if (!options) return;
  event.waitUntil(
    self.registration.pushManager.subscribe(options).then((subscription) =>
      fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ subscription: subscription.toJSON() }),
      })
    )
  );
});
