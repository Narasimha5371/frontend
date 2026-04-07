import { NextRequest } from "next/server";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export async function POST(request: NextRequest) {
  const token = request.headers.get("authorization") || "";
  if (!token.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ detail: "Missing auth token." }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const formData = await request.formData();

  const response = await fetch(`${API_BASE}/resume/upload`, {
    method: "POST",
    headers: {
      Authorization: token,
    },
    body: formData,
  });

  const payload = await response.text();
  return new Response(payload, {
    status: response.status,
    headers: {
      "Content-Type": response.headers.get("Content-Type") || "application/json",
    },
  });
}
