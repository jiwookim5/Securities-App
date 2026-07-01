import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const apiUrl = process.env.AI_API_URL ?? "http://127.0.0.1:8000";
  const sharedSecret = process.env.AI_SHARED_SECRET;
  const timeoutMs = Number(process.env.AI_API_TIMEOUT_MS ?? 30000);
  const body = await request.json();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const headers: Record<string, string> = { "Content-Type": "application/json" };

  if (sharedSecret) {
    headers["X-AI-Shared-Secret"] = sharedSecret;
  }

  try {
    const response = await fetch(`${apiUrl.replace(/\/$/, "")}/chat`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });

    if (!response.ok) {
      return NextResponse.json(
        { error: `AI runtime returned ${response.status}` },
        { status: 502 },
      );
    }

    return NextResponse.json(await response.json());
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return NextResponse.json({ error: "AI runtime timed out" }, { status: 504 });
    }

    return NextResponse.json({ error: "AI runtime is unavailable" }, { status: 503 });
  } finally {
    clearTimeout(timeout);
  }
}
