import type { Metadata, Viewport } from 'next'
import { Fraunces, Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

// Warm serif with a printed-menu feel, used for headlines and the meal name.
const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  style: ['normal', 'italic'],
  display: 'swap',
})

export const metadata: Metadata = {
  title: "MealSpin — What's for dinner?",
  description: 'Spin the plate, pick this week’s dinner.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'MealSpin',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FBF4E6',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${fraunces.variable}`}>
      <body className="bg-cream text-ink flex flex-col font-sans" style={{ minHeight: '100dvh' }}>
        <div className="diner-trim" aria-hidden="true" />
        <main className="flex-1 flex flex-col w-full">{children}</main>
      </body>
    </html>
  )
}
