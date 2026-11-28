"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import PortalFrame from "@/components/site/portal-frame";
import { Field } from "@/components/console/page";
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
    const [accessToken, setAccessToken] = useState("");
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

        const { data, error: apiError } = await requestJson<{ accessToken?: string }>(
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
            setAccessToken(data?.accessToken || "");
            setSubmitted(true);
        }
        setSubmitting(false);
    };

    if (!chatbotId) {
        return (
            <PortalFrame
                width="regular"
                title="Open this page from a chat"
                description="A ticket needs the website's chatbot. The chat widget opens this form with that link."
            >
                <p className="text-sm leading-6 text-muted-foreground">
                    If you are contacting Instant Chat Support itself, use the contact page. To check a ticket you already opened, use the access code from the confirmation email.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                    <Button asChild>
                        <Link href="/contact">Contact Instant Chat Support</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/my-tickets">Track a ticket</Link>
                    </Button>
                </div>
            </PortalFrame>
        );
    }

    if (loading) {
        return (
            <PortalFrame>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                </div>
            </PortalFrame>
        );
    }

    if (submitted) {
        return (
            <PortalFrame
                context={chatbotName}
                title="Ticket received"
                description={`Thanks, ${formData.name || "there"}. We emailed the access code to ${formData.email}. The ${chatbotName ?? "support"} team will reply there.`}
            >
                {accessToken ? (
                    <p className="mb-4 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
                        Access code: <span className="font-medium">{accessToken}</span>
                    </p>
                ) : null}
                <div className="flex flex-wrap gap-3">
                    <Button asChild>
                        <Link href="/my-tickets">Track your tickets</Link>
                    </Button>
                    <Button variant="outline" onClick={() => window.location.reload()}>
                        Submit another ticket
                    </Button>
                </div>
            </PortalFrame>
        );
    }

    return (
        <PortalFrame
            context={chatbotName}
            title="Submit a support ticket"
            description={
                chatbotName
                    ? `Describe the issue and the ${chatbotName} team will get back to you by email.`
                    : "Describe the issue and the support team will get back to you by email."
            }
        >
            {!chatbotName ? (
                <FormError>{error ?? "This ticket link is not valid."}</FormError>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-border bg-white p-6">
                    {error && <FormError>{error}</FormError>}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Name" htmlFor="name">
                            <Input
                                id="name"
                                required
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                autoComplete="name"
                            />
                        </Field>
                        <Field label="Email" htmlFor="email">
                            <Input
                                id="email"
                                type="email"
                                required
                                value={formData.email}
                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                autoComplete="email"
                            />
                        </Field>
                    </div>
                    <Field label="Subject" htmlFor="subject">
                        <Input
                            id="subject"
                            required
                            placeholder="Short summary of the issue"
                            value={formData.subject}
                            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        />
                    </Field>
                    <Field label="Details" htmlFor="description" hint="Include order numbers or links if relevant.">
                        <Textarea
                            id="description"
                            required
                            rows={6}
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        />
                    </Field>
                    <div className="flex justify-end">
                        <Button type="submit" disabled={submitting}>
                            {submitting ? "Submitting…" : "Submit ticket"}
                        </Button>
                    </div>
                </form>
            )}
        </PortalFrame>
    );
}
