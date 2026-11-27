import { HttpError } from '../lib/http-error.js';

import { fromGid, shopifyGraphql, throwIfUserErrors, toGid } from './shopify-graphql.service.js';

type ShopifyOrder = {
  id: string;
  name: string; // like "#1001"
  createdAt: string;
  closed: boolean;
  displayFinancialStatus: string | null; // PAID, PENDING, REFUNDED...
  displayFulfillmentStatus: string; // UNFULFILLED, FULFILLED...
  totalPriceSet: { shopMoney: { amount: string; currencyCode: string } };
};

function toOrder(o: ShopifyOrder) {
  return {
    id: fromGid(o.id),
    name: o.name,
    createdAt: o.createdAt,
    closed: o.closed,
    paymentStatus: o.displayFinancialStatus,
    fulfillmentStatus: o.displayFulfillmentStatus,
    total: `${o.totalPriceSet.shopMoney.amount} ${o.totalPriceSet.shopMoney.currencyCode}`,
  };
}

const ORDER_FIELDS = `id name createdAt closed displayFinancialStatus displayFulfillmentStatus
  totalPriceSet { shopMoney { amount currencyCode } }`;

const LIST_ORDERS = `#graphql
  query ListOrders {
    orders(first: 20, reverse: true) {
      nodes { ${ORDER_FIELDS} }
    }
  }`;

// An order is shipped through its "fulfillment orders" (one per location it ships from)
const GET_FULFILLMENT_ORDERS = `#graphql
  query GetFulfillmentOrders($id: ID!) {
    order(id: $id) {
      fulfillmentOrders(first: 10) {
        nodes { id status }
      }
    }
  }`;

const CREATE_FULFILLMENT = `#graphql
  mutation FulfillOrder($fulfillment: FulfillmentInput!) {
    fulfillmentCreate(fulfillment: $fulfillment) {
      fulfillment { id status }
      userErrors { field message }
    }
  }`;

const CLOSE_ORDER = `#graphql
  mutation CloseOrder($input: OrderCloseInput!) {
    orderClose(input: $input) {
      order { ${ORDER_FIELDS} }
      userErrors { field message }
    }
  }`;

export async function listOrders(userId: string) {
  const data = await shopifyGraphql<{ orders: { nodes: ShopifyOrder[] } }>(userId, LIST_ORDERS);
  return data.orders.nodes.map(toOrder);
}

// "Mark as fulfilled" = ship everything that is still open
export async function fulfillOrder(userId: string, orderId: string) {
  const data = await shopifyGraphql<{
    order: { fulfillmentOrders: { nodes: { id: string; status: string }[] } } | null;
  }>(userId, GET_FULFILLMENT_ORDERS, { id: toGid('Order', orderId) });

  if (!data.order) throw new HttpError(404, 'Order not found');
  const open = data.order.fulfillmentOrders.nodes.filter((fo) => fo.status === 'OPEN' || fo.status === 'IN_PROGRESS');
    if (open.length === 0) {
    const found = data.order.fulfillmentOrders.nodes.map((fo) => fo.status).join(', ') || 'none';
    throw new HttpError(400, `Nothing left to fulfill on this order (fulfillment orders found: ${found})`);
  }
  const result = await shopifyGraphql<{ fulfillmentCreate: { userErrors: { message: string }[] } }>(
    userId,
    CREATE_FULFILLMENT,
    {
      fulfillment: {
        lineItemsByFulfillmentOrder: open.map((fo) => ({ fulfillmentOrderId: fo.id })), // no line items = all items
        notifyCustomer: false,
      },
    },
  );
  throwIfUserErrors(result.fulfillmentCreate.userErrors);
  return { fulfilled: true };
}

// "Close order" = mark it as finished/archived
export async function closeOrder(userId: string, orderId: string) {
  const data = await shopifyGraphql<{
    orderClose: { order: ShopifyOrder | null; userErrors: { message: string }[] };
  }>(userId, CLOSE_ORDER, { input: { id: toGid('Order', orderId) } });

  throwIfUserErrors(data.orderClose.userErrors);
  return toOrder(data.orderClose.order!);
}