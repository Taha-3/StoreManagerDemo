import { Router } from 'express';

import { HttpError } from '../lib/http-error.js';
import * as productService from '../services/product.service.js';

export const productsRouter = Router();

// GET /api/products → products from the connected Shopify store
productsRouter.get('/', async (req, res) => {
  res.json(await productService.listProducts(req.user!.id));
});

// PATCH /api/products/123   body: { "title": "New title" }
productsRouter.patch('/:id', async (req, res) => {
  const title = req.body?.title;
  if (typeof title !== 'string' || title.trim() === '') throw new HttpError(400, 'title is required');
  res.json(await productService.updateProductTitle(req.user!.id, req.params.id, title.trim()));
});