"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Header } from "@/components/boty/header"
import { Footer } from "@/components/boty/footer"
import { readApiResponse } from "@/lib/api-response"

type Account = { id: string; email: string; name: string; phone: string; defaultAddress: string }
type CustomerOrder = { orderNumber: string; status: string; deliveryStatus: string; paymentMethod: string; paymentStatus: string; trackingNote?: string | null; deliveryProvider?: string | null; deliveryPersonName?: string | null; deliveryTrackingCode?: string | null; currencyCode: string; totalAmount: number | string; createdAt: string }

export default function AccountPage() {
  const router = useRouter()
  const [nextDestination, setNextDestination] = useState<string | null>(null)
  const [account, setAccount] = useState<Account | null>(null)
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [mode, setMode] = useState<"login" | "register">("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [address, setAddress] = useState("")
  const [busy, setBusy] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [notice, setNotice] = useState("")

  const loadAccount = useCallback(async () => {
    const response = await fetch("/api/storefront/account/me", { cache: "no-store" })
    let payload: { account: Account }
    try { payload = await readApiResponse<{ account: Account } & { success?: boolean; message?: string }>(response) }
    catch { return false }
    setAccount(payload.account); setName(payload.account.name); setPhone(payload.account.phone); setAddress(payload.account.defaultAddress)
    const orderResponse = await fetch("/api/storefront/account/orders", { cache: "no-store" })
    try { const orderPayload = await readApiResponse<{ orders: CustomerOrder[] } & { success?: boolean; message?: string }>(orderResponse); setOrders(orderPayload.orders) } catch { setOrders([]) }
    return true
  }, [])
  useEffect(() => {
    setNextDestination(new URLSearchParams(window.location.search).get("next"))
    loadAccount().catch(() => {}).finally(() => setBusy(false))
  }, [loadAccount])

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("")
    try {
      const data = mode === "login" ? { email, password } : { email, password, name, phone, address }
      const response = await fetch(`/api/storefront/account/${mode}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) })
      await readApiResponse(response)
      const destination = nextDestination
      if (destination?.startsWith("/") && !destination.startsWith("//")) router.push(destination)
      else { await loadAccount(); setNotice("You’re signed in.") }
    } catch (err) { setError(err instanceof Error ? err.message : "Could not sign in.") }
    finally { setSaving(false) }
  }
  async function saveAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("")
    try {
      const response = await fetch("/api/storefront/account/me", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, phone, defaultAddress: address }) })
      const payload = await readApiResponse<{ account: Account } & { success?: boolean; message?: string }>(response)
      setAccount(payload.account); setNotice("Profile and delivery address saved.")
    } catch (err) { setError(err instanceof Error ? err.message : "Could not save profile.") }
    finally { setSaving(false) }
  }
  async function logout() { await fetch("/api/storefront/account/me", { method: "DELETE" }); setAccount(null); setOrders([]); setNotice("You’re signed out.") }

  return <main className="min-h-screen"><Header /><section className="mx-auto max-w-4xl px-6 pb-24 pt-36">
    <div className="mb-8"><p className="text-sm uppercase tracking-[0.3em] text-primary">Boty customer account</p><h1 className="mt-2 font-serif text-4xl">{account ? `Welcome, ${account.name}` : "Sign in or create an account"}</h1></div>
    {busy ? <p className="text-muted-foreground">Loading your account…</p> : account ? <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
      <form onSubmit={saveAccount} className="h-fit space-y-4 rounded-3xl border border-border bg-card p-6"><h2 className="font-serif text-2xl">Profile & delivery</h2><p className="text-sm text-muted-foreground">{account.email}</p><label className="block text-sm">Name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" /></label><label className="block text-sm">Phone<input required type="tel" maxLength={40} value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" /></label><label className="block text-sm">Default delivery address<textarea required minLength={5} maxLength={1000} rows={4} value={address} onChange={e => setAddress(e.target.value)} className="mt-1 w-full resize-y rounded-lg border border-border bg-background px-3 py-2.5" /></label><button disabled={saving} className="w-full rounded-full bg-primary py-3 text-primary-foreground disabled:opacity-50">{saving ? "Saving…" : "Save details"}</button><button type="button" onClick={() => void logout()} className="w-full py-2 text-sm text-muted-foreground underline">Sign out</button></form>
      <div className="rounded-3xl border border-border bg-card p-6"><div className="mb-5 flex items-center justify-between"><h2 className="font-serif text-2xl">Your orders</h2><Link href="/shop" className="text-sm text-primary underline">Shop products</Link></div>{orders.length === 0 ? <p className="py-8 text-center text-sm text-muted-foreground">Your website orders will appear here.</p> : <div className="space-y-3">{orders.map(order => <Link key={order.orderNumber} href={`/order/${encodeURIComponent(order.orderNumber)}`} className="block rounded-2xl border border-border bg-background p-4 hover:border-primary/50"><div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{order.orderNumber}</span><span className="rounded-full bg-primary/10 px-3 py-1 text-xs text-primary">{order.deliveryStatus.replaceAll("_", " ")}</span></div><p className="mt-2 text-sm text-muted-foreground">{order.status.replaceAll("_", " ")} · {new Date(order.createdAt).toLocaleDateString()}</p><p className="mt-1 text-xs text-muted-foreground">{order.paymentMethod === "MYANMYANPAY" ? "MyanMyanPay" : "Cash on delivery"} · {order.paymentStatus.replaceAll("_", " ")}</p>{(order.deliveryPersonName || order.deliveryTrackingCode) && <p className="mt-2 text-xs text-muted-foreground">{[order.deliveryProvider, order.deliveryPersonName, order.deliveryTrackingCode].filter(Boolean).join(" · ")}</p>}{order.trackingNote && <p className="mt-2 text-sm">{order.trackingNote}</p>}<p className="mt-2 text-sm font-medium">{Number(order.totalAmount).toLocaleString()} {order.currencyCode}</p><p className="mt-2 text-xs text-primary underline">View delivery and payment details</p></Link>)}</div>}</div>
    </div> : <div className="mx-auto max-w-md rounded-3xl border border-border bg-card p-6 sm:p-8"><div className="mb-6 grid grid-cols-2 rounded-full bg-background p-1"><button type="button" onClick={() => setMode("login")} className={`rounded-full py-2 text-sm ${mode === "login" ? "bg-foreground text-background" : "text-muted-foreground"}`}>Sign in</button><button type="button" onClick={() => setMode("register")} className={`rounded-full py-2 text-sm ${mode === "register" ? "bg-foreground text-background" : "text-muted-foreground"}`}>Create account</button></div><form onSubmit={submitAuth} className="space-y-4">{mode === "register" && <><label className="block text-sm">Name<input required maxLength={120} value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" /></label><label className="block text-sm">Phone<input required type="tel" maxLength={40} value={phone} onChange={e => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" /></label><label className="block text-sm">Delivery address<textarea required minLength={5} maxLength={1000} rows={3} value={address} onChange={e => setAddress(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" /></label></>}<label className="block text-sm">Email<input required type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" /></label><label className="block text-sm">Password<input required type="password" minLength={mode === "register" ? 10 : 1} maxLength={128} autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5" />{mode === "register" && <span className="mt-1 block text-xs text-muted-foreground">Use at least 10 characters.</span>}</label><button disabled={saving} className="w-full rounded-full bg-primary py-3 text-primary-foreground disabled:opacity-50">{saving ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button></form><p className="mt-4 text-xs text-muted-foreground">Your account is connected to this Boty store. Passwords are securely hashed on Kanitt.</p></div>}
    {error && <p role="alert" className="mt-5 text-sm text-destructive">{error}</p>}{notice && <p role="status" className="mt-5 text-sm text-primary">{notice}</p>}
  </section><Footer /></main>
}
