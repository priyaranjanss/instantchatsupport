"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Download, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";

type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const SOUND_KEY = "ics.inbox.ring";
const RING_EVERY_MS = 15_000;

function base64UrlToUint8Array(value: string): Uint8Array {
  const padded = (value + "=".repeat((4 - (value.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(padded);
  return Uint8Array.from(raw, (char) => char.charCodeAt(0));
}

function readSoundPref(): boolean {
  try {
    return window.localStorage.getItem(SOUND_KEY) !== "off";
  } catch {
    return true;
  }
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isStandalone(): boolean {
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

/**
 * The inbox's "never miss a chat" bar.
 * - Turns on push alerts for this device (phone or computer). A waiting chat rings
 *   at once and again every minute until someone picks it up.
 * - Offers to install the inbox as a phone app (on iPhone, alerts need that).
 * - While the inbox is open, rings out loud every 15 s while chats wait for a person.
 */
export function PhoneAlerts({ waitingCount }: { waitingCount: number }) {
  const [supported, setSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [subscribed, setSubscribed] = useState(false);
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(false);
  const [ios, setIos] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const audio = useRef<AudioContext | null>(null);

  useEffect(() => {
    setSoundOn(readSoundPref());
    setStandalone(isStandalone());
    setIos(isIos());
    const ok = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setSupported(ok);
    if ("Notification" in window) setPermission(Notification.permission);

    const onInstall = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onInstall);

    if (ok) {
      navigator.serviceWorker
        .register("/inbox-sw.js", { scope: "/dashboard/" })
        .then((registration) => registration.pushManager.getSubscription())
        .then((subscription) => setSubscribed(!!subscription))
        .catch(() => setSupported(false));
      fetch("/api/push", { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then((data) => setPublicKey(data?.publicKey ?? null))
        .catch(() => null);
    }

    // Browsers only play sound after a tap: unlock audio on the first one.
    const unlock = () => {
      try {
        const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!audio.current && Ctx) audio.current = new Ctx();
        void audio.current?.resume();
      } catch {}
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstall);
      window.removeEventListener("pointerdown", unlock);
    };
  }, []);

  const ring = useCallback(() => {
    const ctx = audio.current;
    if (!ctx || ctx.state !== "running") return;
    const now = ctx.currentTime;
    [0, 0.25, 0.6, 0.85].forEach((offset, index) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = index % 2 === 0 ? 880 : 660;
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.2, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.2);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.22);
    });
  }, []);

  useEffect(() => {
    if (!soundOn || waitingCount <= 0) return;
    ring();
    const timer = setInterval(ring, RING_EVERY_MS);
    return () => clearInterval(timer);
  }, [soundOn, waitingCount, ring]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    try {
      window.localStorage.setItem(SOUND_KEY, next ? "on" : "off");
    } catch {}
  };

  const turnOn = async () => {
    if (!publicKey) {
      setMessage("Phone alerts are not set up on this server yet. Email alerts still work.");
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result !== "granted") {
        setMessage("Alerts are blocked for this site. Allow notifications in your browser settings, then try again.");
        return;
      }
      const registration = await navigator.serviceWorker.ready;
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: base64UrlToUint8Array(publicKey) as BufferSource,
        }));
      const response = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: subscription.toJSON(), test: true }),
      });
      if (!response.ok) throw new Error("save failed");
      setSubscribed(true);
      setMessage("Alerts are on for this device. You should see a test alert now.");
    } catch {
      setMessage("Could not turn on alerts on this device. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const install = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice.catch(() => null);
    setInstallEvent(null);
  };

  const needsIosInstall = ios && !standalone;
  const showAlertsButton = supported && !subscribed && !needsIosInstall;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
      {waitingCount > 0 ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1 font-medium text-red-800">
          <BellRing className="h-4 w-4" aria-hidden />
          {waitingCount === 1 ? "1 chat is waiting for a person" : `${waitingCount} chats are waiting for a person`}
        </span>
      ) : null}

      {showAlertsButton ? (
        <Button size="sm" variant="outline" onClick={turnOn} disabled={busy || permission === "denied"}>
          <BellRing className="mr-1.5 h-4 w-4" aria-hidden />
          {busy ? "Turning on…" : "Ring this device when a chat waits"}
        </Button>
      ) : subscribed ? (
        <span className="text-xs text-muted-foreground">Alerts on for this device</span>
      ) : null}

      {installEvent ? (
        <Button size="sm" variant="outline" onClick={install}>
          <Download className="mr-1.5 h-4 w-4" aria-hidden />
          Install the inbox app
        </Button>
      ) : null}

      {needsIosInstall ? (
        <span className="text-xs text-muted-foreground">
          On iPhone: tap Share, then Add to Home Screen. Open ICS Inbox from there to turn on alerts.
        </span>
      ) : null}

      <Button
        size="sm"
        variant="ghost"
        onClick={toggleSound}
        aria-pressed={soundOn}
        title={soundOn ? "The inbox rings while chats wait. Click to mute." : "Muted. Click to ring while chats wait."}
      >
        {soundOn ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
        <span className="sr-only">{soundOn ? "Mute ringing" : "Turn ringing on"}</span>
      </Button>

      {message ? <span className="w-full text-xs text-muted-foreground">{message}</span> : null}
    </div>
  );
}
