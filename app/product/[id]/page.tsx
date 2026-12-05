"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ChevronLeft, Minus, Plus, ShoppingBag } from "lucide-react"
import { Header } from "@/components/boty/header"
import { Footer } from "@/components/boty/footer"
import { useCart } from "@/components/boty/cart-context"
import { productImage, type StoreProduct } from "@/lib/storefront"
import { readApiResponse } from "@/lib/api-response"

export default function ProductPage() {
  const params = useParams<{ id: string }>()
  const [product, setProduct] = useState<StoreProduct | null>(null)
  const [currency, setCurrency] = useState("MMK")
  const [variantId, setVariantId] = useState("")
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const { addItem } = useCart()

  useEffect(() => {
    let active = true
    fetch("/api/storefront/products", { cache: "no-store" })
      .then(async response => {
        const payload = await readApiResponse<{ products: StoreProduct[]; currencyCode?: string } & { success?: boolean; message?: string }>(response)
        const found = payload.products.find(item => item.id === params.id)
        if (!found) throw new Error("This product is unavailable or hidden from the storefront.")
        if (active) { setProduct(found); setVariantId(found.variants[0]?.id || ""); setCurrency(payload.currencyCode || "MMK") }
      })
      .catch(err => { if (active) setError(err instanceof Error ? err.message : "Could not load product.") })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [params.id])

  const variant = product?.variants.find(item => item.id === variantId)
  const stock = Number(variant?.stock || 0)
  return <main className="min-h-screen"><Header /><div className="mx-auto max-w-7xl px-6 pb-20 pt-32 lg:px-8">
    <Link href="/shop" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ChevronLeft className="h-4 w-4" />Back to shop</Link>
    {loading && <p className="py-20 text-center text-muted-foreground">Loading product…</p>}
    {!loading && error && <div role="alert" className="mx-auto max-w-xl rounded-2xl border border-border p-8 text-center"><h1 className="font-serif text-2xl">Product unavailable</h1><p className="mt-3 text-muted-foreground">{error}</p><Link href="/shop" className="mt-6 inline-block text-primary underline">Browse visible products</Link></div>}
    {!loading && product && <div className="grid gap-12 lg:grid-cols-2 lg:gap-20"><div className="relative aspect-square overflow-hidden rounded-3xl bg-card boty-shadow"><Image src={productImage(product)} alt={product.name} fill priority unoptimized className="object-cover" /></div><div className="flex flex-col justify-center"><span className="mb-3 text-sm uppercase tracking-[0.3em] text-primary">{product.category?.name || "Boty Essentials"}</span><h1 className="font-serif text-4xl md:text-5xl">{product.name}</h1><p className="mt-4 leading-relaxed text-muted-foreground">{product.description || ""}</p><p className="mt-8 text-3xl font-medium">{Number(variant?.price || 0).toLocaleString()} {currency}</p>
      {product.variants.length > 1 && <div className="mt-7"><label htmlFor="variant" className="mb-2 block text-sm font-medium">Option</label><select id="variant" value={variantId} onChange={e => setVariantId(e.target.value)} className="w-full rounded-xl border border-border bg-background px-4 py-3">{product.variants.map(item => <option key={item.id} value={item.id}>{item.name || item.sku || "Standard"} · {Number(item.price).toLocaleString()} {currency}</option>)}</select></div>}
      <p className={`mt-4 text-sm ${stock ? "text-muted-foreground" : "text-destructive"}`}>{stock ? `${stock} available` : "Currently out of stock"}</p>
      <div className="mt-6 inline-flex w-fit items-center gap-4 rounded-full bg-card px-2 py-2"><button type="button" onClick={() => setQuantity(q => Math.max(1, q - 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-background" aria-label="Decrease quantity"><Minus className="h-4 w-4" /></button><span className="w-8 text-center">{quantity}</span><button type="button" onClick={() => setQuantity(q => Math.min(99, q + 1))} className="flex h-10 w-10 items-center justify-center rounded-full bg-background" aria-label="Increase quantity"><Plus className="h-4 w-4" /></button></div>
      <button type="button" disabled={!variant || stock < 1} onClick={() => variant && addItem({ id: `${product.id}:${variant.id}`, productId: product.id, variantId: variant.id, name: product.name, description: variant.name || product.description || "", price: Number(variant.price), image: productImage(product), currencyCode: currency }, quantity)} className="mt-6 inline-flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 text-primary-foreground disabled:opacity-50"><ShoppingBag className="h-4 w-4" />Add to cart</button>
    </div></div>}
  </div><Footer /></main>
}
