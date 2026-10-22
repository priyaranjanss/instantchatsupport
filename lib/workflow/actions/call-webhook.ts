import { safeFetch } from "@/lib/safe-fetch";

const MAX_RESPONSE_BYTES = 1024 * 1024;
const ALLOWED_METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);

export async function callWebhook(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { url, method, headers, body } = config;

    try {
        if (typeof url !== "string") throw new Error("Webhook URL is invalid");
        const verb = String(method || "POST").toUpperCase();
        if (!ALLOWED_METHODS.has(verb)) throw new Error("Unsupported webhook method");

        const stringHeaders: Record<string, string> = {};
        for (const [key, value] of Object.entries(headers || {})) {
            if (typeof value === "string") stringHeaders[key] = value;
        }

        const response = await safeFetch(url, {
            method: verb,
            headers: { "Content-Type": "application/json", ...stringHeaders },
            body: verb === "GET" ? undefined : JSON.stringify(body || triggerData.data),
            httpsOnly: true,
            maxBytes: MAX_RESPONSE_BYTES,
            timeoutMs: 10_000,
        });

        let data: unknown = response.text.slice(0, 10_000);
        try {
            data = JSON.parse(response.text);
        } catch {
            // Non-JSON replies are kept as truncated text.
        }

        return {
            success: response.ok,
            status: response.status,
            data,
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
