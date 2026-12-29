import "./style.css";

export const metadata = { title: "Poker Craft" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body>
    <header><b>♠</b> Poker Craft</header>
    <main>{children}</main>
  </body></html>;
}
