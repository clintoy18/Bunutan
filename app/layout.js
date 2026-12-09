import './globals.css';

export const metadata = { title: 'Manito / Manita' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="wrap"><div className="panel">{children}</div></div>
      </body>
    </html>
  );
}
