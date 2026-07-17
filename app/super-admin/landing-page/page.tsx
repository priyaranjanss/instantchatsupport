"use client";

import { useState, useEffect } from "react";
import { PageBuilderLayout } from "@/components/super-admin/page-editor/PageBuilderLayout";
import { useSiteSettings } from "@/components/site-settings-provider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Plus, Trash2, GripVertical, Image as ImageIcon } from "lucide-react";
import { SectionHeader } from "@/components/super-admin/page-editor/SectionHeader";
import { DynamicFormList } from "@/components/super-admin/page-editor/DynamicFormList";
import { PolicyEditor } from "@/components/super-admin/page-editor/PolicyEditor";
import { v4 as uuidv4 } from "uuid";

export default function SuperAdminLandingPage() {
    const { settings } = useSiteSettings();
    const [activeTab, setActiveTab] = useState("hero");
    const [previewDevice, setPreviewDevice] = useState<"desktop" | "tablet" | "mobile">("desktop");
    const [isSaving, setIsSaving] = useState(false);
    const [pageData, setPageData] = useState<any>({});

    const DEFAULT_HOMEPAGE_CONTENT = {
        hero: {
            badgeText: "New Features Available",
            title: "Supercharge Your Workflow",
            description: "The ultimate platform to build, manage, and scale your business with AI-driven tools.",
            ctaPrimary: { text: "Start Free Trial", url: "/signup" },
            ctaSecondary: { text: "Live Demo", url: "/demo" },
            trustIndicators: [
                { id: "1", text: "No credit card required" },
                { id: "2", text: "14-day free trial" }
            ]
        },
        features: {
            enabled: true,
            title: "Enterprise-Grade Features",
            description: "Powerful functionality wrapped in a simple, elegant interface.",
            items: [
                { id: "1", title: "Advanced AI", desc: "Uses the latest GPT models for context aware responses.", icon: "Brain" },
                { id: "2", title: "Lightning Fast", desc: "Optimized for speed and performance.", icon: "Zap" },
                { id: "3", title: "Secure by Default", desc: "Enterprise-grade encryption and security.", icon: "Shield" },
            ]
        },
        stats: {
            enabled: true,
            items: [
                { id: "1", value: "10k+", label: "Active Users", suffix: "" },
                { id: "2", value: "99.9", label: "Uptime", suffix: "%" },
                { id: "3", value: "24/7", label: "Support", suffix: "" }
            ]
        },
        testimonials: {
            enabled: true,
            title: "Loved by thousands",
            description: "See what our customers have to say about us.",
            items: [
                { id: "1", name: "Alice Johnson", role: "CEO at TechCorp", content: "This platform changed the way we work entirely. Highly recommended!", avatar: "" },
                { id: "2", name: "Bob Smith", role: "Developer", content: "The API is a joy to work with. Documentation is top notch.", avatar: "" },
                { id: "3", name: "Sarah Williams", role: "Marketing Director", content: "The conversion rate increased by 40% since we started using the AI chatbot.", avatar: "" }
            ]
        },
        howItWorks: {
            enabled: true,
            title: "Get Started in 3 Simple Steps",
            description: "Launch your AI chatbot in minutes, not days.",
            items: [
                { id: "1", title: "Create Account", desc: "Sign up for a free account. No credit card required.", icon: "UserPlus" },
                { id: "2", title: "Customize", desc: "Upload your data and customize the look and feel.", icon: "Settings" },
                { id: "3", title: "Embed", desc: "Copy the code snippet to your website.", icon: "Code" }
            ]
        },
        useCases: {
            enabled: true,
            title: "Perfect for Every Industry",
            description: "Versatile AI solutions tailored to your specific business needs.",
            items: [
                { id: "1", title: "E-Commerce", desc: "Handle order inquiries and product questions 24/7.", icon: "ShoppingCart" },
                { id: "2", title: "SaaS", desc: "Automate technical support and onboarding.", icon: "Cloud" },
                { id: "3", title: "Education", desc: "Assist students with course info and enrollment.", icon: "GraduationCap" },
                { id: "4", title: "Real Estate", desc: "Qualify leads and schedule property viewings automatically.", icon: "Home" }
            ]
        },
        contact: {
            enabled: true,
            title: "Still have questions?",
            description:
                "Have a question about pricing, integrations, or getting set up? Our team is on hand to help you find the right fit for your business — reach out and we'll get back to you within a day.",
            tagline: "Get in Touch",
            email: "support@chatflow.ai",
            socialLink: "https://twitter.com/chatflow",
            socialLabel: "Follow Updates",
        },
        cta: {
            enabled: true,
            title: "Ready to Transform Your Customer Support?",
            description: "Join thousands of businesses already using our AI platform to scale their support.",
            buttonText: "Get Started Now",
            buttonUrl: "/register"
        },
        legal: {
            privacyPolicy: `<h2>1. Introduction</h2>
<p>Welcome to our Service. We are committed to protecting your privacy and ensuring you have a positive experience on our website and in using our AI-powered customer support services.</p>
<h2>2. Information We Collect</h2>
<h3>2.1 Personal Information</h3>
<p>We collect information that you provide directly to us when you register for an account, subscribe to a plan, or contact support, including name, email address, and billing information.</p>
<h3>2.2 Usage and AI Data</h3>
<p>We process chat logs, knowledge base documents, and AI model interactions to provide and improve our service.</p>
<h2>3. How We Use Your Information</h2>
<p>We use your data to provide, maintain, and improve our services, process payments, and communicate with you about updates and security.</p>
<h2>4. Security</h2>
<p>We implement industry-standard security measures, including encryption in transit and at rest, to protect your data.</p>
<h2>5. Contact Us</h2>
<p>If you have any questions about this Privacy Policy, please contact us via our support channels.</p>`,
            termsOfService: `<h2>1. Acceptance of Terms</h2>
<p>By accessing or using our Service, you agree to be bound by these Terms of Service. If you do not agree, you may not use the Service.</p>
<h2>2. User Accounts</h2>
<p>You are responsible for maintaining the confidentiality of your account and for all activities that occur under your account.</p>
<h2>3. Subscriptions and Payments</h2>
<p>Fees are billed in advance on a recurring basis. You may cancel your subscription at any time, but no refunds will be provided for partial periods.</p>
<h2>4. Acceptable Use</h2>
<p>You agree not to use the Service for any illegal or unauthorized purpose, or to upload harmful content.</p>
<h2>5. Limitation of Liability</h2>
<p>We shall not be liable for any indirect, incidental, or consequential damages arising out of your use of the Service.</p>`
        }
    };

    useEffect(() => {
        if (settings && settings.homepageContent) {
            // Merge existing settings with defaults to ensure new fields are present
            const mergedData = {
                ...DEFAULT_HOMEPAGE_CONTENT,
                ...settings.homepageContent,
                // Deep merge nested objects if necessary (like legal, contact)
                contact: {
                    ...DEFAULT_HOMEPAGE_CONTENT.contact,
                    ...(settings.homepageContent.contact || {})
                },
                legal: {
                    ...DEFAULT_HOMEPAGE_CONTENT.legal,
                    ...(settings.homepageContent.legal || {})
                },
                cta: {
                    ...DEFAULT_HOMEPAGE_CONTENT.cta,
                    ...(settings.homepageContent.cta || {})
                }
            };
            setPageData(mergedData);
        } else {
            setPageData(DEFAULT_HOMEPAGE_CONTENT);
        }
    }, [settings]);

    const handleReset = async () => {
        if (confirm("Are you sure you want to reset all content to defaults? This will discard your current changes and restore the original content.")) {
            setIsSaving(true);
            try {
                const res = await fetch("/api/site-settings", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ homepageContent: DEFAULT_HOMEPAGE_CONTENT }),
                });

                if (!res.ok) throw new Error("Failed to reset");

                alert("Content reset to defaults successfully!");
                window.location.reload();
            } catch (error) {
                console.error(error);
                alert("Failed to reset content.");
                setIsSaving(false);
            }
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        try {
            const res = await fetch("/api/site-settings", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ homepageContent: pageData }),
            });

            if (!res.ok) throw new Error("Failed to save");

            alert("Changes saved successfully!");
            // Optionally force reload or re-fetch settings
            window.location.reload();
        } catch (error) {
            console.error(error);
            alert("Failed to save changes.");
        } finally {
            setIsSaving(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    };

    const renderContent = () => {
        switch (activeTab) {
            case "hero":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Hero Section</h2>
                            <p className="text-muted-foreground">Customize the main hero banner: title, description, buttons, and trust indicators.</p>
                        </div>

                        {/* Main Hero Content */}
                        <Card>
                            <CardHeader>
                                <CardTitle>Content & Text</CardTitle>
                                <CardDescription>Main headlines and descriptive text.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-2">
                                    <Label>Badge Text</Label>
                                    <Input
                                        placeholder="e.g. New Features Available"
                                        value={pageData.hero?.badgeText || ""}
                                        onChange={(e) => setPageData({ ...pageData, hero: { ...pageData.hero, badgeText: e.target.value } })}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Headline (HTML Supported)</Label>
                                    <Input
                                        placeholder="e.g. Automate your support"
                                        value={pageData.hero?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, hero: { ...pageData.hero, title: e.target.value } })}
                                    />
                                    <p className="text-xs text-muted-foreground">Use &lt;span className="text-primary"&gt;text&lt;/span&gt; for colored text.</p>
                                </div>

                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        placeholder="Brief description of your product..."
                                        value={pageData.hero?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, hero: { ...pageData.hero, description: e.target.value } })}
                                    />
                                </div>
                            </CardContent>
                        </Card>

                        {/* Call to Actions */}
                        <div className="grid gap-6 md:grid-cols-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Primary Button (Left) - Main Action</CardTitle>
                                    <CardDescription>Usually "Start Free Trial" or "Get Started". Highlights the main goal.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Button Text</Label>
                                        <Input
                                            value={pageData.hero?.ctaPrimary?.text || ""}
                                            onChange={(e) => setPageData({
                                                ...pageData,
                                                hero: {
                                                    ...pageData.hero,
                                                    ctaPrimary: { ...pageData.hero?.ctaPrimary, text: e.target.value }
                                                }
                                            })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Button URL</Label>
                                        <Input
                                            value={pageData.hero?.ctaPrimary?.url || ""}
                                            onChange={(e) => setPageData({
                                                ...pageData,
                                                hero: {
                                                    ...pageData.hero,
                                                    ctaPrimary: { ...pageData.hero?.ctaPrimary, url: e.target.value }
                                                }
                                            })}
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Secondary Button (Right) - Alternative</CardTitle>
                                    <CardDescription>Usually "Live Demo" or "Learn More". Less prominent action.</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Button Text</Label>
                                        <Input
                                            value={pageData.hero?.ctaSecondary?.text || ""}
                                            onChange={(e) => setPageData({
                                                ...pageData,
                                                hero: {
                                                    ...pageData.hero,
                                                    ctaSecondary: { ...pageData.hero?.ctaSecondary, text: e.target.value }
                                                }
                                            })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Button URL</Label>
                                        <Input
                                            value={pageData.hero?.ctaSecondary?.url || ""}
                                            onChange={(e) => setPageData({
                                                ...pageData,
                                                hero: {
                                                    ...pageData.hero,
                                                    ctaSecondary: { ...pageData.hero?.ctaSecondary, url: e.target.value }
                                                }
                                            })}
                                        />
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        {/* Trust Indicators */}
                        <DynamicFormList
                            title="Trust Indicators"
                            description="Add items like 'Free 14-day trial', 'No credit card required', etc."
                            activeItems={pageData.hero?.trustIndicators || []}
                            onUpdate={(items) => setPageData({
                                ...pageData,
                                hero: { ...pageData.hero, trustIndicators: items }
                            })}
                            createParams={() => ({ id: uuidv4(), text: "New Trust Indicator" })}
                            getItemTitle={(item) => item.text}
                            renderItem={(item, onChange) => (
                                <div className="space-y-2">
                                    <Label>Indicator Text</Label>
                                    <Input
                                        value={item.text || ""}
                                        onChange={(e) => onChange({ ...item, text: e.target.value })}
                                    />
                                </div>
                            )}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );

            case "features":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Features Section</h2>
                            <p className="text-muted-foreground">Highlight the key features and benefits of your product.</p>
                        </div>

                        <SectionHeader
                            title="Section Settings"
                            description="Configure the header text for the features section."
                            enabled={pageData.features?.enabled}
                            onToggle={(val) => setPageData({ ...pageData, features: { ...pageData.features, enabled: val } })}
                        >
                            <div className="grid gap-4 md:grid-cols-2 mt-4">
                                <div className="space-y-2">
                                    <Label>Tagline</Label>
                                    <Input
                                        value={pageData.features?.tagline || ""}
                                        onChange={(e) => setPageData({ ...pageData, features: { ...pageData.features, tagline: e.target.value } })}
                                        placeholder="e.g. Features"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Section Title</Label>
                                    <Input
                                        value={pageData.features?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, features: { ...pageData.features, title: e.target.value } })}
                                        placeholder="e.g. Everything you need"
                                    />
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={pageData.features?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, features: { ...pageData.features, description: e.target.value } })}
                                        placeholder="e.g. Our platform provides..."
                                    />
                                </div>
                            </div>
                        </SectionHeader>

                        <DynamicFormList
                            title="Feature List"
                            description="Add the main features you want to showcase."
                            activeItems={pageData.features?.items || []}
                            onUpdate={(items) => setPageData({
                                ...pageData,
                                features: { ...pageData.features, items: items }
                            })}
                            // ... (rest of props are assumed to match context but I will replace the whole block to be safe or target strict trailing part)
                            createParams={() => ({ id: uuidv4(), icon: "Zap", title: "New Feature", desc: "Feature description" })}
                            getItemTitle={(item) => item.title}
                            renderItem={(item, onChange) => (
                                <div className="grid gap-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label>Icon Name (Lucide)</Label>
                                            <Input
                                                value={item.icon || ""}
                                                onChange={(e) => onChange({ ...item, icon: e.target.value })}
                                                placeholder="e.g. Zap, Shield, Users"
                                            />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <Label>Feature Title</Label>
                                            <Input
                                                value={item.title || ""}
                                                onChange={(e) => onChange({ ...item, title: e.target.value })}
                                                placeholder="Feature Name"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Description</Label>
                                        <textarea
                                            className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            value={item.desc || ""}
                                            onChange={(e) => onChange({ ...item, desc: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );

            case "stats":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Stats Section</h2>
                            <p className="text-muted-foreground">Showcase numbers that matter.</p>
                        </div>

                        <SectionHeader
                            title="Section Settings"
                            enabled={pageData.stats?.enabled}
                            onToggle={(val) => setPageData({ ...pageData, stats: { ...pageData.stats, enabled: val } })}
                        >
                            <div className="space-y-4 mt-4">
                                <div className="space-y-2">
                                    <Label>Section Title</Label>
                                    <Input
                                        value={pageData.stats?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, stats: { ...pageData.stats, title: e.target.value } })}
                                        placeholder="e.g. Trusted by thousands"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={pageData.stats?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, stats: { ...pageData.stats, description: e.target.value } })}
                                    />
                                </div>
                            </div>
                        </SectionHeader>

                        <DynamicFormList
                            title="Statistics"
                            description="Add numbers, percentages, or other metrics."
                            activeItems={pageData.stats?.items || []}
                            onUpdate={(items) => setPageData({
                                ...pageData,
                                stats: { ...pageData.stats, items: items }
                            })}
                            createParams={() => ({ id: uuidv4(), label: "Users", value: "10K", suffix: "+" })}
                            getItemTitle={(item) => `${item.value}${item.suffix || ''} ${item.label}`}
                            addButtonText="Add Stat"
                            renderItem={(item, onChange) => (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                    <div className="space-y-2 text-center md:text-left">
                                        <Label>Value</Label>
                                        <Input
                                            value={item.value || ""}
                                            onChange={(e) => onChange({ ...item, value: e.target.value })}
                                            placeholder="e.g. 10k+"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Suffix (Optional)</Label>
                                        <Input
                                            value={item.suffix || ""}
                                            onChange={(e) => onChange({ ...item, suffix: e.target.value })}
                                            placeholder="e.g. %"
                                        />
                                    </div>
                                    <div className="space-y-2 md:col-span-1">
                                        <Label>Label</Label>
                                        <Input
                                            value={item.label || ""}
                                            onChange={(e) => onChange({ ...item, label: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );
            case "testimonials":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Testimonials Section</h2>
                            <p className="text-muted-foreground">Managing social proof and customer feedback.</p>
                        </div>

                        <SectionHeader
                            title="Section Settings"
                            enabled={pageData.testimonials?.enabled}
                            onToggle={(val) => setPageData({ ...pageData, testimonials: { ...pageData.testimonials, enabled: val } })}
                        >
                            <div className="space-y-4 mt-4">
                                <div className="space-y-2">
                                    <Label>Section Title</Label>
                                    <Input
                                        value={pageData.testimonials?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, testimonials: { ...pageData.testimonials, title: e.target.value } })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={pageData.testimonials?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, testimonials: { ...pageData.testimonials, description: e.target.value } })}
                                    />
                                </div>
                            </div>
                        </SectionHeader>

                        <DynamicFormList
                            title="Testimonials"
                            activeItems={pageData.testimonials?.items || []}
                            onUpdate={(items) => setPageData({
                                ...pageData,
                                testimonials: { ...pageData.testimonials, items: items }
                            })}
                            createParams={() => ({ id: uuidv4(), name: "John Doe", role: "CEO", content: "Great product!", avatar: "" })}
                            getItemTitle={(item) => `${item.name} (${item.role})`}
                            addButtonText="Add Testimonial"
                            renderItem={(item, onChange) => (
                                <div className="grid gap-4">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Author Name</Label>
                                            <Input
                                                value={item.name || ""}
                                                onChange={(e) => onChange({ ...item, name: e.target.value })}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Role / Company</Label>
                                            <Input
                                                value={item.role || ""}
                                                onChange={(e) => onChange({ ...item, role: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Avatar URL (Optional)</Label>
                                        <Input
                                            value={item.avatar || ""}
                                            onChange={(e) => onChange({ ...item, avatar: e.target.value })}
                                            placeholder="https://..."
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Testimonial Content</Label>
                                        <textarea
                                            className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            value={item.content || ""}
                                            onChange={(e) => onChange({ ...item, content: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );

            case "howItWorks":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">How It Works Section</h2>
                            <p className="text-muted-foreground">Explain the process in simple steps.</p>
                        </div>

                        <SectionHeader
                            title="Section Settings"
                            enabled={pageData.howItWorks?.enabled}
                            onToggle={(val) => setPageData({ ...pageData, howItWorks: { ...pageData.howItWorks, enabled: val } })}
                        >
                            <div className="space-y-4 mt-4">
                                <div className="space-y-2">
                                    <Label>Section Title</Label>
                                    <Input
                                        value={pageData.howItWorks?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, howItWorks: { ...pageData.howItWorks, title: e.target.value } })}
                                        placeholder="e.g. Get Started in 3 Simple Steps"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={pageData.howItWorks?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, howItWorks: { ...pageData.howItWorks, description: e.target.value } })}
                                    />
                                </div>
                            </div>
                        </SectionHeader>

                        <DynamicFormList
                            title="Steps"
                            activeItems={pageData.howItWorks?.items || []}
                            onUpdate={(items) => setPageData({
                                ...pageData,
                                howItWorks: { ...pageData.howItWorks, items: items }
                            })}
                            createParams={() => ({ id: uuidv4(), title: "Sign Up", desc: "Create your account.", icon: "UserPlus" })}
                            getItemTitle={(item) => item.title}
                            addButtonText="Add Step"
                            renderItem={(item, onChange) => (
                                <div className="grid gap-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label>Icon Name</Label>
                                            <Input
                                                value={item.icon || ""}
                                                onChange={(e) => onChange({ ...item, icon: e.target.value })}
                                                placeholder="e.g. UserPlus"
                                            />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <Label>Step Title</Label>
                                            <Input
                                                value={item.title || ""}
                                                onChange={(e) => onChange({ ...item, title: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Description</Label>
                                        <textarea
                                            className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            value={item.desc || ""}
                                            onChange={(e) => onChange({ ...item, desc: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );

            case "useCases":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Use Cases Section</h2>
                            <p className="text-muted-foreground">Showcase different industries or scenarios.</p>
                        </div>

                        <SectionHeader
                            title="Section Settings"
                            enabled={pageData.useCases?.enabled}
                            onToggle={(val) => setPageData({ ...pageData, useCases: { ...pageData.useCases, enabled: val } })}
                        >
                            <div className="space-y-4 mt-4">
                                <div className="space-y-2">
                                    <Label>Section Title</Label>
                                    <Input
                                        value={pageData.useCases?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, useCases: { ...pageData.useCases, title: e.target.value } })}
                                        placeholder="e.g. Perfect for Every Industry"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={pageData.useCases?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, useCases: { ...pageData.useCases, description: e.target.value } })}
                                    />
                                </div>
                            </div>
                        </SectionHeader>

                        <DynamicFormList
                            title="Use Cases"
                            activeItems={pageData.useCases?.items || []}
                            onUpdate={(items) => setPageData({
                                ...pageData,
                                useCases: { ...pageData.useCases, items: items }
                            })}
                            createParams={() => ({ id: uuidv4(), title: "E-Commerce", desc: "Boost sales.", icon: "ShoppingCart" })}
                            getItemTitle={(item) => item.title}
                            addButtonText="Add Use Case"
                            renderItem={(item, onChange) => (
                                <div className="grid gap-4">
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <Label>Icon Name</Label>
                                            <Input
                                                value={item.icon || ""}
                                                onChange={(e) => onChange({ ...item, icon: e.target.value })}
                                                placeholder="e.g. Brain"
                                            />
                                        </div>
                                        <div className="space-y-2 md:col-span-2">
                                            <Label>Title</Label>
                                            <Input
                                                value={item.title || ""}
                                                onChange={(e) => onChange({ ...item, title: e.target.value })}
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Description</Label>
                                        <textarea
                                            className="flex min-h-[60px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            value={item.desc || ""}
                                            onChange={(e) => onChange({ ...item, desc: e.target.value })}
                                        />
                                    </div>
                                </div>
                            )}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );


            case "contact":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Homepage Contact Section</h2>
                            <p className="text-muted-foreground">
                                Edit the contact block on the homepage. The dedicated /contact page is managed separately in code.
                            </p>
                        </div>

                        <SectionHeader
                            title="Contact Section"
                            description="Show or hide the contact section on the homepage."
                            enabled={pageData.contact?.enabled}
                            onToggle={(val) => setPageData({ ...pageData, contact: { ...pageData.contact, enabled: val } })}
                        />

                        <Card>
                            <CardHeader>
                                <CardTitle>Section Content</CardTitle>
                                <CardDescription>Headline, description, and ways to reach you on the homepage.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label>Tagline</Label>
                                    <Input
                                        value={pageData.contact?.tagline || ""}
                                        onChange={(e) => setPageData({ ...pageData, contact: { ...pageData.contact, tagline: e.target.value } })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Title</Label>
                                    <Input
                                        value={pageData.contact?.title || ""}
                                        onChange={(e) => setPageData({ ...pageData, contact: { ...pageData.contact, title: e.target.value } })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Description</Label>
                                    <textarea
                                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        value={pageData.contact?.description || ""}
                                        onChange={(e) => setPageData({ ...pageData, contact: { ...pageData.contact, description: e.target.value } })}
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label>Support Email</Label>
                                    <Input
                                        type="email"
                                        value={pageData.contact?.email || ""}
                                        onChange={(e) => setPageData({ ...pageData, contact: { ...pageData.contact, email: e.target.value } })}
                                    />
                                </div>
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label>Social Link URL</Label>
                                        <Input
                                            value={pageData.contact?.socialLink || ""}
                                            onChange={(e) => setPageData({ ...pageData, contact: { ...pageData.contact, socialLink: e.target.value } })}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Social Link Label</Label>
                                        <Input
                                            value={pageData.contact?.socialLabel || ""}
                                            onChange={(e) => setPageData({ ...pageData, contact: { ...pageData.contact, socialLabel: e.target.value } })}
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );

            case "legal":
                return (
                    <div className="space-y-8">
                        <div>
                            <h2 className="text-2xl font-bold tracking-tight">Legal Pages Editor</h2>
                            <p className="text-muted-foreground">Manage your Privacy Policy and Terms of Service using a rich text editor.</p>
                        </div>

                        <PolicyEditor
                            title="Privacy Policy"
                            description="Edit the content of your Privacy Policy page."
                            value={pageData.legal?.privacyPolicy || ""}
                            onChange={(content) => setPageData({
                                ...pageData,
                                legal: { ...pageData.legal, privacyPolicy: content }
                            })}
                        />

                        <PolicyEditor
                            title="Terms of Service"
                            description="Edit the content of your Terms of Service page."
                            value={pageData.legal?.termsOfService || ""}
                            onChange={(content) => setPageData({
                                ...pageData,
                                legal: { ...pageData.legal, termsOfService: content }
                            })}
                        />

                        <div className="pt-6 border-t flex justify-end">
                            <Button onClick={handleSave} disabled={isSaving} size="lg" className="min-w-[150px]">
                                {isSaving ? "Saving..." : "Save Changes"}
                            </Button>
                        </div>
                    </div>
                );

            default:
                return (
                    <div className="flex items-center justify-center h-64 text-muted-foreground">
                        Select a section from the sidebar to edit.
                    </div>
                );
        }
    };

    return (
        <PageBuilderLayout
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            onSave={handleSave}
            onReset={handleReset}
            isSaving={isSaving}
            previewDevice={previewDevice}
            setPreviewDevice={setPreviewDevice}
        >
            {renderContent()}
        </PageBuilderLayout>
    );
}
