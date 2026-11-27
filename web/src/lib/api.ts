export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
const res = await fetch(path, {
...options,
 headers: { "Content-Type": "application/json", ...options.headers },
  });
   const body = res.status === 204 ? null : await res.json();
  if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status})`);
  return body as T;
}