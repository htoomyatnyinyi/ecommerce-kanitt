"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Search, ShoppingBag } from "lucide-react";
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
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("featured");
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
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
  const visibleProducts = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    const filtered = products.filter((product) => {
      const matchesCategory = category === "All" || product.category?.name === category;
      const matchesSearch = !query || [product.name, product.description, product.category?.name]
        .some((value) => value?.toLocaleLowerCase().includes(query));
      return matchesCategory && matchesSearch;
    });
    if (sort === "name") filtered.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "price") filtered.sort((a, b) => productPrice(a) - productPrice(b));
    if (sort === "available") filtered.sort((a, b) => Number(b.variants.some(v => Number(v.stock) > 0)) - Number(a.variants.some(v => Number(v.stock) > 0)));
    return compact ? filtered.slice(0, 8) : filtered;
  }, [products, category, search, sort, compact]);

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
        {!compact && <div className="mx-auto mb-8 flex max-w-4xl flex-col gap-3 sm:flex-row">
          <label className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search products" aria-label="Search products" className="h-12 w-full rounded-full border border-border bg-card pl-11 pr-5 text-sm outline-none transition-colors focus:border-primary" />
          </label>
          <select aria-label="Sort products" value={sort} onChange={(event) => setSort(event.target.value)} className="h-12 rounded-full border border-border bg-card px-5 text-sm outline-none focus:border-primary">
            <option value="featured">Featured</option>
            <option value="name">Name: A to Z</option>
            <option value="price">Price: low to high</option>
            <option value="available">Available first</option>
          </select>
        </div>}
        {!compact && categories.length > 1 && (
          <div className="mb-8 flex flex-wrap justify-center gap-2">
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
        {!compact && !loading && !error && <p className="mb-5 text-center text-xs text-muted-foreground">{visibleProducts.length} {visibleProducts.length === 1 ? "product" : "products"}{search ? ` matching “${search}”` : ""}</p>}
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
            const variant = product.variants.find(v => v.id === selectedVariants[product.id])
              || product.variants.find((v) => Number(v.stock || 0) > 0)
              || product.variants[0];
            const stock = Number(variant?.stock || 0);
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
                  {product.variants.length > 1 && <label className="mb-3 block text-xs text-muted-foreground">Option
                    <select value={variant?.id || ""} onChange={event => setSelectedVariants(current => ({ ...current, [product.id]: event.target.value }))} className="mt-1.5 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-primary">
                      {product.variants.map(option => <option key={option.id} value={option.id}>{option.name || option.sku || "Standard"} · {Number(option.price).toLocaleString()} {currency}{Number(option.stock) < 1 ? " · Out of stock" : ""}</option>)}
                    </select>
                  </label>}
                  <div className="flex items-center justify-between">
                    <span className="font-medium">
                      {product.variants.length > 1 ? "From " : ""}{Math.min(...product.variants.map(option => Number(option.price) || 0)).toLocaleString()} {currency}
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
        {!compact && !loading && !error && visibleProducts.length === 0 && <div className="rounded-3xl border border-dashed border-border px-6 py-14 text-center"><p className="font-serif text-2xl">No matching products</p><p className="mt-2 text-sm text-muted-foreground">Try another search or choose a different category.</p><button type="button" onClick={() => { setSearch(""); setCategory("All"); }} className="mt-5 rounded-full border border-border px-5 py-2.5 text-sm hover:bg-card">Clear filters</button></div>}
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
