export async function readApiResponse<T extends { success?: boolean; message?: string }>(response: Response): Promise<T> {
  const text = await response.text()
  if (!text.trim()) throw new Error(`The storefront returned an empty response (HTTP ${response.status}). Please try again.`)
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error(`The storefront returned an invalid response (HTTP ${response.status}). Please try again.`)
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`The storefront returned an invalid response (HTTP ${response.status}). Please try again.`)
  const payload = parsed as T
  if (!response.ok || payload.success === false) throw new Error(payload.message || `The request failed (HTTP ${response.status}).`)
  return payload
}
