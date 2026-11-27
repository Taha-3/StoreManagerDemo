import { fromGid, shopifyGraphql, throwIfUserErrors, toGid } from './shopify-graphql.service.js';

type ShopifyProduct = { id: string; title: string; status: string; totalInventory: number };

// Turn Shopify's shape into the simple shape our frontend uses
function toProduct(p: ShopifyProduct) {
  return { id: fromGid(p.id), title: p.title, status: p.status, inventory: p.totalInventory };
}

const LIST_PRODUCTS = `#graphql
  query ListProducts {
    products(first: 20, sortKey: TITLE) {
      nodes { id title status totalInventory }
    }
  }`;

const UPDATE_PRODUCT_TITLE = `#graphql
  mutation UpdateProductTitle($product: ProductUpdateInput!) {
    productUpdate(product: $product) {
      product { id title status totalInventory }
      userErrors { field message }
    }
  }`;

export async function listProducts(userId: string) {
  const data = await shopifyGraphql<{ products: { nodes: ShopifyProduct[] } }>(userId, LIST_PRODUCTS);
  return data.products.nodes.map(toProduct);
}

export async function updateProductTitle(userId: string, productId: string, title: string) {
  const data = await shopifyGraphql<{
    productUpdate: { product: ShopifyProduct | null; userErrors: { message: string }[] };
  }>(userId, UPDATE_PRODUCT_TITLE, { product: { id: toGid('Product', productId), title } });

  throwIfUserErrors(data.productUpdate.userErrors);
  return toProduct(data.productUpdate.product!);
}