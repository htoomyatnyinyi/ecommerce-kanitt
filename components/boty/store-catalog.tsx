"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { useCart } from "./cart-context";
import {
  productImage,
  productPrice,
  type StoreProduct,
} from "@/lib/storefront";
import { readApiResponse } from "@/lib/api-response";

export function StoreCatalog({ compact = false }: { compact?: boolean }) {
  const [products, setProducts] = useState<StoreProduct[]>([]);
  const [currency, setCurrency] = useState("MMK");
  const [category, setCategory] = useState("All");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { addItem } = useCart();

  useEffect(() => {
    let active = true;
    fetch("/api/storefront/products", { cache: "no-store" })
      .then(async (response) => {
        const payload = await readApiResponse<
          { products?: StoreProduct[]; currencyCode?: string } & {
            success?: boolean;
            message?: string;
          }
        >(response);
        if (active) {
          setProducts(payload.products || []);
          setCurrency(payload.currencyCode || "MMK");
        }
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : "Could not load products.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        products
          .map((p) => p.category?.name)
          .filter((name): name is string => Boolean(name)),
      ),
    ],
    [products],
  );
  const visibleProducts = products
    .filter((p) => category === "All" || p.category?.name === category)
    .slice(0, compact ? 8 : 100);

  return (
    <section
      className={
        compact ? "bg-card py-24" : "min-h-screen bg-background pb-20 pt-32"
      }
    >
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mb-12 text-center">
          <span className="mb-3 block text-sm uppercase tracking-[0.3em] text-primary">
            Kanitt Store
          </span>
          <h2 className="font-serif text-5xl text-foreground">
            {compact ? "Shop the collection" : "Our products"}
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">
            Products and availability sync from your Kanitt POS catalog.
          </p>
        </div>
        {!compact && categories.length > 1 && (
          <div className="mb-10 flex flex-wrap justify-center gap-2">
            {categories.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={`rounded-full px-5 py-2 text-sm ${category === value ? "bg-foreground text-background" : "bg-card text-muted-foreground"}`}
              >
                {value}
              </button>
            ))}
          </div>
        )}
        {loading && (
          <p className="py-12 text-center text-muted-foreground">
            Loading Kanitt catalog…
          </p>
        )}
        {error && (
          <div
            role="alert"
            className="mx-auto max-w-2xl rounded-2xl border border-destructive/30 bg-destructive/5 p-6 text-center"
          >
            <p className="font-medium">Store catalog unavailable</p>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
            <p className="mt-3 text-xs text-muted-foreground">
              Connect Boty to Kanitt using server environment settings.
            </p>
          </div>
        )}
        {!loading && !error && products.length === 0 && (
          <p className="py-12 text-center text-muted-foreground">
            No visible products. Set products to Visible in Kanitt POS →
            Storefront → Catalog.
          </p>
        )}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {visibleProducts.map((product) => {
            const stock = product.variants.reduce(
              (sum, v) => sum + Number(v.stock || 0),
              0,
            );
            const variant =
              product.variants.find((v) => Number(v.stock || 0) > 0) ||
              product.variants[0];
            return (
              <article
                key={product.id}
                className="group overflow-hidden rounded-3xl bg-background boty-shadow"
              >
                <Link href={`/product/${product.id}`} className="block">
                  <div className="relative aspect-square overflow-hidden bg-muted">
                    <Image
                      src={productImage(product)}
                      alt={product.name}
                      fill
                      unoptimized
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                  </div>
                </Link>
                <div className="p-5">
                  <p className="mb-1 text-xs uppercase tracking-wider text-primary">
                    {product.category?.name || "Collection"}
                  </p>
                  <Link href={`/product/${product.id}`}>
                    <h3 className="font-serif text-lg">{product.name}</h3>
                  </Link>
                  <p className="mb-3 line-clamp-2 min-h-10 text-sm text-muted-foreground">
                    {product.description || ""}
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {productPrice(product).toLocaleString()} {currency}
                    </span>
                    <span
                      className={`text-xs ${stock > 0 ? "text-muted-foreground" : "text-destructive"}`}
                    >
                      {stock > 0 ? `${stock} available` : "Out of stock"}
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={!variant || stock < 1}
                    onClick={() =>
                      variant &&
                      addItem({
                        id: `${product.id}:${variant.id}`,
                        productId: product.id,
                        variantId: variant.id,
                        name: product.name,
                        description: variant.name || product.description || "",
                        price: Number(variant.price),
                        image: productImage(product),
                        currencyCode: currency,
                      })
                    }
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary py-3 text-sm text-primary-foreground disabled:opacity-50"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {stock > 0 ? "Add to cart" : "Unavailable"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        {compact && (
          <div className="mt-12 text-center">
            <Link
              href="/shop"
              className="inline-flex rounded-full border border-foreground/20 px-8 py-4 text-sm hover:bg-foreground/5"
            >
              View all products
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
