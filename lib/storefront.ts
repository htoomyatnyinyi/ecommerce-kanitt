export type StoreVariant = {
  id: string
  name: string
  sku?: string | null
  price: number | string
  stock: number
}

export type StoreProduct = {
  id: string
  name: string
  description?: string | null
  imageUrl?: string | null
  category?: { name: string } | null
  variants: StoreVariant[]
}

export function productImage(product: StoreProduct) {
  return product.imageUrl || "/placeholder.svg"
}

export function productPrice(product: StoreProduct) {
  return Number(product.variants[0]?.price ?? 0)
}
