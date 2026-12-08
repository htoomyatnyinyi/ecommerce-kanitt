"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import QRCode from "qrcode"
import { Header } from "@/components/boty/header"
import { Footer } from "@/components/boty/footer"
import { readApiResponse } from "@/lib/api-response"

type Order = {
  orderNumber: string
  status: string
  deliveryStatus: string
  deliveryAddress: string | null
  trackingNote?: string | null
  deliveryProvider?: string | null
  deliveryPersonName?: string | null
  deliveryPersonPhone?: string | null
  deliveryTrackingCode?: string | null
  deliveryAssignedAt?: string | null
  deliveredAt?: string | null
  paymentMethod: string
  paymentStatus: string
  paymentQrPayload?: string | null
  paymentTransactionRefId?: string | null
  paymentExpiresAt?: string | null
  paymentPaidAt?: string | null
  currencyCode: string
  totalAmount: number | string
  items: Array<{ name: string; variantName?: string; quantity: number; price: number | string }>
}

const deliveryStages = ["NOT_DISPATCHED", "PACKING", "OUT_FOR_DELIVERY", "DELIVERED"]

export default function OrderStatusPage() {
  const { orderNumber } = useParams<{ orderNumber: string }>()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState("")
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const [paymentQrImage, setPaymentQrImage] = useState("")
  const [deliveryNotice, setDeliveryNotice] = useState("")
  const previousDeliveryState = useRef<string | null>(null)

  const refresh = useCallback(async () => {
    setError("")
    try {
      const response = await fetch(`/api/storefront/orders/${encodeURIComponent(orderNumber)}`, { cache: "no-store" })
      const payload = await readApiResponse<{ order: Order } & { success?: boolean; message?: string }>(response)
      setOrder(payload.order)
      setUpdatedAt(new Date())
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not retrieve order.")
    }
  }, [orderNumber])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => void refresh(), 30000)
    return () => window.clearInterval(timer)
  }, [refresh])

  useEffect(() => {
    if (!order) return
    const state = `${order.deliveryStatus}|${order.deliveryPersonName || ""}|${order.deliveryPersonPhone || ""}|${order.deliveryTrackingCode || ""}|${order.trackingNote || ""}|${order.paymentStatus}`
    if (previousDeliveryState.current !== null && previousDeliveryState.current !== state) {
      setDeliveryNotice(`Order update: ${order.deliveryStatus.replaceAll("_", " ")}${order.deliveryPersonName ? ` · ${order.deliveryPersonName}` : ""}${order.deliveryTrackingCode ? ` · Tracking ${order.deliveryTrackingCode}` : ""}${order.paymentStatus === "PAID" ? " · Payment received" : ""}`)
    }
    previousDeliveryState.current = state
  }, [order])

  useEffect(() => {
    if (!order?.paymentQrPayload || order.paymentStatus !== "PENDING") { setPaymentQrImage(""); return }
    let active = true
    QRCode.toDataURL(order.paymentQrPayload, { width: 280, margin: 1 }).then(url => { if (active) setPaymentQrImage(url) }).catch(() => { if (active) setPaymentQrImage("") })
    return () => { active = false }
  }, [order?.paymentQrPayload, order?.paymentStatus])

  const currentStage = order?.deliveryStatus === "PICKED_UP" ? deliveryStages.length : deliveryStages.indexOf(order?.deliveryStatus || "")

  return <main className="min-h-screen">
    <Header />
    <section className="mx-auto max-w-3xl px-6 pb-24 pt-36">
      <h1 className="font-serif text-4xl">Order status</h1>
      <p className="mt-2 text-muted-foreground">Reference: {orderNumber}</p>
      {error && <div role="alert" className="mt-8 rounded-xl border border-destructive/30 p-5"><p className="text-destructive">{error}</p>{error.toLowerCase().includes("sign in") && <Link href={`/account?next=${encodeURIComponent(`/order/${orderNumber}`)}`} className="mt-3 inline-block text-sm text-primary underline">Sign in to view this order</Link>}</div>}
      {!order && !error && <p className="mt-8 text-muted-foreground">Looking up your order…</p>}
      {order && <div className="mt-8 rounded-3xl border border-border bg-card p-6 sm:p-8">
        {deliveryNotice && <p role="status" className="mb-5 rounded-xl border border-primary/30 bg-primary/10 p-3 text-sm text-primary">{deliveryNotice}</p>}
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm text-muted-foreground">Order</p><p className="text-xl font-semibold">{order.orderNumber}</p></div><span className="rounded-full bg-primary/10 px-4 py-2 text-sm text-primary">{order.status.replaceAll("_", " ")}</span></div>
        {order.deliveryAddress && <div className="mt-5 rounded-xl border border-border p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Delivering to</p><p className="mt-1 whitespace-pre-wrap text-sm">{order.deliveryAddress}</p><Link href="/account" className="mt-2 inline-block text-xs text-primary underline">Manage saved address</Link></div>}
        <div className="mt-5 rounded-xl border border-border p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Payment</p><p className="mt-1 font-medium">{order.paymentMethod === "MYANMYANPAY" ? "MyanMyanPay MMQR" : "Cash on delivery"} · {order.paymentStatus.replaceAll("_", " ")}</p>{order.paymentTransactionRefId && <p className="mt-1 text-xs text-muted-foreground">Transaction reference: {order.paymentTransactionRefId}</p>}{order.paymentStatus === "PENDING" && order.paymentQrPayload && <div className="mt-4 rounded-xl bg-white p-4 text-center text-slate-900"><p className="text-sm font-semibold">Scan to pay {Number(order.totalAmount).toLocaleString()} {order.currencyCode}</p>{paymentQrImage ? <img src={paymentQrImage} alt="MyanMyanPay payment QR" className="mx-auto mt-3 h-64 w-64" /> : <p className="py-8 text-sm">Preparing QR…</p>}{order.paymentExpiresAt && <p className="mt-2 text-xs text-slate-500">QR expires {new Date(order.paymentExpiresAt).toLocaleString()}</p>}<p className="mt-2 text-xs text-slate-500">Payment status is checked automatically every 30 seconds.</p></div>}</div>
        <h2 className="mt-7 font-serif text-xl">Delivery progress</h2>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{deliveryStages.map((stage, index) => {
          const reached = index <= currentStage
          return <div key={stage} className={`rounded-xl border p-3 text-center text-xs ${reached ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground"}`}><span className="mb-1 block">{reached ? "✓" : index + 1}</span>{stage.replaceAll("_", " ")}</div>
        })}</div>
        {order.deliveryStatus === "PICKED_UP" && <p className="mt-3 rounded-xl bg-primary/10 p-3 text-sm text-primary">Order picked up</p>}
        {(order.deliveryPersonName || order.deliveryProvider || order.deliveryTrackingCode) && <div className="mt-4 rounded-xl border border-border p-4"><p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Delivery contact</p>{order.deliveryProvider && <p className="mt-2 text-sm font-medium">{order.deliveryProvider}</p>}{order.deliveryPersonName && <p className="mt-1 text-sm">{order.deliveryPersonName}{order.deliveryPersonPhone ? ` · ${order.deliveryPersonPhone}` : ""}</p>}{order.deliveryTrackingCode && <p className="mt-2 text-sm">Tracking code: <span className="font-mono font-semibold">{order.deliveryTrackingCode}</span></p>}{order.deliveryAssignedAt && <p className="mt-1 text-xs text-muted-foreground">Assigned {new Date(order.deliveryAssignedAt).toLocaleString()}</p>}</div>}
        <div className="mt-3 flex items-start justify-between gap-3"><p className="text-sm text-muted-foreground">Current delivery status: <strong className="text-foreground">{order.deliveryStatus.replaceAll("_", " ")}</strong>{order.trackingNote && <span className="mt-1 block text-foreground">{order.trackingNote}</span>}</p><button type="button" onClick={() => void refresh()} className="shrink-0 text-xs text-primary underline">Refresh</button></div>
        {updatedAt && <p className="mt-2 text-xs text-muted-foreground">Updated {updatedAt.toLocaleTimeString()} · automatic refresh every 30 seconds</p>}
        <div className="my-6 border-t border-border" />
        {order.items.map((item, index) => <div key={`${item.name}-${index}`} className="flex justify-between gap-4 py-2 text-sm"><span>{item.name}{item.variantName ? ` · ${item.variantName}` : ""} × {item.quantity}</span><span>{(Number(item.price) * item.quantity).toLocaleString()} {order.currencyCode}</span></div>)}
        <div className="mt-4 flex justify-between border-t border-border pt-4 font-semibold"><span>Total</span><span>{Number(order.totalAmount).toLocaleString()} {order.currencyCode}</span></div>
        <p className="mt-6 text-sm text-muted-foreground">The seller confirms and updates delivery progress from Kanitt POS → Storefront → Online Orders.</p>
      </div>}
      <Link href="/shop" className="mt-8 inline-block text-sm text-primary underline">Continue shopping</Link>
    </section>
    <Footer />
  </main>
}
