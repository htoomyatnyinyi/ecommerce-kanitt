import { NextResponse } from "next/server"

export type KanittPayload = { success?: boolean; message?: string; token?: string; account?: unknown; orders?: unknown; products?: unknown; currencyCode?: string; order?: unknown; [key: string]: unknown }

export async function callKanittStorefront(path: string, options: { method?: "GET" | "POST" | "PATCH"; body?: unknown; session?: string } = {}) {
  const apiBase = process.env.KANITT_API_BASE_URL?.replace(/\/$/, "")
  const apiKey = process.env.KANITT_STOREFRONT_API_KEY
  if (!apiBase || !apiKey) {
    return { status: 503, payload: { success: false, message: "Storefront is not connected to Kanitt. Check the server environment settings." } satisfies KanittPayload }
  }
  let upstream: Response
  try {
    upstream = await fetch(`${apiBase}${path}`, {
      method: options.method || "GET",
      headers: {
        "x-api-key": apiKey,
        ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
        ...(options.session ? { authorization: `Bearer ${options.session}` } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      cache: "no-store",
    })
  } catch {
    return { status: 502, payload: { success: false, message: "Could not connect to the Kanitt API. Check KANITT_API_BASE_URL and try again." } satisfies KanittPayload }
  }

  const text = await upstream.text()
  if (!text.trim()) {
    return { status: upstream.ok ? 502 : upstream.status, payload: { success: false, message: `Kanitt returned an empty response (HTTP ${upstream.status}). Check the API service logs.` } satisfies KanittPayload }
  }
  try {
    const parsed: unknown = JSON.parse(text)
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Expected a JSON object.")
    const raw = parsed as Record<string, unknown>
    if (
      "data" in raw &&
      raw.data &&
      typeof raw.data === "object" &&
      !Array.isArray(raw.data)
    ) {
      return {
        status: upstream.status,
        payload: {
          ...(raw.data as Record<string, unknown>),
          ...(typeof raw.success === "boolean" ? { success: raw.success } : {}),
          ...(raw.meta != null ? { meta: raw.meta } : {}),
          ...(raw.message != null ? { message: String(raw.message) } : {}),
        } as KanittPayload,
      }
    }
    return { status: upstream.status, payload: parsed as KanittPayload }
  } catch {
    return { status: upstream.ok ? 502 : upstream.status, payload: { success: false, message: `Kanitt returned a non-JSON response (HTTP ${upstream.status}). Check that KANITT_API_BASE_URL points to the Kanitt API.` } satisfies KanittPayload }
  }
}

export function storefrontJson(payload: KanittPayload, status: number) {
  return NextResponse.json(payload, { status })
}
