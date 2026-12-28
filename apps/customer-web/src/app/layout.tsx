import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/components/providers';
import { Navbar } from '@/components/navbar';
import { CartDrawer } from '@/components/cart-drawer';
import { Footer } from '@/components/footer';

export const metadata: Metadata = {
  title: 'FreshBasket — Fresh from Farm. Fast to Home.',
  description:
    'Fresh fruits and vegetables sourced from partner farms, graded in FreshBasket local fulfilment centres, and delivered in 10–30 minutes across Guntur & Vijayawada.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F8FBF6] text-[#202820]">
        <AppProvider>
          <Navbar />
          <CartDrawer />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
