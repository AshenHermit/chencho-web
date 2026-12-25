import type { Metadata } from "next";
import { Suspense } from "react";
import { Caveat } from "next/font/google";
import "../globals.css";
import CustomCursor from "@/components/ui/CustomCursor";
import SceneCanvas from "@/components/canvas/SceneCanvas";
import Header from "@/components/ui/Header";
import { AnimatePresence } from "framer-motion";
import { WorksPanel } from "./gallery/WorksPanel";

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin", "cyrillic"],
});

export const metadata: Metadata = {
  title: "Архив Ченчо",
  description: "Архив Ченчо",
};

export function StaticPage({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="relative min-h-screen w-full bg-black text-zinc-50">
      <div className="fixed inset-0">
        <Suspense fallback={null}>
          <SceneCanvas />
        </Suspense>
      </div>
      <div className="relative z-10 pointer-events-none flex min-h-screen flex-col">
        <Header />
        <main className="pointer-events-none flex flex-1 items-end px-8 pb-10">
          {children}
          <WorksPanel />
        </main>
      </div>
    </div>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${caveat.variable} antialiased`}>
        <StaticPage>{children}</StaticPage>
        <CustomCursor />
      </body>
    </html>
  );
}
