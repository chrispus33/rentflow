import type { ReactNode } from 'react'
import type { Metadata } from 'next'
import './styles.css'

export const metadata: Metadata = {
  title: 'RentFlow | Rental management',
  description: 'Manage properties, track rent payments and stay connected with your team.',
  icons: { icon: '/favicon.svg' },
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f6f8fa] antialiased">
        <div id="root">{children}</div>
      </body>
    </html>
  )
}
