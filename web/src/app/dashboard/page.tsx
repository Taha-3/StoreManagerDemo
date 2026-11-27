"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

type StoreStatus = { connected: false } | { connected: true; shop: string; scope: string };

export default function DashboardPage() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession(); // asks /api/auth/get-session
  const [store, setStore] = useState<StoreStatus | null>(null);
  const [shop, setShop] = useState("");

  // Once we know who's logged in, ask the API whether a Shopify store is connected
  useEffect(() => {
    if (session) api<StoreStatus>("/api/shopify/status").then(setStore);
  }, [session]);

  if (isPending) return <p>Loading...</p>;
  if (!session) {
    return (
      <div className="card">
        <p>You are not logged in.</p>
        <Link href="/login">Log in</Link>
      </div>
    );
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/login");
  }

  function handleConnect(e: React.FormEvent) {
    e.preventDefault();
    // A full page visit (not fetch): the API will redirect the browser on to Shopify.
    // router.push() would NOT work here, because /api/... is not a Next.js page.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- intentional full page load
    window.location.href = `/api/shopify/connect?shop=${encodeURIComponent(shop.trim())}`;
  }

  async function handleDisconnect() {
    await api("/api/shopify", { method: "DELETE" });
    setStore({ connected: false });
  }

  return (
    <>
      <div className="card">
        <h1>Dashboard</h1>
        <p>
          Logged in as <strong>{session.user.email}</strong>
        </p>
        <div className="row">
          <Link href="/account">Account (server-side example)</Link>
          <button className="secondary" onClick={handleSignOut}>
            Sign out
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Shopify store</h2>
        {store === null && <p>Checking...</p>}
        {store?.connected === false && (
          <form onSubmit={handleConnect} className="row">
            <input
              placeholder="your-store.myshopify.com"
              value={shop}
              onChange={(e) => setShop(e.target.value)}
              required
              style={{ minWidth: 280 }}
            />
            <button type="submit">Connect Shopify store</button>
          </form>
        )}
        {store?.connected && (
          <>
            <p>
              Connected to <strong>{store.shop}</strong>
            </p>
            <div className="row">
              <Link href="/products">Manage products</Link>
              <Link href="/orders">Manage orders</Link>
              <button className="secondary" onClick={handleDisconnect}>
                Disconnect
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}