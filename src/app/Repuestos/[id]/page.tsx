"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle, PackageSearch, ShoppingCart } from "lucide-react";
import RepuestosHeader from "../RepuestosHeader";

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

const CART_STORAGE_KEY = "repuestos-cart";

export default function RepuestoDetallePage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cartItems, setCartItems] = useState<Product[]>([]);
  const [cartLoaded, setCartLoaded] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadProduct() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/repuestos/productos", {
          signal: controller.signal,
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message =
            typeof result === "object" &&
            result !== null &&
            "error" in result &&
            typeof result.error === "string"
              ? result.error
              : "No se pudo cargar el producto.";
          throw new Error(message);
        }
        if (!Array.isArray(result)) {
          throw new Error("La respuesta de productos no tiene un formato válido.");
        }

        const found = (result as Product[]).find((item) => item.id === id);
        if (!found) {
          setError("No encontramos ese producto en el catálogo.");
          return;
        }
        setProduct(found);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Ocurrió un error al cargar el producto."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadProduct();
    return () => controller.abort();
  }, [id]);

  useEffect(() => {
    try {
      const savedCart = window.localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) setCartItems(JSON.parse(savedCart) as Product[]);
    } catch {
      setCartItems([]);
    }
    setCartLoaded(true);
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems, cartLoaded]);

  function formatPrice(item: Product) {
    if (item.price === null) return "Precio a consultar";
    try {
      return new Intl.NumberFormat("es-AR", {
        style: "currency",
        currency: item.currencyId || "ARS",
        maximumFractionDigits: 0,
      }).format(item.price);
    } catch {
      return `${item.currencyId || "ARS"} ${item.price.toLocaleString("es-AR")}`;
    }
  }

  function addToCart() {
    if (!product) return;
    setCartItems((current) =>
      current.some((item) => item.id === product.id)
        ? current
        : [...current, product]
    );
  }

  function removeFromCart(productId: string) {
    setCartItems((current) => current.filter((item) => item.id !== productId));
  }

  const images =
    product?.pictures?.length
      ? product.pictures
      : product?.image
        ? [product.image]
        : [];
  const inCart = product
    ? cartItems.some((item) => item.id === product.id)
    : false;

  return (
    <main className="min-h-screen bg-slate-50 pb-10">
      <RepuestosHeader
        cartItems={cartItems}
        onRemoveCartItem={removeFromCart}
        onClearCart={() => setCartItems([])}
      />

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <Link
          href="/Repuestos"
          className="mb-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-red-300 hover:text-red-700"
        >
          <ArrowLeft size={17} aria-hidden="true" />
          Volver 
        </Link>

        {loading ? (
          <div className="flex min-h-72 items-center justify-center gap-2 text-slate-500" role="status">
            <LoaderCircle size={20} className="animate-spin" aria-hidden="true" />
            Cargando producto...
          </div>
        ) : error || !product ? (
          <div className="rounded-xl border border-red-200 bg-white p-8 text-center">
            <PackageSearch size={36} className="mx-auto text-slate-300" aria-hidden="true" />
            <p className="mt-3 text-slate-700">{error ?? "No encontramos ese producto."}</p>
            <Link
              href="/Repuestos"
              className="mt-4 inline-flex rounded-lg bg-red-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-800"
            >
              Regresar al catálogo
            </Link>
          </div>
        ) : (
          <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="grid gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(300px,0.9fr)_1.1fr] lg:gap-10 lg:p-8">
              <div>
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {images.length > 0 ? (
                    <img
                      src={images[selectedImage] ?? images[0]}
                      alt={product.title}
                      className="h-full w-full object-contain p-4"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-sm text-slate-400">
                      <PackageSearch size={32} aria-hidden="true" />
                      Imagen no disponible
                    </div>
                  )}
                </div>
                {images.length > 1 && (
                  <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                    {images.slice(0, 10).map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        type="button"
                        onClick={() => setSelectedImage(index)}
                        aria-label={`Ver imagen ${index + 1}`}
                        aria-pressed={selectedImage === index}
                        className={`aspect-square overflow-hidden rounded-lg border bg-white p-1 ${
                          selectedImage === index
                            ? "border-red-700 ring-2 ring-red-100"
                            : "border-slate-200"
                        }`}
                      >
                        <img
                          src={image}
                          alt=""
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-red-700">
                  {product.categoryPath.join(" / ") || "Repuesto"}
                </p>
                <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
                  {product.title}
                </h1>
                <p className="mt-4 text-3xl font-bold text-red-700">
                  {formatPrice(product)}
                </p>

                {product.mercadoLibrePricePercentage !== null &&
                  product.mercadoLibrePricePercentage !== 0 &&
                  product.price !== null && (
                    <p className="mt-1 text-sm text-slate-500">
                      Precio en Mercado Libre:{" "}
                      {new Intl.NumberFormat("es-AR", {
                        style: "currency",
                        currency: product.currencyId || "ARS",
                        maximumFractionDigits: 0,
                      }).format(
                        product.price *
                          (1 + product.mercadoLibrePricePercentage / 100)
                      )}
                    </p>
                  )}

                <div className="mt-4 flex flex-wrap gap-2 text-xs">
                  {product.condition && (
                    <span className="rounded-full bg-slate-100 px-3 py-1.5 font-semibold text-slate-700">
                      {product.condition === "new" ? "Producto nuevo" : product.condition}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-3 py-1.5 font-semibold ${
                      product.availableQuantity !== null &&
                      product.availableQuantity > 0
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {product.availableQuantity === null
                      ? "Disponibilidad a consultar"
                      : product.availableQuantity > 0
                        ? `Stock: ${product.availableQuantity}`
                        : "Sin stock"}
                  </span>
                </div>

                {product.description && (
                  <section className="mt-6">
                    <h2 className="font-semibold text-slate-900">Descripción</h2>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600">
                      {product.description}
                    </p>
                  </section>
                )}

                {(product.attributes?.length ?? 0) > 0 && (
                  <section className="mt-6">
                    <h2 className="font-semibold text-slate-900">Especificaciones</h2>
                    <dl className="mt-2 overflow-hidden rounded-lg border border-slate-200">
                      {product.attributes?.map((attribute) => (
                        <div
                          key={`${attribute.id ?? attribute.name}-${attribute.value}`}
                          className="grid gap-1 border-b border-slate-100 px-4 py-3 text-sm last:border-0 sm:grid-cols-2"
                        >
                          <dt className="font-medium text-slate-500">{attribute.name}</dt>
                          <dd className="font-semibold text-slate-800">{attribute.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </section>
                )}

                <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={addToCart}
                    disabled={inCart}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-800 disabled:cursor-default disabled:bg-emerald-700"
                  >
                    <ShoppingCart size={18} aria-hidden="true" />
                    {inCart ? "Agregado al carrito" : "Agregar al carrito"}
                  </button>
                  {product.permalink && (
                    <a
                      href={product.permalink}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center rounded-lg border border-red-700 px-5 py-3 text-sm font-semibold text-red-700 transition hover:bg-red-50"
                    >
                      Ver publicación
                    </a>
                  )}
                </div>
              </div>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
