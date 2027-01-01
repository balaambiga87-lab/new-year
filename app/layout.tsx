import type { Metadata } from "next";
import { Gaegu, Karla } from "next/font/google";
import "./globals.css";
const hand = Gaegu({ weight: ["400", "700"], subsets: ["latin"], variable: "--hand" });
const body = Karla({ subsets: ["latin"], variable: "--body" });
export const metadata: Metadata = { title: "The Little World of You" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${hand.variable} ${body.variable}`}><body>{children}</body></html>;
}
