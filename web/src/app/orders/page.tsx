"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { api } from "@/lib/api";

type Order = {
  id: string;
  name: string;
  closed: boolean;
  paymentStatus: string | null;
  fulfillmentStatus: string;
  total: string;
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    api<Order[]>("/api/orders").then(setOrders).catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  async function runAction(id: string, action: "fulfill" | "close") {
    setBusyId(id);
    setError("");
    try {
      await api(`/api/orders/${id}/${action}`, { method: "POST" }); // Express → Shopify mutation
      load(); // reload to show the new status
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="card">
      <p>
        <Link href="/dashboard">← Dashboard</Link>
      </p>
      <h1>Orders</h1>
      {error && <p className="error">{error}</p>}
      <table>
        <thead>
          <tr>
            <th>Order</th>
            <th>Total</th>
            <th>Payment</th>
            <th>Fulfillment</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                {o.name} {o.closed && <span className="muted">(closed)</span>}
              </td>
              <td>{o.total}</td>
              <td>{o.paymentStatus ?? "-"}</td>
              <td>{o.fulfillmentStatus}</td>
              <td className="row">
                <button
                  disabled={busyId === o.id || o.fulfillmentStatus === "FULFILLED"}
                  onClick={() => runAction(o.id, "fulfill")}
                >
                  Mark fulfilled
                </button>
                <button
                  className="secondary"
                  disabled={busyId === o.id || o.closed}
                  onClick={() => runAction(o.id, "close")}
                >
                  Close
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}