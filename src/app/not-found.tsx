import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="wrap lost">
      <h1 className="page-title">Not <em>here.</em></h1>
      <p className="page-intro">That page doesn&apos;t exist — or it moved. The work is still where it was.</p>
      <p style={{ marginTop: 32, display: "flex", gap: 24, flexWrap: "wrap" }}>
        <Link href="/" className="link-u">Home</Link>
        <Link href="/work" className="link-u">Work</Link>
        <Link href="/contact" className="link-u">Contact</Link>
      </p>
    </main>
  );
}
