"use client"

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react"

export interface CartItem {
  id: string
  productId: string
  variantId: string
  name: string
  description: string
  price: number
  currencyCode: string
  quantity: number
  image: string
}

interface CartContextType {
  items: CartItem[]
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  clearCart: () => void
  isOpen: boolean
  setIsOpen: (open: boolean) => void
  itemCount: number
  subtotal: number
  isHydrated: boolean
}

const CartContext = createContext<CartContextType | undefined>(undefined)
const CART_STORAGE_KEY = "boty-kanitt-cart"

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isHydrated, setIsHydrated] = useState(false)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CART_STORAGE_KEY)
      if (saved) setItems(JSON.parse(saved) as CartItem[])
    } catch {
      window.localStorage.removeItem(CART_STORAGE_KEY)
    } finally {
      setIsHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!isHydrated) return
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items))
  }, [items, isHydrated])

  const addItem = (newItem: Omit<CartItem, "quantity">, quantity = 1) => {
    setItems(current => {
      const existing = current.find(item => item.id === newItem.id)
      return existing
        ? current.map(item => item.id === newItem.id ? { ...item, quantity: Math.min(99, item.quantity + quantity) } : item)
        : [...current, { ...newItem, quantity: Math.min(99, quantity) }]
    })
    setIsOpen(true)
  }
  const removeItem = (id: string) => setItems(current => current.filter(item => item.id !== id))
  const updateQuantity = (id: string, quantity: number) => quantity < 1
    ? removeItem(id)
    : setItems(current => current.map(item => item.id === id ? { ...item, quantity: Math.min(99, quantity) } : item))
  const clearCart = () => setItems([])
  const value = useMemo(() => ({
    items, addItem, removeItem, updateQuantity, clearCart, isOpen, setIsOpen,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotal: items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    isHydrated,
  }), [items, isHydrated, isOpen])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error("useCart must be used within a CartProvider")
  return context
}
