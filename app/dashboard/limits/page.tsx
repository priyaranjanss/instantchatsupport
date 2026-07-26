"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Bot, MessageCircle, Brain, BarChart3, AlertCircle, CheckCircle2, Infinity, UserCheck } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { Progress } from "@/components/ui/progress";
interface LimitData {
  chatbot: {
    current: number;
    max: number;
    plan: string;
    canCreate: boolean;
    percentage: number;
  };
  conversation: {
    current: number;
    max: number;
    plan: string;
    canCreate: boolean;
    resetDate: string;
    percentage: number;
  };
  aiResponse: {
    current: number;
    max: number;
    plan: string;
    canSend: boolean;
    resetDate: string;
    percentage: number;
  };
  lead: {
    current: number;
    max: number;
    plan: string;
    canCreate: boolean;
    resetDate: string;
    percentage: number;
  };
  message: {
    current: number;
    max: number;
    percentage: number;
  };
  plan: {
    name: string;
    limits: any;
  };
}

export default function LimitsPage() {
  const [limits, setLimits] = useState<LimitData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLimits();
  }, []);

  const fetchLimits = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch("/api/limits", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setLimits(data);
      }
    } catch (error) {
      console.error("Error fetching limits:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusIcon = (canUse: boolean) => {
    return canUse ? CheckCircle2 : AlertCircle;
  };

  const limitCards = limits
    ? [
        {
          title: "Chatbots",
          icon: Bot,
          current: limits.chatbot.current,
          max: limits.chatbot.max,
          percentage: limits.chatbot.percentage,
          canUse: limits.chatbot.canCreate,
          description:
            limits.chatbot.max === -1
              ? "Unlimited"
              : `${limits.chatbot.current} / ${limits.chatbot.max}`,
          color: "text-blue-600",
        },
        {
          title: "Conversations (This Month)",
          icon: MessageCircle,
          current: limits.conversation.current,
          max: limits.conversation.max,
          percentage: limits.conversation.percentage,
          canUse: limits.conversation.canCreate,
          description:
            limits.conversation.max === -1
              ? "Unlimited"
              : `${limits.conversation.current} / ${limits.conversation.max}`,
          resetDate: limits.conversation.resetDate,
          color: "text-green-600",
        },
        {
          title: "AI Responses (This Month)",
          icon: Brain,
          current: limits.aiResponse.current,
          max: limits.aiResponse.max,
          percentage: limits.aiResponse.percentage,
          canUse: limits.aiResponse.canSend,
          description:
            limits.aiResponse.max === -1
              ? "Unlimited"
              : `${limits.aiResponse.current} / ${limits.aiResponse.max}`,
          resetDate: limits.aiResponse.resetDate,
          color: "text-primary",
        },
        {
          title: "Leads (This Month)",
          icon: UserCheck,
          current: limits.lead.current,
          max: limits.lead.max,
          percentage: limits.lead.percentage,
          canUse: limits.lead.canCreate,
          description:
            limits.lead.max === -1
              ? "Unlimited"
              : `${limits.lead.current} / ${limits.lead.max}`,
          resetDate: limits.lead.resetDate,
          color: "text-primary",
        },
        {
          title: "Messages (This Month)",
          icon: BarChart3,
          current: limits.message.current,
          max: limits.message.max,
          percentage: 0,
          canUse: true,
          description: `${limits.message.current} messages`,
          color: "text-orange-600",
          note: "Message limit is per conversation",
        },
      ]
    : [];

  return (
    <PremiumProtection>
      <DashboardLayout
        title="Usage & Limits"
        description="View your current usage and plan limits"
      >
        <div className="space-y-4">
          {loading ? (
            <div className="grid gap-3 md:grid-cols-2">
              {[...Array(5)].map((_, i) => (
                <div
                  key={i}
                  className="h-32 animate-pulse rounded-lg border border-gray-100 bg-white"
                />
              ))}
            </div>
          ) : limits ? (
            <>
              <div className="w-full rounded-lg border border-dashed border-brand-orange/60 bg-brand-orange/10 px-4 py-3">
                <p className="truncate text-sm font-semibold text-black">
                  Plan: <span className="uppercase tracking-wide">{limits.plan.name}</span>
                </p>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                {limitCards.map((limit) => {
                  const Icon = limit.icon;
                  const StatusIcon = getStatusIcon(limit.canUse);

                  return (
                    <Card
                      key={limit.title}
                      className="border-gray-200/80 bg-white shadow-sm"
                    >
                      <CardHeader className="border-b border-gray-100 pb-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Icon className={`h-6 w-6 ${limit.color}`} />
                            <div>
                              <CardTitle className="text-base font-semibold text-gray-900">
                                {limit.title}
                              </CardTitle>
                              <CardDescription className="mt-0.5">
                                {limit.description}
                              </CardDescription>
                            </div>
                          </div>
                          <StatusIcon
                            className={`h-6 w-6 ${
                              limit.canUse ? "text-green-500" : "text-red-500"
                            }`}
                          />
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4 pt-4">
                        {limit.max !== -1 && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Usage</span>
                              <span className="font-semibold">{limit.percentage}%</span>
                            </div>
                            <Progress value={limit.percentage} className="h-3" />
                          </div>
                        )}
                        {limit.max === -1 && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Infinity className="h-5 w-5" />
                            <span>Unlimited</span>
                          </div>
                        )}
                        {limit.resetDate && (
                          <div className="border-t border-gray-100 pt-3 text-sm text-muted-foreground">
                            <span className="font-medium">Reset Date: </span>
                            {formatDate(limit.resetDate)}
                          </div>
                        )}
                        {limit.note && (
                          <div className="border-t border-gray-100 pt-3 text-xs text-muted-foreground">
                            {limit.note}
                          </div>
                        )}
                        {!limit.canUse && (
                          <div className="rounded-lg border border-red-200 bg-red-50/50 p-3">
                            <p className="text-sm font-medium text-red-700">
                              Limit reached! Please upgrade your plan to continue.
                            </p>
                          </div>
                        )}
                        {limit.canUse && limit.percentage >= 90 && (
                          <div className="rounded-lg border border-yellow-200 bg-yellow-50/50 p-3">
                            <p className="text-sm font-medium text-yellow-700">
                              You&apos;re approaching your limit. Consider upgrading
                              your plan.
                            </p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          ) : (
            <Card className="border-gray-200/80 bg-white shadow-sm">
              <CardContent className="py-12 text-center">
                <p className="text-muted-foreground">Failed to load limits</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}
