import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="col lost">
      <h1 className="page-title">Not here.</h1>
      <p className="page-intro">That page doesn&apos;t exist — or it moved.</p>
      <p style={{ marginTop: 24, display: "flex", gap: 10 }}>
        <Link href="/" className="btn btn-solid">Home</Link>
        <Link href="/work" className="btn">Work</Link>
      </p>
    </main>
  );
}
