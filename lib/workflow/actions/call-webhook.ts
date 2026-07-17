export async function callWebhook(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { url, method, headers, body } = config;

    try {
        const response = await fetch(url, {
            method: method || "POST",
            headers: {
                "Content-Type": "application/json",
                ...headers,
            },
            body: JSON.stringify(body || triggerData.data),
        });

        const data = await response.json();

        return {
            success: response.ok,
            status: response.status,
            data,
        };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
