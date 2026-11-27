"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { api } from "@/lib/api";

type Product = { id: string; title: string; status: string; inventory: number };

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  useEffect(() => {
    api<Product[]>("/api/products").then(setProducts).catch((e) => setError(e.message));
  }, []);

  async function saveTitle(id: string) {
    try {
      // PATCH /api/products/:id → Express → Shopify productUpdate mutation
      const updated = await api<Product>(`/api/products/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ title: newTitle }),
      });
      setProducts((list) => list.map((p) => (p.id === id ? updated : p)));
      setEditingId(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="card">
      <p>
        <Link href="/dashboard">← Dashboard</Link>
      </p>
      <h1>Products</h1>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Title</th>
            <th>Status</th>
            <th>Stock</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>
                {editingId === p.id ? (
                  <input value={newTitle} onChange={(e) => setNewTitle(e.target.value)} autoFocus />
                ) : (
                  p.title
                )}
              </td>
              <td>{p.status}</td>
              <td>{p.inventory}</td>
              <td>
                {editingId === p.id ? (
                  <div className="row">
                    <button onClick={() => saveTitle(p.id)}>Save</button>
                    <button className="secondary" onClick={() => setEditingId(null)}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    className="secondary"
                    onClick={() => {
                      setEditingId(p.id);
                      setNewTitle(p.title);
                    }}
                  >
                    Edit title
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}