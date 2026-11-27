import { HttpError } from '../lib/http-error.js';
import { prisma } from '../lib/prisma.js';
import { refreshAccessToken, type TokenResponse } from '../lib/shopify-oauth.js';

// Turns "expires in 3600 seconds" into an exact date
function secondsFromNow(seconds: number): Date {
  return new Date(Date.now() + seconds * 1000);
}

function tokenFields(token: TokenResponse) {
  return {
    accessToken: token.access_token,
    accessTokenExpiresAt: secondsFromNow(token.expires_in),
    refreshToken: token.refresh_token,
    refreshTokenExpiresAt: secondsFromNow(token.refresh_token_expires_in),
    scope: token.scope,
  };
}

// Save (or update) the store a user just connected
export function saveStore(userId: string, shop: string, token: TokenResponse) {
  return prisma.shopifyStore.upsert({
    where: { userId },
    create: { userId, shop, ...tokenFields(token) },
    update: { shop, ...tokenFields(token) },
  });
}

export function findStoreForUser(userId: string) {
  return prisma.shopifyStore.findUnique({ where: { userId } });
}

// Returns a working access token, refreshing it first if it's about to expire
export async function getAccessTokenForUser(userId: string): Promise<{ shop: string; accessToken: string }> {
  const store = await findStoreForUser(userId);
  if (!store) throw new HttpError(400, 'Connect a Shopify store first');

  const oneMinuteFromNow = Date.now() + 60_000;
  if (store.accessTokenExpiresAt.getTime() > oneMinuteFromNow) {
    return { shop: store.shop, accessToken: store.accessToken }; // still fresh
  }

  // Expired (or about to): swap the refresh token for a new pair and save it
  const token = await refreshAccessToken(store.shop, store.refreshToken);
  await prisma.shopifyStore.update({ where: { userId }, data: tokenFields(token) });
  return { shop: store.shop, accessToken: token.access_token };
}

export function disconnectStore(userId: string) {
  return prisma.shopifyStore.deleteMany({ where: { userId } });
}