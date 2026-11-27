import { config } from '../config.js';
import { HttpError } from '../lib/http-error.js';

import { getAccessTokenForUser } from './shopify-store.service.js';

// Shopify IDs look like "gid://shopify/Product/123". These helpers convert to/from "123".
export function toGid(type: 'Product' | 'Order', id: string): string {
  return `gid://shopify/${type}/${id}`;
}
export function fromGid(gid: string): string {
  return gid.split('/').pop() ?? gid;
}

// Sends one GraphQL query/mutation to the Shopify store the user connected.
export async function shopifyGraphql<T>(userId: string, query: string, variables: object = {}): Promise<T> {
  const { shop, accessToken } = await getAccessTokenForUser(userId); // refreshes the token if needed

  const res = await fetch(`https://${shop}/admin/api/${config.shopify.apiVersion}/graphql.json`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Shopify-Access-Token': accessToken, // ← "Login #2": our app proving it may access this store
    },
    body: JSON.stringify({ query, variables }),
  });

  if (res.status === 401) throw new HttpError(401, 'Shopify access was revoked. Connect the store again.');
  if (!res.ok) throw new HttpError(502, `Shopify request failed (${res.status})`);

  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) throw new HttpError(502, `Shopify error: ${body.errors[0]!.message}`);
  return body.data as T;
}

// Mutations report problems (like "Title can't be blank") in userErrors instead of failing
export function throwIfUserErrors(userErrors: { message: string }[]) {
  if (userErrors.length > 0) throw new HttpError(400, userErrors.map((e) => e.message).join(', '));
}