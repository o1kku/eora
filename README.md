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

## Access codes

A code unlocks the body of locked entries for anyone who opens a link with it. Codes are a convenience, not security: the locked text is in this public repo and in each page's source. Lists, the feed and the sitemap show every entry, and each entry page always shows its title and date.

Projects are locked by default, and posts are public. To lock a post, or to unlock a project, set `locked` in the entry's `meta`:

```js
export const meta = {
  title: "A post",
  date: "2026-12-10",
  summary: "One line.",
  locked: true,
};
```

To add a code:

1. Generate a random code and its SHA-256:

   ```bash
   node -e 'const c = require("crypto").randomBytes(12).toString("base64url"); console.log(c, require("crypto").createHash("sha256").update(c).digest("hex"))'
   ```

2. Add the hash to `codes` in `src/content/access.ts`, with a note and what the code grants. Never commit the code itself. Keep the note neutral: never name a company or a person.

   ```ts
   { hash: "<sha-256>", note: "shared 2026-12", grants: { projects: "all" }, expires: "2027-03-31" },
   ```

   `grants` takes `"all"` or a list of slugs for each kind, for example `{ projects: ["p1", "p2"], writing: ["p3"] }`. `expires` is optional and is the last day, in UTC, that the code works. The build fails if a grant names a slug that has no file.

3. Deploy, then share a link to any page with the code, such as `https://eora.fi/projects?code=<code>`.

The visitor's browser keeps the hashes of the codes they used. To revoke a code, delete it from `codes`. It stops working at the next deploy.

The codes with an `e2e:` note are for the tests, and anyone can read their plaintext in `e2e/access.spec.ts`. Never let one unlock a real locked entry. The `e2e: all writing` code grants every post, so before you lock a post, change that code to grant only `hello`.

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
