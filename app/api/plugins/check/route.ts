import { NextResponse } from 'next/server';
import { getAvailablePlugins } from '@/lib/plugin-discovery';

export const dynamic = 'force-dynamic'; // Ensure this is not cached at build time

export async function GET() {
    const plugins = getAvailablePlugins();
    return NextResponse.json(plugins);
}
