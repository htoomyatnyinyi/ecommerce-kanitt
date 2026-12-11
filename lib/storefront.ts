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
  const prices = product.variants
    .map((variant) => Number(variant.price))
    .filter((price) => Number.isFinite(price) && price >= 0)
  return prices.length ? Math.min(...prices) : 0
}
