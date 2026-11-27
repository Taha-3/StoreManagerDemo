import { toNodeHandler } from 'better-auth/node';
import cookieParser from 'cookie-parser';
import express from 'express';

import { config } from './config.js';
import { auth } from './lib/auth.js';
import { errorHandler } from './middleware/error-handler.js';
import { requireAuth } from './middleware/require-auth.js';
import { ordersRouter } from './routes/orders.routes.js';
import { productsRouter } from './routes/products.routes.js';
import { shopifyRouter } from './routes/shopify.routes.js';

export const app = express();

// 1. Better Auth handles everything under /api/auth (sign-up, sign-in, sign-out...).
//    It MUST come before express.json(), or the login requests break.
app.all('/api/auth/*splat', toNodeHandler(auth));

// 2. Read JSON request bodies into req.body
app.use(express.json());
app.use(cookieParser(config.cookieSecret)); // read (signed) cookies into req.cookies / req.signedCookies

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// 3. "Who am I?" — only works when logged in
app.get('/api/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// 4. Products and orders from Shopify (login required)
app.use('/api/products', requireAuth, productsRouter);
app.use('/api/orders', requireAuth, ordersRouter);

// 5. Connecting a Shopify store (also requires login, so we know WHICH user owns the store)
app.use('/api/shopify', requireAuth, shopifyRouter);

app.use(errorHandler); // must be LAST