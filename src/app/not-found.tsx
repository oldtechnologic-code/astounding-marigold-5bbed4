import Link from "next/link";

export default function NotFound() {
  return (
    <main
      className="foundation-stage"
      style={{ display: "grid", minHeight: "100svh", placeItems: "center" }}
    >
      <section>
        <p className="font-mono">404</p>
        <h1 className="font-display">Page introuvable.</h1>
        <Link href="/fr">Ahmed Red Cars</Link>
      </section>
    </main>
  );
}
