"use client"

import Image from "next/image"
import Link from "next/link"
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react"
import { Drawer, DrawerClose, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from "@/components/ui/drawer"
import { useCart } from "./cart-context"

export function CartDrawer() {
  const { items, itemCount, subtotal, isOpen, setIsOpen, updateQuantity, removeItem } = useCart()
  const currency = items[0]?.currencyCode || "MMK"

  return <Drawer open={isOpen} onOpenChange={setIsOpen} direction="right">
    <DrawerContent className="h-full w-full sm:max-w-[420px]">
      <DrawerHeader className="border-b border-border/60 px-6 py-4 text-left">
        <DrawerTitle className="font-serif text-2xl">Cart preview</DrawerTitle>
        <DrawerDescription>{itemCount} {itemCount === 1 ? "item" : "items"} · Estimated subtotal {subtotal.toLocaleString()} {currency}</DrawerDescription>
      </DrawerHeader>
      {items.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center p-8 text-center"><ShoppingBag className="h-10 w-10 text-muted-foreground/50" /><p className="mt-4 text-muted-foreground">Your cart is empty.</p><DrawerClose asChild><Link href="/shop" className="mt-4 text-sm text-primary underline">Continue shopping</Link></DrawerClose></div> : <>
        <div aria-live="polite" className="flex-1 space-y-5 overflow-y-auto p-5">{items.map(item => <article key={item.id} className="flex gap-4 border-b border-border/60 pb-5"><div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted"><Image src={item.image || "/placeholder.svg"} alt={item.name} fill unoptimized className="object-cover" /></div><div className="min-w-0 flex-1"><h3 className="truncate font-serif font-medium">{item.name}</h3><p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{item.description}</p><p className="mt-2 text-sm font-medium">{Number(item.price).toLocaleString()} {item.currencyCode}</p><div className="mt-3 flex items-center justify-between gap-2"><div className="inline-flex items-center rounded-full border border-border"><button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} aria-label={`Decrease ${item.name} quantity`} className="min-h-10 min-w-10 p-2 hover:text-primary"><Minus className="h-3 w-3" /></button><span className="min-w-7 text-center text-xs tabular-nums">{item.quantity}</span><button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} aria-label={`Increase ${item.name} quantity`} className="min-h-10 min-w-10 p-2 hover:text-primary"><Plus className="h-3 w-3" /></button></div><button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); removeItem(item.id); }} aria-label={`Remove ${item.name} from cart`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><Trash2 className="h-4 w-4" /><span>Remove</span></button></div></div><p className="whitespace-nowrap text-right text-sm font-semibold">{(item.price * item.quantity).toLocaleString()} {currency}</p></article>)}</div>
        <div className="space-y-3 border-t border-border/60 p-5"><div className="flex justify-between text-sm"><span className="text-muted-foreground">Estimated subtotal</span><span className="font-semibold">{subtotal.toLocaleString()} {currency}</span></div><p className="text-xs text-muted-foreground">Review delivery details and place your order in the full cart.</p><Link href="/cart" onClick={() => setIsOpen(false)} className="block w-full rounded-full bg-primary py-3.5 text-center text-sm font-semibold text-primary-foreground">View cart & checkout</Link><DrawerClose asChild><button type="button" className="w-full rounded-full border border-border py-3 text-sm hover:bg-muted">Continue shopping</button></DrawerClose></div>
      </>}
    </DrawerContent>
  </Drawer>
}
