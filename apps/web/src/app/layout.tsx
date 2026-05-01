import './globals.css';
import { Space_Grotesk, Syne } from 'next/font/google';
import { Nav } from '@/components/nav';
import { getSession } from '@/lib/session';

const displayFont = Syne({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['500', '700', '800'],
});

const bodyFont = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-body',
  weight: ['400', '500', '700'],
});

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();

  return (
    <html lang="en" className={`${displayFont.variable} ${bodyFont.variable}`}>
      <body>
        <div className="shell">
          <Nav session={session} />
          {children}
        </div>
      </body>
    </html>
  );
}
