# Mavka Flower Studio

[![CI](https://github.com/anahrbn/mavka-flower-studio/actions/workflows/ci.yml/badge.svg)](https://github.com/anahrbn/mavka-flower-studio/actions/workflows/ci.yml)

An accessible flower shop built with Next.js, GraphQL, Stripe and an AI florist that helps you choose a bouquet.

**Live demo:** https://mavka-flower-studio.vercel.app

> Payments run in Stripe test mode. Use the card `4242 4242 4242 4242` with any future date and any CVC.

![Home page](docs/screenshots/home.jpg)

## About this project

I'm Anastasiia, and I designed and built Mavka on my own, from the first sketch to deployment. I wanted to show how I work on a real product: accessible by default, secure on the server, and fast in production.

- **Accessible:** built to WCAG 2.2 AA and tested with VoiceOver and keyboard only. Lighthouse scores 100 for Accessibility, Best Practices and SEO on every page.
- **AI that can't go off-script:** the AI florist returns structured data through a forced tool call, and every pick is checked against the database before it reaches the page.
- **Production-minded:** Stripe Checkout, prices checked on the server, rate limiting, and tests and CI on every push.

[LinkedIn](https://www.linkedin.com/in/anastasiia-horban)

## Features

- Search by bouquet name and description, from the header or the shop page
- Catalog with filters by occasion and palette, sorting, and "Show more" pagination
- Product pages with size options, prerendered at build time
- Cart stored in a cookie, with instant quantity updates
- Checkout through Stripe, with an order confirmation page
- AI florist that recommends bouquets from the catalog based on a short description
- Custom 404, error and loading states

| Shop with filters                                    | AI florist                                                  | Cart                                    |
| ---------------------------------------------------- | ----------------------------------------------------------- | --------------------------------------- |
| ![Shop page with filters](docs/screenshots/shop.jpg) | ![AI florist recommendations](docs/screenshots/florist.jpg) | ![Cart page](docs/screenshots/cart.jpg) |

## Tech stack

- **Next.js 16** (App Router, Server Components, Server Actions, Cache Components), **React 19**, **TypeScript** (strict)
- **Tailwind CSS 4**, shadcn/ui (Base UI)
- **GraphQL** API with GraphQL Yoga and GraphQL Code Generator
- **PostgreSQL** on Neon with **Prisma**
- **Stripe Checkout**
- **Claude API** (Anthropic SDK) for the AI florist
- **Vitest** and Testing Library
- Deployed on **Vercel**

## Architecture

```
Browser ──► Next.js on Vercel
              ├─ Server Components ──┐
              │                      ├─► src/lib/products.ts ('use cache') ─► Prisma ─► PostgreSQL (Neon)
              ├─ /api/graphql (Yoga) ┘
              ├─ Server Actions ─► cart cookie, Stripe Checkout, Claude API
```

- Pages are Server Components that read data through a shared module, so pages and GraphQL resolvers use the same queries.
- The GraphQL API serves client-side needs: "Show more" requests the next page with a cursor.
- Product queries are cached with `'use cache'`, `cacheLife('hours')` and a `products` cache tag.
- Product pages are prerendered with `generateStaticParams`. The shop page has a static shell and streams filtered results through Suspense.

### Accessibility

Built to WCAG 2.2 AA from the start, and checked with VoiceOver and keyboard only.

- Native elements first: radio inputs in a fieldset for sizes, native selects for filters, `details` for care information
- Filters apply on an explicit button press, not on change (WCAG 3.2.2)
- Result counts, cart updates and the order total are announced through live regions
- Focus moves to new content after "Show more", to the AI florist's answer, and to the heading after removing a cart item
- Visible focus everywhere, adjusted on dark and light sections; a sticky header with `scroll-padding-top` so focus is never hidden (WCAG 2.4.11)
- `prefers-reduced-motion` respected; state is never shown by color alone
- ESLint with `jsx-a11y` in strict mode

### Security

- Cart cookie is `httpOnly`, `SameSite=Lax` and `Secure` in production, and validated on every read
- Server Actions validate all input on the server; prices always come from the database, never from the browser
- The order confirmation page verifies the payment with Stripe instead of trusting the URL
- Card data never touches the server: payment happens on Stripe's hosted page
- URL search params are checked against an allowlist built from the database enums
- Secrets live only in environment variables

### AI florist

- The AI model is called only on the server, from a Server Action, so the API key never reaches the browser
- A forced tool call makes the model return structured data: bouquet slugs and short reasons
- The slug is an enum built from the catalog, and every pick is checked against the database again, so even a manipulated prompt can't make it link to a bouquet that doesn't exist
- Rate limited to 5 requests per 10 minutes per visitor, with a daily cap for the whole site. Counters live in Postgres because serverless instances share no memory, and a single atomic upsert keeps them correct under concurrent requests. IPs are hashed before they are stored.
- Tests mock the model and check that unknown bouquets are dropped, input is validated, and errors and limits show a friendly message

### Performance and SEO

- Lighthouse (mobile, production): Accessibility, Best Practices and SEO 100 on every page; Performance 95–98
- First row of product images loads eagerly for a faster LCP; the rest are lazy-loaded
- Per-product metadata, Open Graph tags, canonical URLs and JSON-LD structured data
- Sitemap generated from the database and `robots.txt`

### Trade-offs

- Stripe's hosted Checkout instead of a custom form: less control over the design, but card data never touches my server and there is no PCI scope to handle.
- The cart lives in a cookie, not the database. There are no user accounts yet, so a cookie is enough and keeps every cart read fast.
- The shop page scores around 95 for performance because results stream in after the filters. I kept it that way so the count and filters are always fresh.

## Getting started

Requirements: Node.js 20+, a PostgreSQL database, a Stripe test account and an Anthropic API key.

```bash
git clone https://github.com/anahrbn/mavka-flower-studio.git
cd mavka-flower-studio
npm install
cp .env.example .env   # then fill in the values
npx prisma migrate deploy
npx prisma db seed
npm run dev
```

Open http://localhost:3000.

## Scripts

| Command            | Description                     |
| ------------------ | ------------------------------- |
| `npm run dev`      | Start the development server    |
| `npm run build`    | Build for production            |
| `npm run test:run` | Run the tests once              |
| `npm run lint`     | Run ESLint (including jsx-a11y) |
| `npm run format`   | Format code with Prettier       |
| `npm run codegen`  | Generate GraphQL resolver types |

## What's next

- Build your own bouquet: choose the flowers, colors and wrapping yourself
- Stripe webhook that saves orders to the database
- Mobile navigation menu
- Language switcher
