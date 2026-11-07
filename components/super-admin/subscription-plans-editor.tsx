"use client";

import { X } from "lucide-react";
import {
  DEFAULT_SUBSCRIPTION_PLANS,
  type PlanConfig,
  type PlanKey,
} from "@/lib/subscription-plan-defaults";
import type { EditableSiteSettings } from "@/lib/site-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Field, Panel } from "@/components/console/page";

const PLAN_LIMIT_FIELDS = [
  ["maxChatbots", "Chatbots"],
  ["maxConversationsPerMonth", "Conversations / month"],
  ["maxMessagesPerConversation", "Messages / conversation"],
  ["maxAiResponsesPerMonth", "AI responses / month"],
  ["maxLeadsPerMonth", "Leads / month"],
] as const;

type Props = {
  settings: EditableSiteSettings;
  onChange: (settings: EditableSiteSettings) => void;
};

/** Edits the paid plan catalog that checkout charges and the public pricing page shows. */
export default function SubscriptionPlansEditor({ settings, onChange }: Props) {
  const updatePlan = (plan: PlanKey, updater: (current: PlanConfig) => PlanConfig) => {
    onChange({
      ...settings,
      subscriptionPlans: {
        ...settings.subscriptionPlans,
        [plan]: updater(settings.subscriptionPlans[plan]),
      },
    });
  };

  return (
    <div className="space-y-6">
      {(["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const).map((plan) => {
        const planData = settings.subscriptionPlans[plan];
        const defaultLimits = DEFAULT_SUBSCRIPTION_PLANS[plan].limits!;
        return (
          <Panel
            key={plan}
            title={planData.name || plan}
            description={planData.isCustom ? "Sold through sales (Contact us)" : `₹${planData.price.toLocaleString("en-IN")} per month`}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Name" htmlFor={`${plan}-name`}>
                <Input
                  id={`${plan}-name`}
                  value={planData.name || plan}
                  onChange={(e) => updatePlan(plan, (c) => ({ ...c, name: e.target.value }))}
                />
              </Field>
              <Field label="Monthly price (₹)" htmlFor={`${plan}-price`}>
                <Input
                  id={`${plan}-price`}
                  type="number"
                  step="1"
                  min={0}
                  value={planData.price}
                  disabled={planData.isCustom}
                  onChange={(e) => updatePlan(plan, (c) => ({ ...c, price: parseFloat(e.target.value) || 0 }))}
                />
              </Field>
              <div className="flex items-end justify-between gap-3 rounded-md border border-border px-3 py-2">
                <div>
                  <Label htmlFor={`${plan}-custom`}>Custom pricing</Label>
                  <p className="text-xs text-muted-foreground">Show “Contact us” instead of a price</p>
                </div>
                <Switch
                  id={`${plan}-custom`}
                  checked={planData.isCustom || false}
                  onCheckedChange={(checked) => updatePlan(plan, (c) => ({ ...c, isCustom: checked }))}
                />
              </div>
              <Field label="Description" htmlFor={`${plan}-description`} className="md:col-span-3">
                <Input
                  id={`${plan}-description`}
                  value={planData.description || ""}
                  onChange={(e) => updatePlan(plan, (c) => ({ ...c, description: e.target.value }))}
                />
              </Field>
            </div>

            <div className="mt-6 grid gap-6 border-t border-border pt-5 lg:grid-cols-2">
              <div>
                <p className="text-sm font-medium">Limits</p>
                <p className="text-xs text-muted-foreground">Use -1 for unlimited.</p>
                <div className="mt-3 space-y-2">
                  {PLAN_LIMIT_FIELDS.map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between gap-3">
                      <Label htmlFor={`${plan}-${key}`} className="font-normal text-muted-foreground">
                        {label}
                      </Label>
                      <Input
                        id={`${plan}-${key}`}
                        type="number"
                        min={-1}
                        className="w-32 text-right tabular-nums"
                        value={planData.limits?.[key] ?? defaultLimits[key]}
                        onChange={(e) =>
                          updatePlan(plan, (c) => ({
                            ...c,
                            limits: { ...c.limits, [key]: parseInt(e.target.value) || -1 },
                          }))
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium">Highlighted features</p>
                <p className="text-xs text-muted-foreground">Listed on the plan card under the limits.</p>
                <div className="mt-3 space-y-2">
                  {planData.features.map((feature, index) => (
                    <div key={index} className="flex gap-2">
                      <Input
                        value={feature}
                        aria-label={`Feature ${index + 1}`}
                        onChange={(e) =>
                          updatePlan(plan, (c) => {
                            const features = [...c.features];
                            features[index] = e.target.value;
                            return { ...c, features };
                          })
                        }
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="Remove feature"
                        onClick={() => updatePlan(plan, (c) => ({ ...c, features: c.features.filter((_, i) => i !== index) }))}
                      >
                        <X />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updatePlan(plan, (c) => ({ ...c, features: [...c.features, ""] }))}
                  >
                    Add feature
                  </Button>
                </div>
              </div>
            </div>
          </Panel>
        );
      })}
    </div>
  );
}
