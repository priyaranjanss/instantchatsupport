"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Bot, MessageCircle, Brain, UserCheck, AlertCircle, CheckCircle2, Infinity } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface LimitData {
  chatbot: {
    current: number;
    max: number;
    percentage: number;
    canCreate: boolean;
  };
  conversation: {
    current: number;
    max: number;
    percentage: number;
    canCreate: boolean;
  };
  aiResponse: {
    current: number;
    max: number;
    percentage: number;
    canSend: boolean;
  };
  lead: {
    current: number;
    max: number;
    percentage: number;
    canCreate: boolean;
  };
  plan: {
    name: string;
  };
}

export default function PlanLimitsBanner() {
  const [limits, setLimits] = useState<LimitData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchLimits = async (signal?: AbortSignal) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) return;

      const response = await fetch("/api/limits", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        signal,
      });

      if (response.ok) {
        const data = await response.json();
        setLimits(data);
      }
    } catch (error: any) {
      // AbortError'ı ignore et (sayfa geçişi sırasında normal)
      if (error.name !== 'AbortError') {
        console.error("Error fetching limits:", error);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // AbortController for cleanup
    const abortController = new AbortController();
    let interval: NodeJS.Timeout | null = null;

    // Initial fetch
    fetchLimits(abortController.signal);

    // Page Visibility API - sadece sayfa görünürken poll et
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Sayfa gizliyken interval'ı temizle
        if (interval) {
          clearInterval(interval);
          interval = null;
        }
      } else {
        // Sayfa görünür olduğunda hemen kontrol et ve interval'ı başlat
        fetchLimits(abortController.signal);
        if (!interval) {
          interval = setInterval(() => {
            if (!document.hidden) {
              fetchLimits(abortController.signal);
            }
          }, 60000); // 30 saniye yerine 60 saniye
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Poll every 60 seconds (reduced from 30 for better performance)
    interval = setInterval(() => {
      if (!document.hidden) {
        fetchLimits(abortController.signal);
      }
    }, 60000);

    return () => {
      if (interval) clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      abortController.abort(); // Tüm pending istekleri iptal et
    };
  }, []);

  if (loading || !limits) return null;

  // Sadece limit yaklaşmışsa veya aşılmışsa göster
  const hasWarning = 
    (!limits.chatbot.canCreate || limits.chatbot.percentage >= 80) ||
    (!limits.conversation.canCreate || limits.conversation.percentage >= 80) ||
    (!limits.aiResponse.canSend || limits.aiResponse.percentage >= 80) ||
    (!limits.lead.canCreate || limits.lead.percentage >= 80);

  if (!hasWarning) return null;

  const limitItems = [
    {
      label: "Chatbots",
      current: limits.chatbot.current,
      max: limits.chatbot.max,
      percentage: limits.chatbot.percentage,
      canUse: limits.chatbot.canCreate,
      icon: Bot,
    },
    {
      label: "Conversations",
      current: limits.conversation.current,
      max: limits.conversation.max,
      percentage: limits.conversation.percentage,
      canUse: limits.conversation.canCreate,
      icon: MessageCircle,
    },
    {
      label: "AI Responses",
      current: limits.aiResponse.current,
      max: limits.aiResponse.max,
      percentage: limits.aiResponse.percentage,
      canUse: limits.aiResponse.canSend,
      icon: Brain,
    },
    {
      label: "Leads",
      current: limits.lead.current,
      max: limits.lead.max,
      percentage: limits.lead.percentage,
      canUse: limits.lead.canCreate,
      icon: UserCheck,
    },
  ].filter(item => !item.canUse || item.percentage >= 80);

  return (
    <Card className="border-2 border-yellow-500/50 bg-yellow-50/50 dark:bg-yellow-900/10 mb-6">
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-yellow-600 dark:text-yellow-400 mt-0.5 shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-sm text-yellow-900 dark:text-yellow-100">
                  Plan Limitleri
                </h3>
                <div className="text-xs text-yellow-700 dark:text-yellow-300 mt-0.5">
                  Mevcut Plan: <Badge variant="outline" className="ml-1">{limits.plan.name}</Badge>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {limitItems.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.label} className="space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <Icon className="h-3.5 w-3.5 text-yellow-600 dark:text-yellow-400" />
                      <span className="font-medium text-yellow-900 dark:text-yellow-100">
                        {item.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={item.percentage} 
                        className="h-1.5 flex-1"
                      />
                      <span className="text-xs font-semibold text-yellow-900 dark:text-yellow-100 min-w-[45px] text-right">
                        {item.max === -1 ? (
                          <Infinity className="h-3 w-3 inline" />
                        ) : (
                          `${item.current}/${item.max}`
                        )}
                      </span>
                    </div>
                    {!item.canUse && (
                      <p className="text-xs text-red-600 dark:text-red-400 font-medium">
                        Limit aşıldı!
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <div className="pt-2 border-t border-yellow-200 dark:border-yellow-800">
              <a 
                href="/dashboard/limits" 
                className="text-xs text-yellow-700 dark:text-yellow-300 hover:text-yellow-900 dark:hover:text-yellow-100 font-medium underline"
              >
                Tüm limitleri görüntüle →
              </a>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}



