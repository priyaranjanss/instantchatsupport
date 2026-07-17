import { prisma } from "@/lib/prisma";

export interface WorkflowNode {
    id: string;
    type: "trigger" | "action" | "condition";
    data: {
        type: string; // e.g., "conversation.started", "send_email"
        config: Record<string, any>;
        label?: string;
    };
    position: { x: number; y: number };
}

export interface WorkflowEdge {
    id: string;
    source: string;
    target: string;
    type?: string;
}

export interface TriggerData {
    type: string;
    chatbotId: string;
    data: Record<string, any>;
}

/**
 * Execute a workflow
 */
export async function executeWorkflow(
    workflowId: string,
    triggerData: TriggerData
): Promise<void> {
    const workflow = await prisma.workflow.findUnique({
        where: { id: workflowId },
        include: { chatbot: true, user: true },
    });

    if (!workflow || !workflow.isActive) {
        return;
    }

    const startTime = Date.now();
    const executionPath: string[] = [];
    const results: Record<string, any> = {};

    try {
        const nodes = workflow.nodes as unknown as WorkflowNode[];
        const edges = workflow.edges as unknown as WorkflowEdge[];

        // Find trigger node
        const triggerNode = nodes.find((n) => n.type === "trigger");
        if (!triggerNode) {
            throw new Error("No trigger node found");
        }

        executionPath.push(triggerNode.id);

        // Execute nodes in order following edges
        let currentNodeId = triggerNode.id;
        const visited = new Set<string>();

        while (currentNodeId && !visited.has(currentNodeId)) {
            visited.add(currentNodeId);

            const node = nodes.find((n) => n.id === currentNodeId);
            if (!node) break;

            // Execute action nodes
            if (node.type === "action") {
                executionPath.push(node.id);
                const result = await executeAction(node, triggerData, workflow);
                results[node.id] = result;
            }

            // Find next node
            const nextEdge = edges.find((e) => e.source === currentNodeId);
            currentNodeId = nextEdge?.target || "";
        }

        // Update workflow stats
        await prisma.workflow.update({
            where: { id: workflowId },
            data: {
                lastExecutedAt: new Date(),
                executionCount: { increment: 1 },
            },
        });

        // Log execution
        await prisma.workflowExecution.create({
            data: {
                workflowId,
                status: "success",
                triggerData: triggerData as any,
                executionPath: executionPath as any,
                result: results as any,
            },
        });
    } catch (error: any) {
        // Log failed execution
        await prisma.workflowExecution.create({
            data: {
                workflowId,
                status: "failed",
                triggerData: triggerData as any,
                executionPath: executionPath as any,
                error: error.message,
            },
        });

        console.error(`Workflow ${workflowId} execution failed:`, error);
    }
}

/**
 * Execute a single action node
 */
async function executeAction(
    node: WorkflowNode,
    triggerData: TriggerData,
    workflow: any
): Promise<any> {
    const { type, config } = node.data;

    // Import and execute the appropriate action handler
    switch (type) {
        case "send_email":
            const { sendEmail } = await import("./actions/send-email");
            return await sendEmail(config, triggerData, workflow);

        case "send_notification":
            const { sendNotification } = await import("./actions/send-notification");
            return await sendNotification(config, triggerData, workflow);

        case "send_message":
            const { sendMessage } = await import("./actions/send-message");
            return await sendMessage(config, triggerData, workflow);

        case "create_lead":
            const { createLead } = await import("./actions/create-lead");
            return await createLead(config, triggerData, workflow);

        case "call_webhook":
            const { callWebhook } = await import("./actions/call-webhook");
            return await callWebhook(config, triggerData, workflow);

        case "wait_minutes":
            const { waitMinutes } = await import("./actions/wait");
            return await waitMinutes(config, triggerData, workflow);

        default:
            console.warn(`Unknown action type: ${type}`);
            return { success: false, message: "Unknown action type" };
    }
}

/**
 * Trigger workflows based on an event
 */
export async function triggerWorkflows(
    triggerType: string,
    data: Record<string, any>
): Promise<void> {
    const { chatbotId, userId } = data;

    // Find all active workflows with this trigger type
    const workflows = await prisma.workflow.findMany({
        where: {
            isActive: true,
            ...(chatbotId && { chatbotId }),
            ...(userId && { userId }),
        },
    });

    // Filter workflows that have matching trigger
    const matchingWorkflows = workflows.filter((workflow) => {
        const nodes = workflow.nodes as unknown as WorkflowNode[];
        const triggerNode = nodes.find(
            (n) => n.type === "trigger" && n.data.type === triggerType
        );
        return !!triggerNode;
    });

    // Execute each matching workflow
    for (const workflow of matchingWorkflows) {
        await executeWorkflow(workflow.id, {
            type: triggerType,
            chatbotId: chatbotId || workflow.chatbotId,
            data,
        });
    }
}
