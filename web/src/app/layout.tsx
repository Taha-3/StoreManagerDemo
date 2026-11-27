import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Store Manager",
  description: "A simple store management app",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}