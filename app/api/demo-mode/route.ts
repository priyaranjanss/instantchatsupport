import { NextResponse } from "next/server";

export async function GET() {
  // Check if DEMO environment variable is set to true
  const isDemoMode = process.env.DEMO === 'true' || process.env.DEMO === '1' || process.env.DEMO === 'yes';
  
  return NextResponse.json({
    isDemoMode
  });
}

