import type React from "react"
import type { Metadata, Viewport } from "next"
import { Inter, Work_Sans } from "next/font/google"
import "./globals.css"
import VercelAnalytics from "@/components/VercelAnalytics"
import GoogleAnalytics from "@/components/google-analytics"
import { Analytics } from "@vercel/analytics/react"

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
})

const workSans = Work_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-work-sans",
  weight: ["400", "500", "600", "700", "800"],
})

const gaMeasurementId = process.env.GA_MEASUREMENT_ID?.trim()

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#e31f26",
}

export const metadata: Metadata = {
  metadataBase: new URL("https://www.dipasquasa.com"),

  title: "Di Pasqua - Soluciones Integrales en Transporte pesado",
  description:
    "Más de 60 años liderando en el sector del transporte. Reparaciones, venta de semis y repuestos con la confianza de la experiencia.",
  keywords:
    "transporte, reparación, semis, repuestos, Di Pasqua, Mendoza, Argentina, camiones, mantenimiento, servicio técnico",

  authors: [{ name: "Di Pasqua" }],
  creator: "Di Pasqua",
  publisher: "Di Pasqua",

  manifest: "/manifest.json",

  icons: {
    icon: [{ url: "/logoL.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/logoL.png", sizes: "192x192", type: "image/png" }],
  },

  openGraph: {
    title: "Di Pasqua - Soluciones Integrales en Transporte pesado",
    description: "Más de 60 años liderando en el sector del transporte.",
    url: "https://www.dipasquasa.com",
    siteName: "Di Pasqua",
    locale: "es_AR",
    type: "website",
    images: [
      {
        url: "/logoL.png",
        width: 1200,
        height: 630,
        alt: "Di Pasqua",
      },
    ],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${workSans.variable} antialiased`}
    >
      <body className="font-sans bg-white">
        {process.env.NODE_ENV === "production" && gaMeasurementId && (
          <GoogleAnalytics measurementId={gaMeasurementId} />
        )}

        {children}

        <VercelAnalytics />
        <Analytics />
      </body>
    </html>
  )
}