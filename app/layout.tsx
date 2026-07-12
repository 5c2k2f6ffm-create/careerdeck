import type { Metadata } from "next";
import type { ReactNode } from "react";

import { SiteChrome } from "@/components/layout/site-chrome";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "CareerDeck | 免费学生简历工具",
    template: "%s | CareerDeck",
  },
  description: "面向大学生的免费简历模板与简历制作工具。",
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <SiteChrome>{children}</SiteChrome>
      </body>
    </html>
  );
}
