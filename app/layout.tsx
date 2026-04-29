import type { Metadata } from "next";
import { Geist, Geist_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { getVenueBySlug, DEFAULT_VENUE_SLUG } from "@/lib/current-venue";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Neón Sur · Anfitrión IA",
  description: "Reservá tu mesa con nuestro anfitrión inteligente.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Carga el tema guardado del venue para aplicarlo globalmente.
  // Si el venue no existe todavía, se usa "neon" como fallback seguro.
  let themeAttr = "neon";
  try {
    const venue = await getVenueBySlug(DEFAULT_VENUE_SLUG);
    if (venue?.theme) {
      themeAttr = venue.theme.toLowerCase();
    }
  } catch {
    /* usar neon por defecto */
  }

  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} ${spaceGrotesk.variable} h-full antialiased`}
    >
      {/*
        data-theme en body = las variables --t-* están disponibles en TODA la app.
        La clase [data-theme] en globals.css sobreescribe el color de fondo estático.
        El layout de /v/[slug] aplica su propio data-theme más abajo en el DOM,
        lo que permite temas distintos por venue en el chat público.
      */}
      <body
        data-theme={themeAttr}
        className="flex min-h-full flex-col text-zinc-100"
      >
        {children}
      </body>
    </html>
  );
}
