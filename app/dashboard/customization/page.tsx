"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bot, Palette, ArrowRight, Sparkles } from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";

export default function CustomizationPage() {
    const router = useRouter();
    const [chatbots, setChatbots] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchChatbots();
    }, []);

    const fetchChatbots = async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch("/api/chatbots", {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (res.ok) {
                const data = await res.json();
                setChatbots(data);
            }
        } catch (error) {
            console.error("Error fetching chatbots:", error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <PremiumProtection>
            <DashboardLayout>
                <div className="space-y-6">
                    <div>
                        <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                            Widget Customization
                        </h1>
                        <p className="text-muted-foreground text-sm sm:text-base mt-1">
                            Customize the appearance and style of your chatbot widgets
                        </p>
                    </div>

                    {loading ? (
                        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                            {[...Array(3)].map((_, i) => (
                                <Card key={i} className="animate-pulse">
                                    <CardHeader>
                                        <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                                        <div className="h-4 bg-gray-200 rounded w-1/2 mt-2"></div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="h-10 bg-gray-200 rounded"></div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    ) : chatbots.length === 0 ? (
                        <Card className="border-dashed">
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Bot className="h-12 w-12 text-muted-foreground mb-4" />
                                <h3 className="text-lg font-semibold mb-2">No Chatbots Yet</h3>
                                <p className="text-sm text-muted-foreground mb-4 text-center max-w-md">
                                    Create your first chatbot to start customizing its appearance
                                </p>
                                <Button
                                    onClick={() => router.push("/dashboard/chatbots/new")}
                                    className="bg-primary hover:opacity-90"
                                >
                                    <Bot className="h-4 w-4 mr-2" />
                                    Create Chatbot
                                </Button>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 sm:gap-6 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
                            {chatbots.map((chatbot) => (
                                <Card
                                    key={chatbot.id}
                                    className="group hover:shadow-lg hover:border-primary/50 transition-all duration-200 cursor-pointer overflow-hidden"
                                    onClick={() => router.push(`/dashboard/customization/${chatbot.id}`)}
                                >
                                    {/* Color Preview Bar */}
                                    <div
                                        className="h-2 w-full"
                                        style={{
                                            background: chatbot.appearanceSettings?.primaryColor
                                                ? `linear-gradient(90deg, ${chatbot.appearanceSettings.primaryColor}, ${chatbot.appearanceSettings.secondaryColor || chatbot.appearanceSettings.primaryColor})`
                                                : 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--accent)))'
                                        }}
                                    />

                                    <CardHeader>
                                        <div className="flex items-start justify-between">
                                            <div className="flex items-center gap-3">
                                                <div
                                                    className="h-10 w-10 rounded-lg flex items-center justify-center text-white shadow-md"
                                                    style={{
                                                        background: chatbot.appearanceSettings?.primaryColor
                                                            ? `linear-gradient(135deg, ${chatbot.appearanceSettings.primaryColor}, ${chatbot.appearanceSettings.secondaryColor || chatbot.appearanceSettings.primaryColor})`
                                                            : 'linear-gradient(135deg, hsl(var(--primary)), hsl(var(--accent)))'
                                                    }}
                                                >
                                                    <Palette className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <CardTitle className="text-lg group-hover:text-primary transition-colors">
                                                        {chatbot.name}
                                                    </CardTitle>
                                                    <CardDescription className="text-xs mt-1">
                                                        {chatbot.websiteUrl || "No website"}
                                                    </CardDescription>
                                                </div>
                                            </div>
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-muted-foreground">Theme</span>
                                                <span className="font-medium">
                                                    {chatbot.appearanceSettings?.buttonStyle === 'gradient' ? 'Gradient' :
                                                        chatbot.appearanceSettings?.buttonStyle === 'solid' ? 'Solid' : 'Outline'}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between text-sm">
                                                <span className="text-muted-foreground">Position</span>
                                                <span className="font-medium capitalize">
                                                    {chatbot.appearanceSettings?.position?.replace('-', ' ') || 'Bottom Right'}
                                                </span>
                                            </div>

                                            <Button
                                                className="w-full bg-primary hover:opacity-90 group-hover:shadow-md transition-all"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    router.push(`/dashboard/customization/${chatbot.id}`);
                                                }}
                                            >
                                                <Sparkles className="h-4 w-4 mr-2" />
                                                Customize Widget
                                                <ArrowRight className="h-4 w-4 ml-2 group-hover:translate-x-1 transition-transform" />
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    )}
                </div>
            </DashboardLayout>
        </PremiumProtection>
    );
}
