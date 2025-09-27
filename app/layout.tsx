import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import { Analytics } from '@vercel/analytics/next'
import Header from '@/components/header'
import { ThemeProvider } from '@/components/theme-provider'
import './globals.css'

export const metadata: Metadata = {
  title: 'Quantum-Resistant Wallet',
  description: 'Hybrid ECDSA + Dilithium Quantum-Resistant Wallet on zkSync Era',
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
            <p>Quantum-Resistant Wallet Demo — Built on zkSync Era — {new Date().getFullYear()}</p>
          </footer>
          <Analytics />
        </ThemeProvider>
      </body>
    </html>
  )
}
