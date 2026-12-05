import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { callKanittStorefront, storefrontJson } from "@/lib/storefront-proxy"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const session = (await cookies()).get("boty_store_session")?.value
    const result = await callKanittStorefront("/storefront/orders", { method: "POST", body, session })
    return storefrontJson(result.payload, result.status)
  } catch {
    return NextResponse.json({ success: false, message: "The checkout request was invalid. Please review your cart and try again." }, { status: 400 })
  }
}
