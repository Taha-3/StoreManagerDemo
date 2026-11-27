import { Router } from 'express';

import { config } from '../config.js';
import { HttpError } from '../lib/http-error.js';
import {
  buildAuthorizeUrl,
  createState,
  exchangeCodeForToken,
  isValidShopDomain,
  verifyCallbackHmac,
} from '../lib/shopify-oauth.js';
import * as storeService from '../services/shopify-store.service.js';

export const shopifyRouter = Router();

const STATE_COOKIE = 'shopify_oauth_state';

// GET /api/shopify/status → is a store connected?
shopifyRouter.get('/status', async (req, res) => {
  const store = await storeService.findStoreForUser(req.user!.id);
  res.json(store ? { connected: true, shop: store.shop, scope: store.scope } : { connected: false });
});

// GET /api/shopify/connect?shop=my-store.myshopify.com
// The browser is sent here when the user clicks "Connect". We send them on to Shopify.
shopifyRouter.get('/connect', (req, res) => {
  const shop = String(req.query.shop ?? '').trim().toLowerCase();
  if (!isValidShopDomain(shop)) throw new HttpError(400, 'Enter a store like my-store.myshopify.com');

  const state = createState();
  // Remember the state in a short-lived, signed cookie so we can check it in the callback
  res.cookie(STATE_COOKIE, state, {
    httpOnly: true,
    signed: true,
    sameSite: 'lax',
    secure: config.appUrl.startsWith('https://'),
    maxAge: 10 * 60 * 1000, // 10 minutes
  });
  res.redirect(buildAuthorizeUrl(shop, state));
});

// GET /api/shopify/callback?code=...&hmac=...&shop=...&state=...&timestamp=...
// Shopify sends the merchant back here after they click "Install".
shopifyRouter.get('/callback', async (req, res) => {
  const params = new URL(req.originalUrl, 'http://placeholder').searchParams;
  const shop = params.get('shop') ?? '';
  const code = params.get('code') ?? '';

  // Check 1: is it the same browser that started the flow?
  if (!params.get('state') || params.get('state') !== req.signedCookies[STATE_COOKIE]) {
    throw new HttpError(403, 'State does not match. Start the connection again.');
  }
  // Check 2: did this really come from Shopify?
  if (!verifyCallbackHmac(params, config.shopify.clientSecret)) {
    throw new HttpError(403, 'Invalid signature (hmac)');
  }
  // Check 3: is the shop a real Shopify address?
  if (!isValidShopDomain(shop) || !code) throw new HttpError(400, 'Invalid shop or code');

  // All good: trade the code for tokens
  const token = await exchangeCodeForToken(shop, code);

  // Check 4: did the merchant grant every permission we asked for?
  const granted = token.scope.split(',');
  // A write_ scope includes its read_ scope, so either one counts
  const hasScope = (s: string) => granted.includes(s) || granted.includes(s.replace(/^read_/, 'write_'));
  const missing = config.shopify.scopes.split(',').filter((s) => !hasScope(s));
  if (missing.length > 0) throw new HttpError(403, `Missing permissions: ${missing.join(', ')}`);

  await storeService.saveStore(req.user!.id, shop, token);
  res.clearCookie(STATE_COOKIE);
  res.redirect(`${config.appUrl}/dashboard?shopify=connected`);
});

// DELETE /api/shopify → forget the connected store
shopifyRouter.delete('/', async (req, res) => {
  await storeService.disconnectStore(req.user!.id);
  res.status(204).end();
});