import { cookies } from "next/headers"
import { callKanittStorefront, storefrontJson } from "@/lib/storefront-proxy"

export async function GET(_request: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  try {
    const { orderNumber } = await params
    const session = (await cookies()).get("boty_store_session")?.value
    const result = await callKanittStorefront(`/storefront/orders/${encodeURIComponent(orderNumber)}`, { session })
    return storefrontJson(result.payload, result.status)
  } catch {
    return Response.json({ success: false, message: "Could not retrieve this order." }, { status: 502 })
  }
}
