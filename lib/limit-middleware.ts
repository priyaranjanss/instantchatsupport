import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "./middleware";
import {
    checkChatbotLimit,
    checkConversationLimit,
    checkAiResponseLimit,
    checkLeadLimit
} from "./subscription";

/**
 * Chatbot creation limit check
 */
export async function requireChatbotLimit(request: NextRequest) {
    const user = await requireAuth(request);
    const check = await checkChatbotLimit(user.userId);

    if (!check.canCreate) {
        return NextResponse.json(
            {
                error: check.error,
                currentCount: check.currentCount,
                maxAllowed: check.maxAllowed,
                plan: check.plan,
                limitType: "chatbot",
            },
            { status: 403 }
        );
    }

    return user;
}

/**
 * Monthly conversation limit check
 */
export async function requireConversationLimit(request: NextRequest) {
    const user = await requireAuth(request);
    const check = await checkConversationLimit(user.userId);

    if (!check.canCreate) {
        return NextResponse.json(
            {
                error: check.error,
                currentCount: check.currentCount,
                maxAllowed: check.maxAllowed,
                plan: check.plan,
                resetDate: check.resetDate,
                limitType: "conversation",
            },
            { status: 403 }
        );
    }

    return user;
}

/**
 * AI response limit check
 */
export async function requireAiResponseLimit(request: NextRequest) {
    const user = await requireAuth(request);
    const check = await checkAiResponseLimit(user.userId);

    if (!check.canSend) {
        return NextResponse.json(
            {
                error: check.error,
                currentCount: check.currentCount,
                maxAllowed: check.maxAllowed,
                plan: check.plan,
                resetDate: check.resetDate,
                limitType: "ai_response",
            },
            { status: 403 }
        );
    }

    return user;
}

/**
 * Lead creation limit check
 */
export async function requireLeadLimit(request: NextRequest) {
    const user = await requireAuth(request);
    const check = await checkLeadLimit(user.userId);

    if (!check.canCreate) {
        return NextResponse.json(
            {
                error: check.error,
                currentCount: check.currentCount,
                maxAllowed: check.maxAllowed,
                plan: check.plan,
                resetDate: check.resetDate,
                limitType: "lead",
            },
            { status: 403 }
        );
    }

    return user;
}

/**
 * Helper: Check if result is NextResponse
 */
export function isLimitError(result: any): result is NextResponse {
    return result instanceof NextResponse;
}
