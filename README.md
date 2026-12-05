# Boty storefront

Boty reads its product catalog from Kanitt POS and creates pending website orders in Kanitt. Products hidden in **Kanitt POS → Storefront → Catalog** are not listed. Product IDs, variant IDs, prices, and stock are checked by Kanitt again when an order is submitted.

## Connect to Kanitt

1. In Kanitt POS, mark the products you want to sell as **Visible** under **Storefront → Catalog**.
2. Create a storefront API key in **Storefront → Website API**. If a key was ever pasted into a chat, ticket, or source file, revoke it and create a new one.
3. Copy `.env.example` to `.env.local` and set `KANITT_API_BASE_URL` (for example `https://saas.kanitt.com/api`) and `KANITT_STOREFRONT_API_KEY`.
4. Restart the Next.js server. Customers create an account or sign in at `/account`, save a phone number and delivery address, then place orders from the cart.

The Kanitt key and customer session token stay on the server. Boty stores the customer session in an HTTP-only cookie. Kanitt records orders in **Storefront → Online Orders** with the `WEBSITE` channel; the seller updates delivery status and tracking notes there. Customers see their order history at `/account` and status progress at `/order/[orderNumber]`. A seller must confirm the order; payment collection and shipping charges are not integrated yet.

The Kanitt Prisma schema adds the `StorefrontAccount` table and links website orders to the customer account. Apply the schema update and regenerate Prisma Client before starting the updated Kanitt API (`bun run prisma:push`, then `bun run prisma:generate`). In Kanitt’s server `.env`, set `STOREFRONT_SESSION_SECRET` to a long random secret, or the API will use its configured `JWT_SECRET`.

Catalog visibility is shared with Kanitt and Social Commerce. Prices shown in the browser are estimates; Kanitt calculates the authoritative total and rechecks stock on submit.
