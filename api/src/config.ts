import 'dotenv/config';
// Reads a setting from .env and stops the app early if it's missing.
function required(name: string): string {
const value = process.env[name];
if (!value) throw new Error(`Missing environment variable: ${name}`);
return value;
}
export const config = {
port: Number(process.env.PORT ?? 4000),
databaseUrl: required('DATABASE_URL'),
appUrl: required('APP_URL'),
betterAuthUrl: required('BETTER_AUTH_URL'),
betterAuthSecret: required('BETTER_AUTH_SECRET'),
cookieSecret: required('COOKIE_SECRET'),
shopify: {
clientId: required('SHOPIFY_CLIENT_ID'),
clientSecret: required('SHOPIFY_CLIENT_SECRET'),
scopes: required('SHOPIFY_SCOPES'),
apiVersion: required('SHOPIFY_API_VERSION'),
},
};