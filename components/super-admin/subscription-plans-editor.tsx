"use client";

import {
  DEFAULT_SUBSCRIPTION_PLANS,
  type PlanConfig,
  type PlanKey,
  type SubscriptionPlansConfig,
} from "@/lib/subscription-plan-defaults";
import type { EditableSiteSettings } from "@/lib/site-settings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PLAN_LIMIT_FIELDS = [
  ["maxChatbots", "Max Chatbots"],
  ["maxConversationsPerMonth", "Max Conversations/Month"],
  ["maxMessagesPerConversation", "Max Messages/Conversation"],
  ["maxAiResponsesPerMonth", "Max AI Responses/Month"],
  ["maxLeadsPerMonth", "Max Leads/Month"],
] as const;

type Props = {
  settings: EditableSiteSettings;
  onChange: (settings: EditableSiteSettings) => void;
};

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
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-4 rounded-md border-2 border-primary/20 bg-brand-mesh p-4 sm:p-6">
        <div className="border-b border-primary/20 pb-3 sm:pb-4">
          <h3 className="text-base font-bold sm:text-lg">Free Trial Configuration</h3>
          <p className="mt-1 text-[11px] text-primary sm:text-xs">
            Configure trial duration and reminder settings for new subscriptions
          </p>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex items-center gap-3 rounded border bg-white p-3">
            <input
              type="checkbox"
              checked={settings.trialEnabled}
              onChange={(e) => onChange({ ...settings, trialEnabled: e.target.checked })}
              className="h-4 w-4"
            />
            <span className="text-xs">Enable free trial</span>
          </label>
          <div className="space-y-2">
            <Label htmlFor="trial-days">Trial Duration (Days)</Label>
            <Input
              id="trial-days"
              type="number"
              min={1}
              max={90}
              value={settings.trialDays}
              disabled={!settings.trialEnabled}
              onChange={(e) => onChange({ ...settings, trialDays: parseInt(e.target.value) || 14 })}
              className="h-10"
            />
          </div>
          <label className="flex items-center gap-3 rounded border bg-white p-3">
            <input
              type="checkbox"
              checked={settings.trialReminderEnabled}
              disabled={!settings.trialEnabled}
              onChange={(e) => onChange({ ...settings, trialReminderEnabled: e.target.checked })}
              className="h-4 w-4"
            />
            <span className="text-xs">Send trial reminder emails</span>
          </label>
          <div className="space-y-2">
            <Label htmlFor="reminder-days">Reminder Timing (Days)</Label>
            <Input
              id="reminder-days"
              type="number"
              min={1}
              max={settings.trialDays - 1}
              value={settings.trialReminderDays}
              disabled={!settings.trialEnabled || !settings.trialReminderEnabled}
              onChange={(e) =>
                onChange({ ...settings, trialReminderDays: parseInt(e.target.value) || 3 })
              }
              className="h-10"
            />
          </div>
        </div>
      </div>

      {(["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const).map((plan) => {
        const planData = settings.subscriptionPlans[plan];
        const defaultLimits = DEFAULT_SUBSCRIPTION_PLANS[plan].limits!;

        return (
          <div
            key={plan}
            className="space-y-4 rounded-md border-2 bg-muted/20 p-4 sm:space-y-6 sm:p-6"
          >
            <h3 className="border-b pb-3 text-base font-bold sm:pb-4 sm:text-lg">{plan} Plan</h3>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor={`${plan}-name`}>Plan Name</Label>
                <Input
                  id={`${plan}-name`}
                  value={planData.name || plan}
                  onChange={(e) => updatePlan(plan, (c) => ({ ...c, name: e.target.value }))}
                  className="h-10 sm:h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${plan}-description`}>Plan Description</Label>
                <Input
                  id={`${plan}-description`}
                  value={planData.description || ""}
                  onChange={(e) => updatePlan(plan, (c) => ({ ...c, description: e.target.value }))}
                  className="h-10 sm:h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${plan}-price`}>Monthly Price (USD)</Label>
                <div className="flex items-center gap-2">
                  <span className="text-base font-semibold">$</span>
                  <Input
                    id={`${plan}-price`}
                    type="number"
                    step="0.01"
                    min={0}
                    value={planData.price}
                    onChange={(e) =>
                      updatePlan(plan, (c) => ({ ...c, price: parseFloat(e.target.value) || 0 }))
                    }
                    className="h-10 sm:h-11"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor={`${plan}-custom`}>Custom Pricing</Label>
                <label className="flex items-center gap-3 rounded border bg-white p-3">
                  <input
                    type="checkbox"
                    id={`${plan}-custom`}
                    checked={planData.isCustom || false}
                    onChange={(e) =>
                      updatePlan(plan, (c) => ({ ...c, isCustom: e.target.checked }))
                    }
                    className="h-4 w-4"
                  />
                  <span className="text-xs">Show &ldquo;Custom&rdquo; instead of price</span>
                </label>
              </div>
            </div>

            <div className="space-y-3">
              <Label>Features</Label>
              {planData.features.map((feature, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={feature}
                    onChange={(e) =>
                      updatePlan(plan, (c) => {
                        const features = [...c.features];
                        features[index] = e.target.value;
                        return { ...c, features };
                      })
                    }
                    className="h-10"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() =>
                      updatePlan(plan, (c) => ({
                        ...c,
                        features: c.features.filter((_, i) => i !== index),
                      }))
                    }
                  >
                    ×
                  </Button>
                </div>
              ))}
              <Button
                variant="outline"
                className="w-full"
                onClick={() => updatePlan(plan, (c) => ({ ...c, features: [...c.features, ""] }))}
              >
                + Add Feature
              </Button>
            </div>

            <div className="space-y-4 border-t pt-4">
              <Label>Plan Limits</Label>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {PLAN_LIMIT_FIELDS.map(([key, label]) => (
                  <div key={key} className="space-y-2">
                    <Label htmlFor={`${plan}-${key}`}>{label}</Label>
                    <Input
                      id={`${plan}-${key}`}
                      type="number"
                      min={-1}
                      value={planData.limits?.[key] ?? defaultLimits[key]}
                      onChange={(e) =>
                        updatePlan(plan, (c) => ({
                          ...c,
                          limits: { ...c.limits, [key]: parseInt(e.target.value) || -1 },
                        }))
                      }
                      className="h-10"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

