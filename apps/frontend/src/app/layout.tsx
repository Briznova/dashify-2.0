import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import Script from "next/script";
import { ThemeProvider } from "@/components/ui/theme-provider";
import "./globals.css";

const roboto = Roboto({
  variable: "--font-roboto",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Dashify — Find your flow",
    template: "%s | Dashify",
  },
  description:
    "A clearer workspace for your business, projects, and people. Bring your team and insights together with Dashify.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={roboto.variable}
      data-theme="light"
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <Script id="dashify-theme-init" strategy="beforeInteractive">
          {`try {
            var savedTheme = localStorage.getItem("dashify-theme");
            var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
            document.documentElement.dataset.theme = savedTheme === "dark" || savedTheme === "light"
              ? savedTheme
              : prefersDark ? "dark" : "light";
          } catch (_) {
            document.documentElement.dataset.theme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
          }`}
        </Script>
      </head>
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
