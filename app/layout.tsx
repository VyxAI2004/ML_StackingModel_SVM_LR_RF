import type { Metadata } from "next"
import type { ReactNode } from "react"
import { DM_Sans, Inter, JetBrains_Mono } from "next/font/google"
import Script from "next/script"
import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { UiStyleProvider } from "@/components/ui-style-provider"
import { LanguageProvider } from "@/components/language-provider"
import { Toaster } from "@/components/ui/sonner"
import {
  DEFAULT_UI_STYLE,
  UI_STYLE_STORAGE_KEY,
  UI_STYLE_VALUES,
} from "@/lib/ui-style"

const dmSans = DM_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-dm-sans" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrainsMono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono" });

export const metadata: Metadata = {
  title: "Student Pass Model Dashboard",
  description: "Vietnamese dashboard for predicting Pass / Fail and exploring model scenarios.",
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: '/apple-icon.png',
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode
}>) {
  const uiStyleInitScript = `(function(){try{var validStyles=${JSON.stringify(UI_STYLE_VALUES)};var storedStyle=window.localStorage.getItem('${UI_STYLE_STORAGE_KEY}');document.documentElement.dataset.uiStyle=validStyles.indexOf(storedStyle)>-1?storedStyle:'${DEFAULT_UI_STYLE}';}catch(error){document.documentElement.dataset.uiStyle='${DEFAULT_UI_STYLE}';}})();`

  return (
    <html lang="vi" suppressHydrationWarning data-ui-style={DEFAULT_UI_STYLE}>
      <body className={`${dmSans.variable} ${inter.variable} ${jetbrainsMono.variable} min-h-screen bg-background font-sans antialiased text-foreground`}>
        <Script id="ui-style-init" strategy="beforeInteractive">
          {uiStyleInitScript}
        </Script>
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <UiStyleProvider defaultStyle="legacy">
            <LanguageProvider>
              {children}
            </LanguageProvider>
          </UiStyleProvider>
        </ThemeProvider>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
