"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import DashboardLayout from "@/components/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Save,
    Eye,
    Palette,
    Type,
    MessageSquare,
    Sparkles,
    ArrowLeft,
    X
} from "lucide-react";
import { PremiumProtection } from "@/components/route-protection";
import { DEFAULT_CHATBOT_APPEARANCE, DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";
import { useRequireSubscription } from "@/components/subscription-context";

export default function ChatbotCustomizationPage() {
    const params = useParams();
    const router = useRouter();
    const chatbotId = params.chatbotId as string;

    const [chatbot, setChatbot] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [previewOpen, setPreviewOpen] = useState(false);
    const { guardAction } = useRequireSubscription();

    // Appearance settings
    const [appearance, setAppearance] = useState({ ...DEFAULT_CHATBOT_APPEARANCE });

    useEffect(() => {
        fetchChatbot();
    }, []);

    const fetchChatbot = async () => {
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`/api/chatbots/${chatbotId}`, {
                headers: { Authorization: `Bearer ${token}` },
            });

            if (!res.ok) {
                if (res.status === 403 || res.status === 404) {
                    router.push("/dashboard/customization");
                    return;
                }
                throw new Error("Failed to fetch chatbot");
            }

            const data = await res.json();
            setChatbot(data);

            // Load appearance settings
            if (data.appearanceSettings) {
                setAppearance({
                    ...appearance,
                    ...data.appearanceSettings,
                });
            } else {
                setAppearance({
                    ...appearance,
                    primaryColor: data.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
                    position: data.position || 'bottom-right',
                });
            }
        } catch (error) {
            console.error("Chatbot fetch error:", error);
            router.push("/dashboard/customization");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        await guardAction(async () => {
        setSaving(true);
        try {
            const token = localStorage.getItem("token");
            await fetch(`/api/chatbots/${chatbotId}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({
                    ...chatbot,
                    appearanceSettings: appearance,
                }),
            });
            alert("Widget customization saved!");
        } catch (error) {
            console.error("Save error:", error);
            alert("Failed to save customization");
        } finally {
            setSaving(false);
        }
        });
    };

    if (loading) {
        return (
            <PremiumProtection>
                <DashboardLayout>
                    <div className="flex items-center justify-center min-h-[400px]">
                        <div className="text-center">
                            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
                            <p className="text-muted-foreground">Loading customization...</p>
                        </div>
                    </div>
                </DashboardLayout>
            </PremiumProtection>
        );
    }

    return (
        <PremiumProtection>
            <DashboardLayout>
                <div className="space-y-6 pb-20">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => router.push("/dashboard/customization")}
                            >
                                <ArrowLeft className="h-5 w-5" />
                            </Button>
                            <div>
                                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                                    {chatbot?.name} - Widget Customization
                                </h1>
                                <p className="text-muted-foreground text-sm sm:text-base mt-1">
                                    Customize your chatbot widget's appearance and style
                                </p>
                            </div>
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setPreviewOpen(!previewOpen)}
                            >
                                <Eye className="h-4 w-4 mr-2" />
                                {previewOpen ? "Hide" : "Show"} Preview
                            </Button>
                            <Button
                                onClick={handleSave}
                                disabled={saving}
                                className="bg-primary hover:opacity-90"
                            >
                                <Save className="h-4 w-4 mr-2" />
                                {saving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>

                    {/* Customization Cards */}
                    <div className="grid gap-6">
                        {/* Primary Colors */}
                        <Card className="border-primary/20">
                            <CardHeader className="bg-gradient-to-r from-primary/5 to-secondary/60">
                                <CardTitle className="flex items-center gap-2">
                                    <Palette className="h-5 w-5 text-primary" />
                                    Primary Colors
                                </CardTitle>
                                <CardDescription>Main colors for your widget theme</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4 pt-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Primary Color</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                type="color"
                                                value={appearance.primaryColor}
                                                onChange={(e) => setAppearance({ ...appearance, primaryColor: e.target.value })}
                                                className="w-20 h-10"
                                            />
                                            <Input
                                                type="text"
                                                value={appearance.primaryColor}
                                                onChange={(e) => setAppearance({ ...appearance, primaryColor: e.target.value })}
                                                className="flex-1"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Secondary Color</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                type="color"
                                                value={appearance.secondaryColor}
                                                onChange={(e) => setAppearance({ ...appearance, secondaryColor: e.target.value })}
                                                className="w-20 h-10"
                                            />
                                            <Input
                                                type="text"
                                                value={appearance.secondaryColor}
                                                onChange={(e) => setAppearance({ ...appearance, secondaryColor: e.target.value })}
                                                className="flex-1"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Header Colors */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Header Colors</CardTitle>
                                <CardDescription>Customize the widget header appearance</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Header Background</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                type="color"
                                                value={appearance.headerColor}
                                                onChange={(e) => setAppearance({ ...appearance, headerColor: e.target.value })}
                                                className="w-20 h-10"
                                            />
                                            <Input
                                                type="text"
                                                value={appearance.headerColor}
                                                onChange={(e) => setAppearance({ ...appearance, headerColor: e.target.value })}
                                                className="flex-1"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Header Text</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                type="color"
                                                value={appearance.headerTextColor}
                                                onChange={(e) => setAppearance({ ...appearance, headerTextColor: e.target.value })}
                                                className="w-20 h-10"
                                            />
                                            <Input
                                                type="text"
                                                value={appearance.headerTextColor}
                                                onChange={(e) => setAppearance({ ...appearance, headerTextColor: e.target.value })}
                                                className="flex-1"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Message Colors */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <MessageSquare className="h-5 w-5" />
                                    Message Colors
                                </CardTitle>
                                <CardDescription>Customize message bubble colors</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <Label className="mb-3 block font-semibold">User Messages</Label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label className="text-xs">Background</Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    type="color"
                                                    value={appearance.messageUserBg}
                                                    onChange={(e) => setAppearance({ ...appearance, messageUserBg: e.target.value })}
                                                    className="w-20 h-10"
                                                />
                                                <Input
                                                    type="text"
                                                    value={appearance.messageUserBg}
                                                    onChange={(e) => setAppearance({ ...appearance, messageUserBg: e.target.value })}
                                                    className="flex-1"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs">Text</Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    type="color"
                                                    value={appearance.messageUserText}
                                                    onChange={(e) => setAppearance({ ...appearance, messageUserText: e.target.value })}
                                                    className="w-20 h-10"
                                                />
                                                <Input
                                                    type="text"
                                                    value={appearance.messageUserText}
                                                    onChange={(e) => setAppearance({ ...appearance, messageUserText: e.target.value })}
                                                    className="flex-1"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <Label className="mb-3 block font-semibold">Bot Messages</Label>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label className="text-xs">Background</Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    type="color"
                                                    value={appearance.messageBotBg}
                                                    onChange={(e) => setAppearance({ ...appearance, messageBotBg: e.target.value })}
                                                    className="w-20 h-10"
                                                />
                                                <Input
                                                    type="text"
                                                    value={appearance.messageBotBg}
                                                    onChange={(e) => setAppearance({ ...appearance, messageBotBg: e.target.value })}
                                                    className="flex-1"
                                                />
                                            </div>
                                        </div>
                                        <div className="space-y-2">
                                            <Label className="text-xs">Text</Label>
                                            <div className="flex gap-2">
                                                <Input
                                                    type="color"
                                                    value={appearance.messageBotText}
                                                    onChange={(e) => setAppearance({ ...appearance, messageBotText: e.target.value })}
                                                    className="w-20 h-10"
                                                />
                                                <Input
                                                    type="text"
                                                    value={appearance.messageBotText}
                                                    onChange={(e) => setAppearance({ ...appearance, messageBotText: e.target.value })}
                                                    className="flex-1"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Input Area */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Input Area</CardTitle>
                                <CardDescription>Customize the message input field</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Background</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                type="color"
                                                value={appearance.inputBg}
                                                onChange={(e) => setAppearance({ ...appearance, inputBg: e.target.value })}
                                                className="w-20 h-10"
                                            />
                                            <Input
                                                type="text"
                                                value={appearance.inputBg}
                                                onChange={(e) => setAppearance({ ...appearance, inputBg: e.target.value })}
                                                className="flex-1"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Border Color</Label>
                                        <div className="flex gap-2">
                                            <Input
                                                type="color"
                                                value={appearance.inputBorder}
                                                onChange={(e) => setAppearance({ ...appearance, inputBorder: e.target.value })}
                                                className="w-20 h-10"
                                            />
                                            <Input
                                                type="text"
                                                value={appearance.inputBorder}
                                                onChange={(e) => setAppearance({ ...appearance, inputBorder: e.target.value })}
                                                className="flex-1"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Typography & Styling */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Type className="h-5 w-5" />
                                    Typography & Styling
                                </CardTitle>
                                <CardDescription>Font and border radius settings</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Font Family</Label>
                                        <select
                                            value={appearance.fontFamily}
                                            onChange={(e) => setAppearance({ ...appearance, fontFamily: e.target.value })}
                                            className="w-full h-10 px-3 rounded-md border border-input bg-background"
                                        >
                                            <option value="Inter">Inter</option>
                                            <option value="Roboto">Roboto</option>
                                            <option value="Open Sans">Open Sans</option>
                                            <option value="Poppins">Poppins</option>
                                            <option value="Montserrat">Montserrat</option>
                                            <option value="Lato">Lato</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Font Size: {appearance.fontSize}px</Label>
                                        <input
                                            type="range"
                                            min="12"
                                            max="18"
                                            value={appearance.fontSize}
                                            onChange={(e) => setAppearance({ ...appearance, fontSize: parseInt(e.target.value) })}
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Button Radius: {appearance.buttonRadius}px</Label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="30"
                                            value={appearance.buttonRadius}
                                            onChange={(e) => setAppearance({ ...appearance, buttonRadius: parseInt(e.target.value) })}
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Message Radius: {appearance.messageRadius}px</Label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="30"
                                            value={appearance.messageRadius}
                                            onChange={(e) => setAppearance({ ...appearance, messageRadius: parseInt(e.target.value) })}
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Widget Radius: {appearance.widgetRadius}px</Label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="30"
                                            value={appearance.widgetRadius}
                                            onChange={(e) => setAppearance({ ...appearance, widgetRadius: parseInt(e.target.value) })}
                                            className="w-full"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Shadow Intensity: {Math.round(appearance.shadowIntensity * 100)}%</Label>
                                        <input
                                            type="range"
                                            min="0"
                                            max="50"
                                            value={appearance.shadowIntensity * 100}
                                            onChange={(e) => setAppearance({ ...appearance, shadowIntensity: parseInt(e.target.value) / 100 })}
                                            className="w-full"
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Position & Behavior */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Sparkles className="h-5 w-5" />
                                    Position & Behavior
                                </CardTitle>
                                <CardDescription>Widget placement and button style</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Widget Position</Label>
                                        <select
                                            value={appearance.position}
                                            onChange={(e) => setAppearance({ ...appearance, position: e.target.value })}
                                            className="w-full h-10 px-3 rounded-md border border-input bg-background"
                                        >
                                            <option value="bottom-right">Bottom Right</option>
                                            <option value="bottom-left">Bottom Left</option>
                                            <option value="top-right">Top Right</option>
                                            <option value="top-left">Top Left</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Button Style</Label>
                                        <select
                                            value={appearance.buttonStyle}
                                            onChange={(e) => setAppearance({ ...appearance, buttonStyle: e.target.value })}
                                            className="w-full h-10 px-3 rounded-md border border-input bg-background"
                                        >
                                            <option value="gradient">Gradient</option>
                                            <option value="solid">Solid</option>
                                            <option value="outline">Outline</option>
                                        </select>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Fixed Preview Widget */}
                {previewOpen && (
                    <div className="fixed bottom-6 right-6 z-50 w-[400px] h-[600px] shadow-2xl border-2 border-primary/30 rounded-lg overflow-hidden bg-gray-100" style={{ maxWidth: 'calc(100vw - 48px)' }}>
                        <div className="absolute top-2 left-2 bg-white/95 backdrop-blur-sm px-3 py-1.5 rounded-lg shadow-md flex items-center justify-between gap-2 text-xs font-semibold z-10 w-[calc(100%-16px)]">
                            <div className="flex items-center gap-2">
                                <Eye className="h-3 w-3 text-primary" />
                                <span className="text-primary">Live Preview</span>
                            </div>
                            <button
                                onClick={() => setPreviewOpen(false)}
                                className="hover:bg-gray-200 rounded-full p-1 transition-colors"
                                aria-label="Close preview"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                        <iframe
                            key={JSON.stringify(appearance)}
                            id="widget-preview-iframe"
                            src={`/widget-preview?chatbotId=${chatbotId}&settings=${encodeURIComponent(JSON.stringify(appearance))}`}
                            className="w-full h-full border-0"
                            style={{ pointerEvents: 'auto' }}
                            title="Widget Preview"
                        />
                    </div>
                )}
            </DashboardLayout>
        </PremiumProtection>
    );
}
