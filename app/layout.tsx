import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Analytics } from '@vercel/analytics/next'
import Header from '@/components/header'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Hybrid Signature Demo - Quantum-Resistant Wallet',
  description: 'Interactive demo of ECDSA + Dilithium Quantum-Resistant Wallet on zkSync Era',
  generator: 'v0.app',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <body className={`font-sans ${GeistSans.variable} ${GeistMono.variable} min-h-screen bg-gray-50`}>
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <Header />
          <main>
            {children}
          </main>
          <footer className="mt-8 py-4 text-center text-sm text-gray-500">
            <p>Hybrid ECDSA + Dilithium Signature Demo — Quantum-Resistant zkSync Era Transactions — {new Date().getFullYear()}</p>
          </footer>
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  )
}
