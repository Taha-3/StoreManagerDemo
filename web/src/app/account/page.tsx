import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
// This component runs on the SERVER (no "use client"), so it calls Express directly.
async function AccountDetails() {
const cookieHeader = (await cookies()).toString(); // the browser's cookies, including the login cookie
const apiUrl = process.env.API_URL ?? "http://localhost:4000";
const res = await fetch(`${apiUrl}/api/me`, { headers: { cookie: cookieHeader } });
if (!res.ok) return <p>You are not logged in.</p>;
const { user } = await res.json();
return (
<p>
The server fetched your account: <strong>{user.email}</strong>
</p>
);
}
export default function AccountPage() {
return (
<div className="card">
<p>
<Link href="/dashboard">← Dashboard</Link>
</p>
<h1>Account (loaded on the server)</h1>
<Suspense fallback={<p>Loading...</p>}>
<AccountDetails />
</Suspense>
</div>
);
}