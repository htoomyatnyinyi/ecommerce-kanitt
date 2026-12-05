import { callKanittStorefront, storefrontJson } from "@/lib/storefront-proxy"

export async function GET() {
  const result = await callKanittStorefront("/storefront/products")
  return storefrontJson(result.payload, result.status)
}
