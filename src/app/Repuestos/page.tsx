"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  LoaderCircle,
  PackageSearch,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
  ShoppingCart,
  Eye,
} from "lucide-react";

import Link from "next/link";
import RepuestosHeader from "./RepuestosHeader";


const WHATSAPP_NUMBER = "5492613635617";

type Category = { id: string; name: string; parentId: string | null };
type Product = {
  id: string;
  title: string;
  categoryPath: string[];
  price: number | null;
  currencyId: string;
  mercadoLibrePricePercentage: number | null;
  availableQuantity: number | null;
  condition: string | null;
  image: string | null;
  pictures?: string[];
  description?: string | null;
  permalink?: string | null;
  attributes?: Array<{ id: string | null; name: string; value: string }>;
};

export default function Repuestos() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("relevance");
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem("repuestos-cart");
      if (savedCart) setCartItems(JSON.parse(savedCart) as Product[]);
    } catch {
      setCartItems([]);
    }
    setCartLoaded(true);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    window.localStorage.setItem("repuestos-cart", JSON.stringify(cartItems));
  }, [cartItems, cartLoaded]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadCategories() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/repuestos", { signal: controller.signal });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
              ? result.error
              : "No se pudieron cargar las categorías.";
          throw new Error(message);
        }
        if (!Array.isArray(result)) throw new Error("La respuesta de categorías no tiene un formato válido.");
        const loaded = result as Category[];
        setCategories(loaded);
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Ocurrió un error al cargar las categorías.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void loadCategories();
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    const controller = new AbortController();
    async function loadProducts() {
      setProductsLoading(true);
      setProductsError(null);
      try {
        const response = await fetch("/api/repuestos/productos", { signal: controller.signal });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof result === "object" && result !== null && "error" in result && typeof result.error === "string"
              ? result.error
              : "No se pudieron cargar los productos.";
          throw new Error(message);
        }
        if (!Array.isArray(result)) throw new Error("La respuesta de productos no tiene un formato válido.");
        setProducts(result as Product[]);
      } catch (e) {
        if (controller.signal.aborted) return;
        setProductsError(e instanceof Error ? e.message : "Ocurrió un error al cargar los productos.");
      } finally {
        if (!controller.signal.aborted) setProductsLoading(false);
      }
    }
    void loadProducts();
    return () => controller.abort();
  }, []);

  const childrenByParent = new Map<string, Category[]>();
  for (const category of categories) {
    if (category.parentId === null) continue;
    const siblings = childrenByParent.get(category.parentId) ?? [];
    siblings.push(category);
    childrenByParent.set(category.parentId, siblings);
  }
  const rootCategories = categories.filter((category) => category.parentId === null);
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const normalize = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLocaleLowerCase();
  const selectedCategoriesPath: Category[] = [];
  let cursor = selectedCategory;
  while (cursor) {
    selectedCategoriesPath.unshift(cursor);
    cursor = cursor.parentId ? categoriesById.get(cursor.parentId) ?? null : null;
  }
  const selectedPath = selectedCategoriesPath.map((category) => normalize(category.name));
  const visibleCategories = selectedCategory
    ? childrenByParent.get(selectedCategory.id) ?? []
    : rootCategories;
  const filteredProducts = useMemo(() => {
    const q = normalize(query);
    const matches = products.filter((product) => {
      const pathMatches =
        selectedPath.length === 0 ||
        selectedPath.every((part, index) => normalize(product.categoryPath[index] ?? "") === part);
      return pathMatches && (!q || normalize(product.title).includes(q));
    });
    if (sort === "name") return [...matches].sort((a, b) => a.title.localeCompare(b.title, "es"));
    if (sort === "price-asc") return [...matches].sort((a, b) => (a.price ?? Number.MAX_VALUE) - (b.price ?? Number.MAX_VALUE));
    if (sort === "price-desc") return [...matches].sort((a, b) => (b.price ?? -1) - (a.price ?? -1));
    return matches;
  }, [products, query, sort, selectedCategory, categories]);

  function formatPrice(product: Product) {
    if (product.price === null) return "Precio a consultar";
    try {
      return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: product.currencyId || "ARS",
        maximumFractionDigits: 0,
      }).format(product.price);
    } catch {
      return `${product.currencyId || "ARS"} ${product.price.toLocaleString("es-AR")}`;
    }
  }

  function formatMercadoLibrePrice(product: Product) {
    if (product.price === null || product.mercadoLibrePricePercentage === null) return null;
    const price = Math.round(product.price * (1 + product.mercadoLibrePricePercentage / 100) * 100) / 100;
    try {
      return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: product.currencyId || "ARS",
        maximumFractionDigits: 0,
      }).format(price);
    } catch {
      return `${product.currencyId || "ARS"} ${price.toLocaleString("es-AR")}`;
    }
  }

  function selectCategory(category: Category | null) {
    setSelectedCategory(category);
  }

  function addToCart(product: Product) {
    setCartItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) return current;
      return [...current, product];
    });
  }

  function categoryImage(name: string) {
    const categoryName = normalize(name);
    if (categoryName.includes("aire")) return "/aire.png";
    if (categoryName.includes("amarre")) return "/amarre.png";
    if (categoryName.includes("bulon") || categoryName.includes("perno")) return "/buloneria.png";
    if (categoryName.includes("electric")) return "/ELECTRICIDAD2.png";
    if (categoryName.includes("freno")) return "/frenos.png";
    if (categoryName.includes("seguridad")) return "/seguridad.png";
    if (categoryName.includes("accesorio")) return "/accesorios.png";
    if (categoryName.includes("vario")) return "/varios.png";
    return "/automotive-parts-logo.png";
  }

  return (
    <main className="min-h-screen bg-slate-50/40 pb-10">
      <RepuestosHeader
        cartItems={cartItems}
        onRemoveCartItem={(productId) =>
          setCartItems((current) => current.filter((item) => item.id !== productId))
        }
        onClearCart={() => setCartItems([])}
      />

      {/* Contenedor principal alineado */}
      <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
        <div className="mb-5 grid gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-600 shadow-sm sm:grid-cols-3 sm:p-4">
          <p><span className="font-semibold text-slate-900">¿No sabés cuál va?</span> Te ayudamos a encontrarlo.</p>
          <p><span className="font-semibold text-slate-900">Stock actualizado.</span> Consultá disponibilidad antes de comprar.</p>
          <a className="font-semibold text-red-700 hover:text-red-800 sm:text-right" href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hola, necesito ayuda para encontrar un repuesto.")}`} target="_blank" rel="noreferrer">Asesoramiento por WhatsApp →</a>
        </div>
        <div className="space-y-5">
          <section className="  bg-white ">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900">
                  {selectedCategory ? `Subcategorías de ${selectedCategory.name}` : "Explorá por categoría"}
                </h2>
                
              </div>
              <button
                type="button"
                onClick={() => setReload((n) => n + 1)}
                disabled={loading}
                aria-label="Actualizar categorías"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50"
              >
                <RefreshCw size={17} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              </button>
            </div>
            {selectedCategory && (
              <nav aria-label="Ruta de categorías" className="mb-4 flex flex-wrap items-center gap-2 text-sm text-slate-500">
                <button type="button" onClick={() => selectCategory(null)} className="hover:text-red-700">
                  Todas las categorías
                </button>
                {selectedCategoriesPath.map((category, index) => (
                  <span key={category.id} className="flex items-center gap-2">
                    <ChevronRight size={14} aria-hidden="true" />
                    <button
                      type="button"
                      onClick={() => selectCategory(category)}
                      aria-current={index === selectedCategoriesPath.length - 1 ? "page" : undefined}
                      className={index === selectedCategoriesPath.length - 1 ? "font-semibold text-slate-800" : "hover:text-red-700"}
                    >
                      {category.name}
                    </button>
                  </span>
                ))}
              </nav>
            )}
            {loading ? (
              <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                <LoaderCircle size={18} className="animate-spin" />
                Cargando categorías...
              </div>
            ) : error ? (
              <div className="rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
                <p>{error}</p>
                <button
                  type="button"
                  onClick={() => setReload((n) => n + 1)}
                  className="mt-2 font-semibold underline"
                >
                  Intentar de nuevo
                </button>
              </div>
            )  : (
              <nav aria-label="Categorías de repuestos">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {visibleCategories.map((category) => {
                    const hasChildren = (childrenByParent.get(category.id)?.length ?? 0) > 0;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => selectCategory(category)}
                        aria-label={`${category.name}${hasChildren ? ", ver subcategorías" : ", ver productos"}`}
                        className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-left transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-red-300"
                      >
                        <div className="relative aspect-[4/3] overflow-hidden bg-slate-50">
                          <Image
                            src={categoryImage(category.name)}
                            alt=""
                            fill
                            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                            className="object-contain p-3 transition duration-300 group-hover:scale-105"
                          />
                        </div>
                        <div className="flex min-h-16 items-center justify-between gap-2 p-3">
                          <span className="line-clamp-2 text-sm font-semibold text-slate-800">{category.name}</span>
                          <ChevronRight size={17} className="shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-red-700" aria-hidden="true" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </nav>
            )}
          </section>

          <section className="min-h-96 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-col gap-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <h2 className="text-xl font-semibold text-slate-900">
                    {selectedCategory?.name ?? "Todos los productos"}
                  </h2>
                  {!productsLoading && !productsError && (
                    <p className="mt-1 text-sm text-slate-500">
                      {filteredProducts.length} {filteredProducts.length === 1 ? "producto" : "productos"}
                      {query ? " encontrados" : ""}
                    </p>
                  )}
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                  <label className="relative min-w-0 flex-1 sm:w-64">
                    <span className="sr-only">Buscar productos</span>
                    <Search
                      size={17}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Buscar repuesto..."
                      className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm outline-none transition focus:ring-2 focus:ring-red-200"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery("")}
                        aria-label="Limpiar búsqueda"
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                      >
                        <X size={15} />
                      </button>
                    )}
                  </label>
                  <label className="relative">
                    <span className="sr-only">Ordenar productos</span>
                    <SlidersHorizontal
                      size={15}
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />
                    <select
                      value={sort}
                      onChange={(e) => setSort(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 outline-none transition focus:ring-2 focus:ring-red-200 sm:w-48"
                    >
                      <option value="relevance">Orden recomendado</option>
                      <option value="name">Nombre: A a Z</option>
                      <option value="price-asc">Precio: menor a mayor</option>
                      <option value="price-desc">Precio: mayor a menor</option>
                    </select>
                  </label>
                </div>
              </div>
            </div>

            {productsLoading ? (
              <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                <LoaderCircle size={18} className="animate-spin" />
                Cargando productos...
              </div>
            ) : productsError ? (
              <div className="rounded-xl bg-red-50 p-5 text-sm text-red-700" role="alert">
                <p>{productsError}</p>
                <button
                  type="button"
                  onClick={() => window.location.reload()}
                  className="mt-2 font-semibold underline"
                >
                  Intentar de nuevo
                </button>
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="flex min-h-64 flex-col items-center justify-center rounded-xl bg-slate-50/70 px-5 text-center">
                <PackageSearch size={34} className="text-slate-300" aria-hidden="true" />
                <h3 className="mt-3 font-semibold text-slate-800">
                  {query ? "No encontramos resultados" : "No hay productos para mostrar"}
                </h3>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  {query
                    ? "Probá con otro nombre o limpiá la búsqueda."
                    : "Elegí otra categoría para seguir explorando el catálogo."}
                </p>
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    className="mt-3 text-sm font-semibold text-red-700 hover:text-red-800"
                  >
                    Limpiar búsqueda
                  </button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {filteredProducts.map((product) => (
                  <article
                    key={product.id}
                    className="group flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition duration-200 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-lg"
                  >
                    <Link
                      href={`/Repuestos/${encodeURIComponent(product.id)}`}
                      className="relative block aspect-[4/3] overflow-hidden bg-slate-50"
                      aria-label={`Ver detalles de ${product.title}`}
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.title}
                          loading="lazy"
                          className="h-center w-center object-contain p-3 transition duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-400">
                          <PackageSearch size={28} aria-hidden="true" />
                          Imagen no disponible
                        </div>
                      )}
                      {product.condition && (
                        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-600 shadow-sm">
                          {product.condition === "new" ? "Nuevo" : product.condition}
                        </span>
                      )}
                    </Link>
                    <div className="flex min-h-44 flex-1 flex-col p-4">
                      <h3 title={product.title} className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900">
                        <Link
                          href={`/Repuestos/${encodeURIComponent(product.id)}`}
                          className="hover:text-red-700"
                        >
                          {product.title}
                        </Link>
                      </h3>
                      <p className="mt-2 text-lg font-bold tracking-tight text-red-700">{formatPrice(product)}</p>
                      {product.mercadoLibrePricePercentage !== null &&
                        product.mercadoLibrePricePercentage !== 0 &&
                        formatMercadoLibrePrice(product) && (
                          <p className="mt-1 text-xs text-slate-400">
                            Precio en Mercado Libre: {formatMercadoLibrePrice(product)} (
                            {product.mercadoLibrePricePercentage > 0 ? "+" : ""}
                            {product.mercadoLibrePricePercentage}%)
                          </p>
                        )}
                      <div className="mt-auto pt-3">
                        {product.availableQuantity !== null ? (
                          <p
                            className={`text-xs font-semibold ${
                              product.availableQuantity > 0 ? "text-emerald-700" : "text-slate-500"
                            }`}
                          >
                            {product.availableQuantity > 0
                              ? "En stock"
                              : "Sin stock"}
                          </p>
                        ) : (
                          <p className="text-xs text-slate-400">Consultá disponibilidad</p>
                        )}
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-2">
                        <Link
                          href={`/Repuestos/${encodeURIComponent(product.id)}`}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-700 px-2 py-2.5 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                        >
                          <Eye size={15} aria-hidden="true" />
                          Ver
                        </Link>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            addToCart(product);
                          }}
                          disabled={cartItems.some((item) => item.id === product.id)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-700 px-2 py-2.5 text-xs font-semibold text-white transition hover:bg-red-800 disabled:cursor-default disabled:bg-emerald-700"
                        >
                          <ShoppingCart size={15} aria-hidden="true" />
                          {cartItems.some((item) => item.id === product.id)
                            ? "Agregado"
                            : "Agregar"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
