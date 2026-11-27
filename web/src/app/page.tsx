import Link from "next/link";
export default function Home() {
  return (
    <div className="card">
      <h1>Store Manager</h1>
      <p className="muted">Edit your Shopify products and update orders in one place.</p>
      <div className="row">
        <Link href="/login">Log in or sign up</Link>
        <Link href="/dashboard">Go to dashboard</Link>
      </div>
    </div>
  );
}