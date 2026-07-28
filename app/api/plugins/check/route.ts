import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic'; // Ensure this is not cached at build time

/**
 * Plug-and-play feature discovery: a plugin counts as available once its
 * dashboard page exists in the file system.
 */
export async function GET() {
    const hasWorkflows = fs.existsSync(
        path.join(process.cwd(), 'app/dashboard/workflows/page.tsx')
    );
    return NextResponse.json({ workflows: hasWorkflows });
}
