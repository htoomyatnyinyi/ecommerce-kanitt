import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { callKanittStorefront, storefrontJson } from "@/lib/storefront-proxy"

const COOKIE_NAME = "boty_store_session"

async function forward(method: "GET" | "POST" | "PATCH", request: Request | null, action: string) {
  const cookieStore = await cookies()
  const session = cookieStore.get(COOKIE_NAME)?.value
  let body: unknown
  if (request) {
    try { body = await request.json() }
    catch { return NextResponse.json({ success: false, message: "Invalid request body. Please check the form and try again." }, { status: 400 }) }
  }
  const result = await callKanittStorefront(`/storefront/account/${action}`, { method, body, session })
  const response = storefrontJson({ success: result.payload.success, account: result.payload.account, orders: result.payload.orders, message: result.payload.message }, result.status)
  if (method === "POST" && result.status >= 200 && result.status < 300 && result.payload.token) response.cookies.set(COOKIE_NAME, result.payload.token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 })
  return response
}

type RouteContext = { params: Promise<{ action: string }> }
const validActions = new Set(["login", "register", "me", "orders"])

async function actionFor(context: RouteContext) {
  const { action } = await context.params
  return validActions.has(action) ? action : null
}

export async function POST(request: Request, context: RouteContext) {
  const action = await actionFor(context)
  if (action !== "login" && action !== "register") return NextResponse.json({ success: false, message: "Unknown account action." }, { status: 404 })
  return forward("POST", request, action)
}

export async function GET(_request: Request, context: RouteContext) {
  const action = await actionFor(context)
  if (action !== "me" && action !== "orders") return NextResponse.json({ success: false, message: "Unknown account action." }, { status: 404 })
  return forward("GET", null, action)
}

export async function PATCH(request: Request, context: RouteContext) {
  const action = await actionFor(context)
  if (action !== "me") return NextResponse.json({ success: false, message: "Unknown account action." }, { status: 404 })
  return forward("PATCH", request, action)
}

export async function DELETE() {
  const cookieStore = await cookies()
  cookieStore.delete(COOKIE_NAME)
  return NextResponse.json({ success: true })
}
