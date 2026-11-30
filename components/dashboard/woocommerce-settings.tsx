"use client";

import { useState } from "react";
import { CheckCircle2, ShoppingBag, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordInput } from "@/components/ui/password-input";
import { Switch } from "@/components/ui/switch";
import { Field, Panel } from "@/components/console/page";

type StoreFields = {
  storeConnectorEnabled?: boolean;
  storeBaseUrl?: string | null;
  storeApiUsername?: string | null;
  storeApiPassword?: string | null;
  storeApiPasswordSet?: boolean;
};

type TestResult = {
  ok: boolean;
  canReadOrders?: boolean;
  canReadProducts?: boolean;
  currency?: string | null;
  error?: string | null;
};

/** Returns a message when the toggle is on but the details are incomplete. */
export function wooSettingsProblem(value: StoreFields, saved?: StoreFields | null): string | null {
  if (!value.storeConnectorEnabled) return null;
  if (!value.storeBaseUrl?.trim()) return "Add your store URL, or turn off \"My business runs on WooCommerce\".";
  if (!value.storeApiUsername?.trim()) return "Add your WooCommerce consumer key.";
  const hasNewSecret = !!value.storeApiPassword?.trim();
  // A saved secret is not reused for a different store URL or key.
  const storeChanged =
    (value.storeBaseUrl || "").trim() !== (saved?.storeBaseUrl || "").trim() ||
    (value.storeApiUsername || "").trim() !== (saved?.storeApiUsername || "").trim();
  if (!hasNewSecret && (!value.storeApiPasswordSet || storeChanged)) {
    return storeChanged && value.storeApiPasswordSet
      ? "You changed the store URL or key. Enter the consumer secret again."
      : "Add your WooCommerce consumer secret.";
  }
  return null;
}

export function WooCommerceSettings({
  chatbotId,
  value,
  onChange,
}: {
  chatbotId: string;
  value: StoreFields;
  onChange: (patch: StoreFields) => void;
}) {
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<TestResult | null>(null);
  const enabled = !!value.storeConnectorEnabled;

  const testConnection = async () => {
    setTesting(true);
    setResult(null);
    try {
      const res = await fetch(`/api/chatbots/${chatbotId}/store/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeBaseUrl: value.storeBaseUrl || "",
          storeApiUsername: value.storeApiUsername || "",
          storeApiPassword: value.storeApiPassword || "",
        }),
      });
      const data = await res.json().catch(() => ({}));
      setResult(res.ok ? data : { ok: false, error: data?.error || "Could not test the connection" });
    } catch {
      setResult({ ok: false, error: "Could not reach InstantChatSupport. Check your internet and try again." });
    } finally {
      setTesting(false);
    }
  };

  return (
    <Panel title="Your store" description="Tell the chatbot what kind of business this is.">
      <div id="store" className="scroll-mt-6 space-y-5">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border px-4 py-3">
          <div className="flex items-start gap-3">
            <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
            <div>
              <Label htmlFor="storeConnectorEnabled">My business runs on WooCommerce</Label>
              <p className="mt-1 text-xs text-muted-foreground">
                Turn on to let the chatbot look up customers&apos; orders and search your products, live from your store.
                Leave off if your website is not a WooCommerce store.
              </p>
            </div>
          </div>
          <Switch
            id="storeConnectorEnabled"
            checked={enabled}
            onCheckedChange={(checked) => {
              setResult(null);
              onChange({ storeConnectorEnabled: checked });
            }}
          />
        </div>

        {enabled ? (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Store URL" htmlFor="storeBaseUrl" hint="Your shop's address, starting with https://">
                <Input
                  id="storeBaseUrl"
                  type="url"
                  placeholder="https://yourstore.in"
                  value={value.storeBaseUrl || ""}
                  onChange={(e) => onChange({ storeBaseUrl: e.target.value })}
                  autoComplete="off"
                />
              </Field>
              <Field label="Consumer key" htmlFor="storeApiUsername" hint="Starts with ck_">
                <Input
                  id="storeApiUsername"
                  value={value.storeApiUsername || ""}
                  onChange={(e) => onChange({ storeApiUsername: e.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                />
              </Field>
              <Field
                label="Consumer secret"
                htmlFor="storeApiPassword"
                hint={value.storeApiPasswordSet ? "Saved. Leave blank to keep it." : "Starts with cs_"}
              >
                <PasswordInput
                  id="storeApiPassword"
                  value={value.storeApiPassword || ""}
                  onChange={(e) => onChange({ storeApiPassword: e.target.value })}
                  autoComplete="new-password"
                />
              </Field>
            </div>

            <div className="rounded-lg bg-muted/60 px-4 py-3 text-xs leading-5 text-muted-foreground">
              <p className="font-medium text-foreground">Where to find these</p>
              <p className="mt-1">
                In WordPress, open WooCommerce → Settings → Advanced → REST API → Add key. Give it a name such as
                &ldquo;InstantChatSupport&rdquo;, set Permissions to <strong>Read</strong>, and copy the key and secret here.
                Read access is all the chatbot needs, and orders are shown only after the customer confirms their
                billing email.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="button" variant="outline" onClick={testConnection} disabled={testing}>
                {testing ? "Testing…" : "Test connection"}
              </Button>
              {result ? (
                result.ok ? (
                  <span className="flex items-center gap-1.5 text-sm text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Connected. Orders and products can be read{result.currency ? ` (prices in ${result.currency})` : ""}.
                  </span>
                ) : (
                  <span className="flex items-center gap-1.5 text-sm text-red-700">
                    <XCircle className="h-4 w-4" />
                    {result.error || "Connection failed"}
                    {result.canReadProducts && !result.canReadOrders ? " Products work, but orders can't be read." : ""}
                  </span>
                )
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </Panel>
  );
}
