"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Send, CheckCircle, AlertCircle, Loader2, Ticket, MessageSquare, Mail, User as UserIcon } from "lucide-react";
import { FormError } from "@/components/ui/alert";
import { requestJson } from "@/lib/api-errors";

export default function SubmitTicketPage() {
    const searchParams = useSearchParams();
    const chatbotId = searchParams.get("chatbot");
    const nameParam = searchParams.get("name");
    const emailParam = searchParams.get("email");

    const [chatbotName, setChatbotName] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        name: nameParam || "",
        email: emailParam || "",
        subject: "",
        description: "",
    });

    useEffect(() => {
        if (chatbotId) {
            verifyChatbot();
        } else {
            setLoading(false);
            setError("No chatbot ID provided. Please use the link provided by the support team.");
        }
    }, [chatbotId]);

    const verifyChatbot = async () => {
        try {
            const res = await fetch(`/api/public/tickets?chatbotId=${chatbotId}`);
            if (res.ok) {
                const data = await res.json();
                setChatbotName(data.name);
            } else {
                setError("Invalid or inactive chatbot.");
            }
        } catch (err) {
            setError("Failed to verify chatbot.");
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatbotId) return;

        setSubmitting(true);
        setError(null);

        const { error: apiError } = await requestJson(
            "/api/public/tickets",
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ chatbotId, ...formData }),
            },
            "Failed to submit ticket."
        );

        if (apiError) {
            setError(apiError);
        } else {
            setSubmitted(true);
        }
        setSubmitting(false);
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh">
                <div className="text-center">
                    <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
                    <p className="text-muted-foreground">Loading...</p>
                </div>
            </div>
        );
    }

    if (submitted) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh p-4">
                <Card className="max-w-md w-full shadow-2xl border-0">
                    <CardContent className="pt-12 pb-8 text-center">
                        <div className="mb-6 flex justify-center">
                            <div className="h-20 w-20 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white shadow-lg">
                                <CheckCircle className="h-10 w-10" />
                            </div>
                        </div>
                        <h2 className="text-size-page-title mb-3 bg-gradient-to-r from-green-600 to-green-800 bg-clip-text text-transparent">
                            Ticket Submitted Successfully!
                        </h2>
                        <p className="text-muted-foreground mb-2 text-lg">
                            Thank you for reaching out to us.
                        </p>
                        <p className="text-sm text-muted-foreground mb-8">
                            We've received your ticket and will respond to <strong className="text-foreground">{formData.email}</strong> as soon as possible.
                        </p>
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                            <p className="text-sm text-blue-900 font-medium">
                                💡 Tip: Check your email for a confirmation and ticket reference number.
                            </p>
                        </div>
                        <Button
                            onClick={() => window.location.reload()}
                            variant="outline"
                            className="w-full"
                        >
                            Submit Another Ticket
                        </Button>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background bg-brand-mesh p-4 py-12">
            <div className="max-w-2xl w-full">
                {/* Header Section */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-primary to-accent mb-4 shadow-lg">
                        <Ticket className="h-8 w-8 text-white" />
                    </div>
                    <h1 className="text-size-page-title mb-2 bg-gradient-to-r from-brand-blue-light to-brand-blue-dark bg-clip-text text-transparent">
                        Submit a Support Ticket
                    </h1>
                    <p className="text-muted-foreground text-lg">
                        {chatbotName ? (
                            <>Get help from <span className="font-semibold text-foreground">{chatbotName}</span></>
                        ) : (
                            "We're here to help you"
                        )}
                    </p>
                </div>

                <Card className="shadow-2xl border-0">
                    <CardHeader className="space-y-1 pb-6">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MessageSquare className="h-4 w-4" />
                            <span>Fill out the form below and we'll get back to you shortly</span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {error && <FormError className="mb-6">{error}</FormError>}

                        {!chatbotId ? (
                            <div className="text-center py-8">
                                <AlertCircle className="h-12 w-12 text-destructive mx-auto mb-4" />
                                <p className="text-muted-foreground">Invalid link. Please use the correct support ticket link.</p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="name" className="flex items-center gap-2">
                                            <UserIcon className="h-4 w-4 text-muted-foreground" />
                                            Your Name
                                        </Label>
                                        <Input
                                            id="name"
                                            required
                                            placeholder="John Doe"
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                            className="h-11"
                                            disabled={!!nameParam}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email" className="flex items-center gap-2">
                                            <Mail className="h-4 w-4 text-muted-foreground" />
                                            Email Address
                                        </Label>
                                        <Input
                                            id="email"
                                            type="email"
                                            required
                                            placeholder="john@example.com"
                                            value={formData.email}
                                            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                            className="h-11"
                                            disabled={!!emailParam}
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="subject" className="text-base">
                                        Subject
                                    </Label>
                                    <Input
                                        id="subject"
                                        required
                                        placeholder="Brief summary of your issue"
                                        value={formData.subject}
                                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                                        className="h-11"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="description" className="text-base">
                                        Message
                                    </Label>
                                    <Textarea
                                        id="description"
                                        required
                                        placeholder="Please describe your issue in detail. The more information you provide, the better we can help you."
                                        rows={6}
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="resize-none"
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Be as specific as possible to help us resolve your issue quickly.
                                    </p>
                                </div>

                                <div className="pt-2">
                                    <Button
                                        type="submit"
                                        className="w-full h-12 text-base font-semibold shadow-lg hover:shadow-xl transition-all"
                                        disabled={submitting}
                                    >
                                        {submitting ? (
                                            <>
                                                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                                Submitting Ticket...
                                            </>
                                        ) : (
                                            <>
                                                <Send className="mr-2 h-5 w-5" />
                                                Submit Ticket
                                            </>
                                        )}
                                    </Button>
                                </div>

                                <div className="text-center pt-4">
                                    <p className="text-xs text-muted-foreground">
                                        🔒 Your information is secure and will only be used to respond to your ticket.
                                    </p>
                                </div>
                            </form>
                        )}
                    </CardContent>
                </Card>

                {/* Footer */}
                <div className="text-center mt-8">
                    <p className="text-sm text-muted-foreground">
                        Need immediate assistance?{" "}
                        <a href="/#faq" className="text-brand-blue hover:underline">
                            Check our FAQ
                        </a>{" "}
                        or{" "}
                        <a href="/contact" className="text-brand-blue hover:underline">
                            contact us
                        </a>{" "}
                        directly.
                    </p>
                </div>
            </div>
        </div>
    );
}
