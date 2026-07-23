"use client";

import { useEffect, useState } from "react";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Bot, MessageCircle, Brain, BarChart3, AlertCircle, CheckCircle2, Infinity, UserCheck } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";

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
      day: "numeric" 
    });
  };

  const getStatusColor = (percentage: number, canUse: boolean) => {
    if (!canUse) return "bg-red-500";
    if (percentage >= 90) return "bg-yellow-500";
    if (percentage >= 75) return "bg-orange-500";
    return "bg-green-500";
  };

  const getStatusIcon = (canUse: boolean) => {
    return canUse ? CheckCircle2 : AlertCircle;
  };

  const limitCards = limits ? [
    {
      title: "Chatbots",
      icon: Bot,
      current: limits.chatbot.current,
      max: limits.chatbot.max,
      percentage: limits.chatbot.percentage,
      canUse: limits.chatbot.canCreate,
      description: limits.chatbot.max === -1 ? "Unlimited" : `${limits.chatbot.current} / ${limits.chatbot.max}`,
      color: "text-blue-600",
    },
    {
      title: "Conversations (This Month)",
      icon: MessageCircle,
      current: limits.conversation.current,
      max: limits.conversation.max,
      percentage: limits.conversation.percentage,
      canUse: limits.conversation.canCreate,
      description: limits.conversation.max === -1 ? "Unlimited" : `${limits.conversation.current} / ${limits.conversation.max}`,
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
      description: limits.aiResponse.max === -1 ? "Unlimited" : `${limits.aiResponse.current} / ${limits.aiResponse.max}`,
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
      description: limits.lead.max === -1 ? "Unlimited" : `${limits.lead.current} / ${limits.lead.max}`,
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
  ] : [];

  return (
    <PremiumProtection>
      <DashboardLayout>
        <div className="space-y-8">
          <div>
            <h1 className="text-size-page-title bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
              Usage & Limits
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              View your current usage and plan limits
            </p>
          </div>

          {loading ? (
            <div className="grid gap-6 md:grid-cols-2">
              {[...Array(5)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <CardTitle>Loading...</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-4 bg-gray-200 rounded animate-pulse" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : limits ? (
            <>
              <div className="flex items-center gap-2 mb-4">
                <Badge variant="outline" className="text-lg px-4 py-2">
                  Plan: {limits.plan.name}
                </Badge>
              </div>

              <div className="grid gap-6 md:grid-cols-2">
                {limitCards.map((limit) => {
                  const Icon = limit.icon;
                  const StatusIcon = getStatusIcon(limit.canUse);
                  
                  return (
                    <Card key={limit.title} className="border-2">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg bg-${limit.color.split('-')[1]}/10`}>
                              <Icon className={`h-6 w-6 ${limit.color}`} />
                            </div>
                            <div>
                              <CardTitle className="text-xl">{limit.title}</CardTitle>
                              <CardDescription className="mt-1">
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
                      <CardContent className="space-y-4">
                        {limit.max !== -1 && (
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Usage</span>
                              <span className="font-semibold">
                                {limit.percentage}%
                              </span>
                            </div>
                            <Progress 
                              value={limit.percentage} 
                              className="h-3"
                            />
                          </div>
                        )}
                        {limit.max === -1 && (
                          <div className="flex items-center gap-2 text-muted-foreground">
                            <Infinity className="h-5 w-5" />
                            <span>Unlimited</span>
                          </div>
                        )}
                        {limit.resetDate && (
                          <div className="text-sm text-muted-foreground pt-2 border-t">
                            <span className="font-medium">Reset Date: </span>
                            {formatDate(limit.resetDate)}
                          </div>
                        )}
                        {limit.note && (
                          <div className="text-xs text-muted-foreground pt-2 border-t">
                            {limit.note}
                          </div>
                        )}
                        {!limit.canUse && (
                          <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                            <p className="text-sm text-red-700 dark:text-red-400 font-medium">
                              Limit reached! Please upgrade your plan to continue.
                            </p>
                          </div>
                        )}
                        {limit.canUse && limit.percentage >= 90 && (
                          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                            <p className="text-sm text-yellow-700 dark:text-yellow-400 font-medium">
                              You're approaching your limit. Consider upgrading your plan.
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
            <Card>
              <CardContent className="p-12 text-center">
                <p className="text-muted-foreground">Failed to load limits</p>
              </CardContent>
            </Card>
          )}
        </div>
      </DashboardLayout>
    </PremiumProtection>
  );
}

