import '@fontsource-variable/bricolage-grotesque';
import Link from 'next/link';
import Lights from '@/components/Lights';
import Parol from '@/components/Parol';
import './globals.css';

export const metadata = {
  title: 'Bunutan',
  description: 'Draw names for your Christmas gift exchange. Everyone opens one tag, and only they can see who they got.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Lights />
        <header className="site-header">
          <Link href="/" className="brand">
            <Parol className="parol" />
            Bunutan
          </Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
