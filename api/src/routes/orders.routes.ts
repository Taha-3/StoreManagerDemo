import { Router } from 'express';

import * as orderService from '../services/order.service.js';

export const ordersRouter = Router();

// GET /api/orders → latest orders from the connected Shopify store
ordersRouter.get('/', async (req, res) => {
  res.json(await orderService.listOrders(req.user!.id));
});

// POST /api/orders/123/fulfill → mark as shipped
ordersRouter.post('/:id/fulfill', async (req, res) => {
  res.json(await orderService.fulfillOrder(req.user!.id, req.params.id));
});

// POST /api/orders/123/close → mark as closed
ordersRouter.post('/:id/close', async (req, res) => {
  res.json(await orderService.closeOrder(req.user!.id, req.params.id));
});