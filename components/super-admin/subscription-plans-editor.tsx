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
import { Badge } from "@/components/ui/badge";
import { Sparkles, Clock, Check, Plus, X, Layers, ShieldCheck } from "lucide-react";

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
    <div className="space-y-6">
      {/* Free Trial Configuration Card */}
      <div className="rounded-xl border border-primary/30 bg-primary/5 p-5 sm:p-6 shadow-2xs space-y-5">
        <div className="flex items-center justify-between border-b border-primary/15 pb-4">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-primary" />
              Free Trial Configuration
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Set default trial period length and email reminder thresholds for new signups
            </p>
          </div>
          <Badge variant={settings.trialEnabled ? "default" : "secondary"} className="text-xs">
            {settings.trialEnabled ? "Trial Active" : "Trial Disabled"}
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <label className="flex items-center gap-3 rounded-lg border border-border bg-card p-3.5 shadow-2xs cursor-pointer hover:bg-muted/30 transition-colors">
            <input
              type="checkbox"
              checked={settings.trialEnabled}
              onChange={(e) => onChange({ ...settings, trialEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <div>
              <span className="text-xs font-bold text-foreground block">Enable Free Trial</span>
              <span className="text-[11px] text-muted-foreground">Automatically grant new organizations trial access</span>
            </div>
          </label>

          <div className="space-y-2">
            <Label htmlFor="trial-days" className="text-xs font-semibold">Trial Duration (Days)</Label>
            <Input
              id="trial-days"
              type="number"
              min={1}
              max={90}
              value={settings.trialDays}
              disabled={!settings.trialEnabled}
              onChange={(e) => onChange({ ...settings, trialDays: parseInt(e.target.value) || 14 })}
              className="h-10 text-xs bg-card"
            />
          </div>

          <label className="flex items-center gap-3 rounded-lg border border-border bg-card p-3.5 shadow-2xs cursor-pointer hover:bg-muted/30 transition-colors">
            <input
              type="checkbox"
              checked={settings.trialReminderEnabled}
              disabled={!settings.trialEnabled}
              onChange={(e) => onChange({ ...settings, trialReminderEnabled: e.target.checked })}
              className="h-4 w-4 rounded border-input accent-primary"
            />
            <div>
              <span className="text-xs font-bold text-foreground block">Send Reminder Emails</span>
              <span className="text-[11px] text-muted-foreground">Notify users before trial expiration</span>
            </div>
          </label>

          <div className="space-y-2">
            <Label htmlFor="reminder-days" className="text-xs font-semibold">Reminder Timing (Days Before End)</Label>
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
              className="h-10 text-xs bg-card"
            />
          </div>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="space-y-6">
        {(["STARTER", "PROFESSIONAL", "ENTERPRISE"] as const).map((plan) => {
          const planData = settings.subscriptionPlans[plan];
          const defaultLimits = DEFAULT_SUBSCRIPTION_PLANS[plan].limits!;

          return (
            <div
              key={plan}
              className="rounded-sm border border-border bg-card p-5 sm:p-6 shadow-2xs space-y-6 hover:border-border/80 transition-all"
            >
              <div className="flex items-center justify-between border-b border-border pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-sm bg-primary/10 text-primary">
                    <Layers className="h-4.5 w-4.5" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-foreground tracking-tight">{plan} Plan</h3>
                    <p className="text-xs text-muted-foreground">Configure pricing, badge display, and feature limits</p>
                  </div>
                </div>
                <Badge variant="outline" className="font-mono text-xs">
                  {planData.isCustom ? "Custom Quote" : `$${planData.price}/mo`}
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor={`${plan}-name`} className="text-xs font-semibold">Display Title</Label>
                  <Input
                    id={`${plan}-name`}
                    value={planData.name || plan}
                    onChange={(e) => updatePlan(plan, (c) => ({ ...c, name: e.target.value }))}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${plan}-description`} className="text-xs font-semibold">Short Subtitle / Description</Label>
                  <Input
                    id={`${plan}-description`}
                    value={planData.description || ""}
                    onChange={(e) => updatePlan(plan, (c) => ({ ...c, description: e.target.value }))}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${plan}-price`} className="text-xs font-semibold">Monthly Price (USD)</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground">$</span>
                    <Input
                      id={`${plan}-price`}
                      type="number"
                      step="0.01"
                      min={0}
                      value={planData.price}
                      disabled={planData.isCustom}
                      onChange={(e) =>
                        updatePlan(plan, (c) => ({ ...c, price: parseFloat(e.target.value) || 0 }))
                      }
                      className="pl-7 h-10 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor={`${plan}-custom`} className="text-xs font-semibold">Custom Pricing Override</Label>
                  <label className="flex items-center gap-3 rounded-lg border border-border bg-muted/20 p-2.5 cursor-pointer hover:bg-muted/40 transition-colors">
                    <input
                      type="checkbox"
                      id={`${plan}-custom`}
                      checked={planData.isCustom || false}
                      onChange={(e) =>
                        updatePlan(plan, (c) => ({ ...c, isCustom: e.target.checked }))
                      }
                      className="h-4 w-4 rounded border-input accent-primary"
                    />
                    <span className="text-xs font-medium text-foreground">Display &ldquo;Contact Sales / Custom&rdquo; instead of numerical price</span>
                  </label>
                </div>
              </div>

              {/* Included Features List */}
              <div className="space-y-3 pt-2 border-t border-border/60">
                <Label className="text-xs font-bold text-foreground">Highlight Features List</Label>
                <div className="space-y-2">
                  {planData.features.map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <Input
                        value={feature}
                        onChange={(e) =>
                          updatePlan(plan, (c) => {
                            const features = [...c.features];
                            features[index] = e.target.value;
                            return { ...c, features };
                          })
                        }
                        className="h-9 text-xs"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          updatePlan(plan, (c) => ({
                            ...c,
                            features: c.features.filter((_, i) => i !== index),
                          }))
                        }
                        className="h-9 w-9 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => updatePlan(plan, (c) => ({ ...c, features: [...c.features, ""] }))}
                    className="w-full h-8 text-xs font-semibold border-dashed"
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    Add Feature Item
                  </Button>
                </div>
              </div>

              {/* Limits Configuration */}
              <div className="space-y-3 pt-4 border-t border-border/60">
                <div>
                  <Label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    Plan System Quotas & Limits
                  </Label>
                  <p className="text-[11px] text-muted-foreground mt-0.5">Use -1 for unlimited usage capacity</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {PLAN_LIMIT_FIELDS.map(([key, label]) => (
                    <div key={key} className="space-y-1.5 rounded-lg border border-border/60 bg-muted/20 p-3">
                      <Label htmlFor={`${plan}-${key}`} className="text-[11px] font-medium text-muted-foreground line-clamp-1">
                        {label}
                      </Label>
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
                        className="h-8 text-xs font-mono font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
