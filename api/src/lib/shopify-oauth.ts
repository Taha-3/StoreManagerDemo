import crypto from 'node:crypto';

import { config } from '../config.js';

import { HttpError } from './http-error.js';

// What Shopify sends back when we trade a code (or refresh token) for an access token
export type TokenResponse = {
  access_token: string;
  scope: string;
  expires_in: number; // seconds (3600 = 1 hour)
  refresh_token: string;
  refresh_token_expires_in: number; // seconds (90 days)
};

// Only real Shopify store addresses are allowed, e.g. my-store.myshopify.com
// The ^ and $ matter: without them "my-store.myshopify.com.evil.com" would pass.
const SHOP_DOMAIN = /^[a-zA-Z0-9][a-zA-Z0-9-]*\.myshopify\.com$/;

export function isValidShopDomain(shop: string): boolean {
  return SHOP_DOMAIN.test(shop);
}

// A random, unguessable value we check again when Shopify sends the user back (stops CSRF attacks)
export function createState(): string {
  return crypto.randomBytes(16).toString('hex');
}

export function redirectUri(): string {
  return `${config.appUrl}/api/shopify/callback`;
}

// Step 1: the Shopify page that asks the merchant "Allow this app?"
export function buildAuthorizeUrl(shop: string, state: string): string {
  const params = new URLSearchParams({
    client_id: config.shopify.clientId,
    scope: config.shopify.scopes,
    redirect_uri: redirectUri(),
    state,
  });
  return `https://${shop}/admin/oauth/authorize?${params.toString()}`;
}

// Step 2: prove the callback really came from Shopify.
// Shopify signs the query string with our client secret; we re-calculate the signature and compare.
export function verifyCallbackHmac(params: URLSearchParams, secret: string): boolean {
  const received = params.get('hmac');
  if (!received) return false;

  const message = [...params.entries()]
    .filter(([key]) => key !== 'hmac')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('&');

  const expected = crypto.createHmac('sha256', secret).update(message).digest('hex');
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b); // safe comparison
}

// Sends a form POST to Shopify's token endpoint (used for both steps below)
async function requestToken(shop: string, body: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch(`https://${shop}/admin/oauth/access_token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
    body: new URLSearchParams({
      client_id: config.shopify.clientId,
      client_secret: config.shopify.clientSecret,
      ...body,
    }),
  });
  if (res.status === 401) throw new HttpError(401, 'Shopify rejected the token request. Connect the store again.');
  if (!res.ok) throw new HttpError(502, `Shopify token request failed (${res.status})`);
  return (await res.json()) as TokenResponse;
}

// Step 3: trade the one-time code for an access token + refresh token
export function exchangeCodeForToken(shop: string, code: string): Promise<TokenResponse> {
  return requestToken(shop, { code, expiring: '1' }); // expiring=1 → required for new public apps
}

// Later: the access token lasts 1 hour, so we swap the refresh token for a new pair
export function refreshAccessToken(shop: string, refreshToken: string): Promise<TokenResponse> {
  return requestToken(shop, { grant_type: 'refresh_token', refresh_token: refreshToken });
}