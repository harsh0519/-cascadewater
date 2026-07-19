import type { Metadata } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { Sidebar } from '@/components/layout/Sidebar'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'CascadeWater — Circular Water Intelligence Platform',
  description:
    'Decision-support platform for cascading water use planning in a circular economy context. Pilot zone: Peenya Industrial Estate, Bengaluru.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full`}>
      <body className="h-full antialiased">
        <Sidebar />
        <main className="ml-60 min-h-screen overflow-auto">
          {children}
        </main>
      </body>
    </html>
  )
}
