import { NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function unavailable() {
  return NextResponse.json(
    { error: "Store orders API is not available. Use the knowledge base." },
    { status: 410, headers: corsHeaders }
  );
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function GET() {
  return unavailable();
}

export async function POST() {
  return unavailable();
}
