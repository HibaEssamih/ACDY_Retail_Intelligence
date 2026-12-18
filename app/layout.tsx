import "@fontsource-variable/inter/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
export const metadata = { title: "ACDY | Retail Intelligence" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>{children}</body>
    </html>
  );
}
