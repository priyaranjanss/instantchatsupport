import { NextResponse } from "next/server";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

function unavailable() {
  return NextResponse.json(
    { error: "Store cart API is not available. Use the knowledge base." },
    { status: 410, headers: corsHeaders }
  );
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export const GET = unavailable;
export const POST = unavailable;
export const PUT = unavailable;
export const DELETE = unavailable;
