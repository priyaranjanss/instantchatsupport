export async function waitMinutes(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { minutes } = config;

    // Note: In a real implementation, this would use a job queue
    // For now, we'll just return a success message
    return {
        success: true,
        message: `Would wait ${minutes} minutes (job queue needed for actual delay)`,
    };
}

export async function waitHours(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { hours } = config;

    return {
        success: true,
        message: `Would wait ${hours} hours (job queue needed for actual delay)`,
    };
}
