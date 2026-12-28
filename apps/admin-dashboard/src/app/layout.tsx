import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'FreshBasket Admin Console',
  description: 'Operations, inventory, order, supplier, and analytics console for FreshBasket.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F4F7F3] text-[#202820]">{children}</body>
    </html>
  );
}
