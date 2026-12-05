"use client"

import { useCallback, useEffect, useState, type FormEvent } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react"
import QRCode from "qrcode"
import { Header } from "@/components/boty/header"
import { Footer } from "@/components/boty/footer"
import { useCart } from "@/components/boty/cart-context"
import { readApiResponse } from "@/lib/api-response"

type AccountInfo = { name: string; phone: string; defaultAddress: string }
type PaymentMethod = "CASH_ON_DELIVERY" | "MYANMYANPAY"

export default function CartPage() {
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart, isHydrated } = useCart()
  const [account, setAccount] = useState<AccountInfo | null>(null)
  const [address, setAddress] = useState("")
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>(["CASH_ON_DELIVERY"])
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH_ON_DELIVERY")
  const [paymentQr, setPaymentQr] = useState("")
  const [paymentQrImage, setPaymentQrImage] = useState("")
  const [paymentAmount, setPaymentAmount] = useState(0)
  const [paymentExpiresAt, setPaymentExpiresAt] = useState<string | null>(null)
  const [note, setNote] = useState("")
  const [accountLoading, setAccountLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [orderNumber, setOrderNumber] = useState("")
  const currency = items[0]?.currencyCode || "MMK"

  const loadAccount = useCallback(async () => {
    try {
      const response = await fetch("/api/storefront/account/me", { cache: "no-store" })
      const payload = await readApiResponse<{ account: AccountInfo } & { success?: boolean; message?: string }>(response)
      setAccount(payload.account)
      setAddress(payload.account.defaultAddress || "")
    } catch {
      setAccount(null)
    } finally {
      setAccountLoading(false)
    }
  }, [])

  useEffect(() => { void loadAccount() }, [loadAccount])

  useEffect(() => {
    let active = true
    fetch("/api/storefront/products", { cache: "no-store" })
      .then(response => readApiResponse<{ paymentMethods?: PaymentMethod[] } & { success?: boolean; message?: string }>(response))
      .then(payload => { if (active) setPaymentMethods(payload.paymentMethods?.includes("MYANMYANPAY") ? ["MYANMYANPAY", "CASH_ON_DELIVERY"] : ["CASH_ON_DELIVERY"]) })
      .catch(() => { if (active) setPaymentMethods(["CASH_ON_DELIVERY"]) })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!paymentQr) { setPaymentQrImage(""); return }
    let active = true
    QRCode.toDataURL(paymentQr, { width: 280, margin: 1 })
      .then(url => { if (active) setPaymentQrImage(url) })
      .catch(() => { if (active) setPaymentQrImage("") })
    return () => { active = false }
  }, [paymentQr])

  async function placeOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitting(true)
    setError("")
    try {
      const response = await fetch("/api/storefront/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          deliveryAddress: address,
          note,
          paymentMethod,
          items: items.map(item => ({ productId: item.productId, variantId: item.variantId, quantity: item.quantity })),
        }),
      })
      const payload = await readApiResponse<{ order: { orderNumber: string; totalAmount?: number | string }; payment?: { qr?: string; amount?: number; expiresAt?: string } | null } & { success?: boolean; message?: string }>(response)
      setOrderNumber(payload.order.orderNumber)
      setPaymentQr(payload.payment?.qr || "")
      setPaymentAmount(Number(payload.payment?.amount ?? payload.order.totalAmount ?? subtotal))
      setPaymentExpiresAt(payload.payment?.expiresAt || null)
      clearCart()
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t place your order. Please try again.")
      if (err instanceof Error && err.message.toLowerCase().includes("sign in")) setAccount(null)
    } finally {
      setSubmitting(false)
    }
  }

  return <main className="min-h-screen bg-background">
    <Header />
    <section className="mx-auto max-w-7xl px-5 pb-24 pt-32 sm:px-8">
      <Link href="/shop" className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />Continue shopping</Link>
      {orderNumber ? <div className="mx-auto max-w-xl rounded-3xl border border-border bg-card p-8 text-center sm:p-12"><span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 text-primary"><ShoppingBag className="h-7 w-7" /></span><p className="mt-6 text-xs uppercase tracking-[0.25em] text-primary">Order placed</p><h1 className="mt-2 font-serif text-4xl">Thank you, {account?.name}</h1><p className="mt-3 text-muted-foreground">Your order <strong className="text-foreground">{orderNumber}</strong> was sent to the seller for confirmation.</p>{paymentQr ? <div className="mt-6 rounded-2xl border border-border bg-white p-5 text-slate-900"><p className="font-semibold">Scan with MyanMyanPay</p>{paymentQrImage ? <img src={paymentQrImage} alt="MyanMyanPay payment QR" className="mx-auto mt-3 h-64 w-64" /> : <p className="py-10 text-sm">Preparing payment QR…</p>}<p className="text-sm">Amount: {paymentAmount.toLocaleString()} {currency}</p>{paymentExpiresAt && <p className="mt-1 text-xs text-slate-500">QR expires {new Date(paymentExpiresAt).toLocaleString()}</p>}<p className="mt-2 text-xs text-slate-500">Payment will be verified before the seller confirms fulfillment.</p></div> : <p className="mt-3 text-sm text-muted-foreground">Cash is due when your order is delivered or picked up.</p>}<p className="mt-3 text-sm text-muted-foreground">Payment and delivery status will appear on your order page.</p><Link href={`/order/${encodeURIComponent(orderNumber)}`} className="mt-7 inline-flex rounded-full bg-primary px-7 py-3 text-primary-foreground">View order & payment status</Link></div> : <>
        <div className="mb-8 border-b border-border pb-6"><p className="text-xs uppercase tracking-[0.25em] text-primary">Your selection</p><h1 className="mt-2 font-serif text-4xl sm:text-5xl">Shopping cart</h1><p className="mt-2 text-sm text-muted-foreground">{itemCount} {itemCount === 1 ? "item" : "items"}</p></div>
        {!isHydrated ? <p className="py-12 text-center text-muted-foreground">Loading your cart…</p> : items.length === 0 ? <div className="rounded-3xl border border-dashed border-border bg-card/50 px-6 py-16 text-center"><ShoppingBag className="mx-auto h-10 w-10 text-muted-foreground/60" /><h2 className="mt-4 font-serif text-2xl">Your cart is empty</h2><p className="mt-2 text-sm text-muted-foreground">Explore the collection and add something you love.</p><Link href="/shop" className="mt-6 inline-flex rounded-full bg-primary px-7 py-3 text-primary-foreground">Browse products</Link></div> : <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="rounded-3xl border border-border bg-card px-4 sm:px-6">{items.map((item, index) => <article key={item.id} className={`grid grid-cols-[88px_minmax(0,1fr)] gap-4 py-5 sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:gap-6 ${index ? "border-t border-border" : ""}`}>
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted"><Image src={item.image || "/placeholder.svg"} alt={item.name} fill unoptimized className="object-cover" /></div>
            <div className="min-w-0"><Link href={`/product/${item.productId}`} className="font-serif text-lg font-medium hover:text-primary">{item.name}</Link><p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{item.description}</p><p className="mt-2 text-sm font-medium">{Number(item.price).toLocaleString()} {item.currencyCode}</p>
              <div className="mt-4 flex flex-wrap items-center gap-3"><div className="inline-flex items-center rounded-full border border-border"><button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} className="p-2.5 hover:text-primary" aria-label={`Decrease ${item.name} quantity`}><Minus className="h-3.5 w-3.5" /></button><span className="min-w-8 text-center text-sm tabular-nums">{item.quantity}</span><button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} className="p-2.5 hover:text-primary" aria-label={`Increase ${item.name} quantity`}><Plus className="h-3.5 w-3.5" /></button></div><button type="button" onClick={() => removeItem(item.id)} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive"><Trash2 className="h-3.5 w-3.5" />Remove</button></div>
            </div><p className="col-span-2 text-right text-sm font-semibold tabular-nums sm:col-span-1">{(Number(item.price) * item.quantity).toLocaleString()} {item.currencyCode}</p>
          </article>)}</div>

          <aside className="sticky top-28 rounded-3xl border border-border bg-card p-5 sm:p-6"><h2 className="font-serif text-2xl">Checkout</h2><div className="mt-5 space-y-3 border-b border-border pb-5 text-sm"><div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{subtotal.toLocaleString()} {currency}</span></div><div className="flex justify-between text-muted-foreground"><span>Delivery</span><span>Confirmed by seller</span></div><div className="flex justify-between pt-2 text-base font-semibold text-foreground"><span>Estimated total</span><span>{subtotal.toLocaleString()} {currency}</span></div></div><p className="mt-4 text-xs leading-relaxed text-muted-foreground">Kanitt verifies current prices and stock when you place the order. No payment is collected on this page.</p>
            {accountLoading ? <p className="mt-5 text-sm text-muted-foreground">Checking your account…</p> : !account ? <div className="mt-5 rounded-2xl border border-border bg-background p-4"><h3 className="font-medium">Sign in to continue</h3><p className="mt-1 text-sm text-muted-foreground">Your account saves your contact details and delivery address.</p><Link href="/account?next=%2Fcart" className="mt-4 block rounded-full bg-primary px-4 py-3 text-center text-sm font-medium text-primary-foreground">Sign in or create account</Link></div> : <form onSubmit={placeOrder} className="mt-5 space-y-3"><div className="rounded-2xl border border-border bg-background p-4"><div className="flex items-center gap-2 text-sm font-medium"><Truck className="h-4 w-4 text-primary" />Delivery details</div><p className="mt-1 text-xs text-muted-foreground">{account.name} · {account.phone}</p><textarea required minLength={5} maxLength={1000} value={address} onChange={event => setAddress(event.target.value)} placeholder="Full delivery address" rows={4} className="mt-3 w-full resize-y rounded-xl border border-border bg-card px-3 py-2.5 text-sm outline-none focus:border-primary" /><Link href="/account" className="mt-2 inline-block text-xs text-primary underline">Edit saved contact details</Link></div><fieldset className="space-y-2"><legend className="mb-2 text-sm font-medium">Payment method</legend>{paymentMethods.map(method => <label key={method} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${paymentMethod === method ? "border-primary bg-primary/5" : "border-border"}`}><input type="radio" name="paymentMethod" value={method} checked={paymentMethod === method} onChange={() => setPaymentMethod(method)} className="mt-1 accent-primary" /><span><span className="block text-sm font-medium">{method === "MYANMYANPAY" ? "MyanMyanPay MMQR" : "Cash on delivery"}</span><span className="mt-0.5 block text-xs text-muted-foreground">{method === "MYANMYANPAY" ? "Scan the QR code to pay. The seller confirms fulfillment after verified payment." : "Pay cash when the order is delivered or picked up."}</span></span></label>)}</fieldset><textarea maxLength={1000} value={note} onChange={event => setNote(event.target.value)} placeholder="Order note (optional)" rows={2} className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-primary" />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<button type="submit" disabled={submitting} className="w-full rounded-full bg-primary py-4 font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60">{submitting ? "Placing order…" : `Place order · ${subtotal.toLocaleString()} ${currency}`}</button></form>}
            {error && !account && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          </aside>
        </div>}
      </>}
    </section>
    <Footer />
  </main>
}
