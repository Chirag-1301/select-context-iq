import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import "./style.css";
const dm = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  weight: "100 1000",
});
const serif = localFont({
  src: "../node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--serif",
});
export const metadata = { title: "SELECT | Context IQ" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={dm.className + " " + serif.variable}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
