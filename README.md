This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy

The site is a static export (`out/`) served by Cloudflare Workers as static assets, with no Worker script. `wrangler.jsonc` configures the Worker, and `public/_headers` sets the content types that the export drops.

To preview the production build locally, run `npm run build`, then `npm start`, which runs `wrangler dev`. The e2e tests use the same server.

Workers Builds deploys from GitHub. To set it up, in the Cloudflare dashboard:

1. Create a Worker from the GitHub repository. Set **Build command** to `npm run build` and keep **Deploy command** as `npx wrangler deploy`.
2. In **Settings** > **Build** > **Branch control**, select **Enable Preview Builds**. Set **Preview command** to `npx wrangler preview`. Each push to a non-production branch then gets a preview URL, and each branch keeps a stable alias URL. The alias URL of `dev` is staging.
3. Add the custom domain `eora.fi` to the Worker.
4. Add a proxied DNS record for `www`, and a redirect rule that sends `www.eora.fi` to `https://eora.fi`, keeping the path.

Work branches merge into `dev`, which staging serves. A release is a PR from `dev` into `main`, and Workers Builds deploys `main` to production.

After you push a branch, run the e2e tests against its preview URL:

```bash
BASE_URL=<preview URL> npm run test:e2e
```
