"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronRight, PackageSearch, ShoppingCart, Trash2 } from "lucide-react";

type CartProduct = {
  id: string;
  title: string;
  price: number | null;
  currencyId: string;
  image: string | null;
};

type RepuestosHeaderProps = {
  cartItems: CartProduct[];
  onRemoveCartItem: (productId: string) => void;
  onClearCart: () => void;
};

const WHATSAPP_NUMBER = "5492613635617";

export default function RepuestosHeader({
  cartItems,
  onRemoveCartItem,
  onClearCart,
}: RepuestosHeaderProps) {
  const [cartOpen, setCartOpen] = useState(false);

  function formatPrice(product: CartProduct) {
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

  const cartTotal = cartItems.reduce(
    (total, item) => total + (item.price ?? 0),
    0
  );
  const cartWhatsappMessage = encodeURIComponent(
    `Hola, quiero consultar por estos productos:\n${cartItems
      .map(
        (item, index) =>
          `${index + 1}. ${item.title}${item.price !== null ? ` - ${formatPrice(item)}` : ""}`
      )
      .join("\n")}`
  );

  return (
    <header className="w-full border-b border-red-800/20 bg-gradient-to-r from-red-800 via-red-700 to-red-800 text-white shadow-sm">
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-4">
            <div className="inline-flex shrink-0 rounded-lg bg-white px-3 py-2 shadow-sm">
              <Image
                src="/logoC.png"
                alt="Di Pasqua"
                width={160}
                height={37}
                priority
                className="h-8 w-auto object-contain"
              />
            </div>

            <nav className="flex flex-wrap items-center gap-4 text-base font-semibold text-white sm:gap-6 sm:text-lg">
              <Link href="/" className="hover:text-red-100">
                Inicio
              </Link>
              <Link href="/Repuestos" className="hover:text-red-100">
                Catálogos
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setCartOpen((open) => !open)}
                  aria-expanded={cartOpen}
                  aria-label={`Abrir carrito, ${cartItems.length} productos`}
                  className="flex items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm transition hover:bg-white/20"
                >
                  <ShoppingCart size={18} aria-hidden="true" />
                  <span>Carrito</span>
                  <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-red-700">
                    {cartItems.length}
                  </span>
                  <ChevronRight
                    size={14}
                    className={`transition-transform ${cartOpen ? "-rotate-90" : "rotate-90"}`}
                    aria-hidden="true"
                  />
                </button>

                {cartOpen && (
                  <div className="absolute left-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white text-slate-900 shadow-xl sm:left-auto sm:right-0">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <h3 className="font-semibold">Mi carrito</h3>
                      {cartItems.length > 0 && (
                        <button
                          type="button"
                          onClick={onClearCart}
                          className="text-xs font-semibold text-slate-500 hover:text-red-700"
                        >
                          Vaciar
                        </button>
                      )}
                    </div>

                    {cartItems.length === 0 ? (
                      <div className="px-4 py-8 text-center">
                        <ShoppingCart
                          size={28}
                          className="mx-auto text-slate-300"
                          aria-hidden="true"
                        />
                        <p className="mt-2 text-sm text-slate-500">
                          Tu carrito está vacío.
                        </p>
                      </div>
                    ) : (
                      <>
                        <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                          {cartItems.map((item) => (
                            <div key={item.id} className="flex gap-3 p-3">
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-slate-50">
                                {item.image ? (
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    className="h-full w-full object-contain p-1"
                                  />
                                ) : (
                                  <PackageSearch
                                    size={20}
                                    className="m-auto mt-4 text-slate-300"
                                    aria-hidden="true"
                                  />
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="line-clamp-2 text-sm font-semibold leading-4">
                                  {item.title}
                                </p>
                                <p className="mt-1 text-sm font-bold text-red-700">
                                  {formatPrice(item)}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onRemoveCartItem(item.id)}
                                aria-label={`Eliminar ${item.title}`}
                                className="h-8 w-8 shrink-0 rounded-lg p-2 text-slate-400 transition hover:bg-red-50 hover:text-red-700"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          ))}
                        </div>

                        <div className="border-t border-slate-100 p-4">
                          {cartItems.some((item) => item.price !== null) && (
                            <div className="mb-3 flex items-center justify-between text-sm">
                              <span className="font-medium text-slate-500">
                                Total estimado
                              </span>
                              <span className="font-bold text-slate-900">
                                {new Intl.NumberFormat("es-AR", {
                                  style: "currency",
                                  currency:
                                    cartItems.find((item) => item.price !== null)
                                      ?.currencyId || "ARS",
                                  maximumFractionDigits: 0,
                                }).format(cartTotal)}
                              </span>
                            </div>
                          )}
                          <a
                            href={`https://wa.me/${WHATSAPP_NUMBER}?text=${cartWhatsappMessage}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex w-full items-center justify-center rounded-lg bg-red-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-800"
                          >
                            Consultar carrito por WhatsApp
                          </a>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

              <span className="text-xs font-medium leading-5 sm:text-sm">
                Atención de 9 a 18 hs. Lunes a Viernes, sábados de 9 a 13 hs.
              </span>
            </nav>
          </div>
        </div>
      </div>
    </header>
  );
}
