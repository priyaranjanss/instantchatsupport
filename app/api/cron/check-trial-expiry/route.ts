import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { sendTrialExpiredEmail } from "@/lib/email";

/**
 * Cron Job: Trial süresi dolmuş kullanıcıları FREE ACTIVE plana geçirir
 * Vercel Cron: Her gün 00:00'da çalışmalı
 */
export async function GET(request: NextRequest) {
    try {
        const authError = assertCronAuthorized(request);
        if (authError) return authError;

        const now = new Date();

        // Trial süresi dolmuş subscriptionları bul
        const expiredTrials = await prisma.subscription.findMany({
            where: {
                status: "TRIALING",
                currentPeriodEnd: {
                    lte: now,
                },
            },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        name: true,
                    }
                }
            },
        });

        const updatedUsers = [];

        for (const sub of expiredTrials) {
            // FREE trial süresi dolmuş - erişimi kapat (CANCELED)
            await prisma.subscription.update({
                where: { id: sub.id },
                data: {
                    status: "CANCELED", // Trial bitince erişim yok
                    // Plan FREE kalır ama kullanıcı upgrade yapana kadar erişim yok
                },
            });

            updatedUsers.push({
                userId: sub.userId,
                email: sub.user.email,
                name: sub.user.name,
            });

            console.log(`✅ Trial expired for user ${sub.userId} (${sub.user.email}) - Access BLOCKED, upgrade required`);

            try {
                await sendTrialExpiredEmail(sub.user.email, sub.user.name);
            } catch (emailError) {
                console.error(`Failed to send trial expiry email to ${sub.user.email}:`, emailError);
            }
        }

        return NextResponse.json({
            success: true,
            message: `Processed ${expiredTrials.length} expired trials`,
            count: expiredTrials.length,
            users: updatedUsers,
            timestamp: now.toISOString(),
        });
    } catch (error: any) {
        console.error("❌ Trial expiry check error:", error);
        return NextResponse.json(
            {
                error: "Failed to check trial expiry",
                message: error.message,
            },
            { status: 500 }
        );
    }
}
