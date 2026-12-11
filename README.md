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

A code unlocks the body of locked entries for anyone who opens a link with it or types it into the footer form. Codes are a convenience, not security: the locked text is in this public repo and in each page's source. Lists, the feed and the sitemap show every entry, and each entry page always shows its title and date.

Posts and projects are locked by default. To make an entry public, set `locked: false` in its `meta`:

```js
export const meta = {
  title: "A post",
  date: "2026-12-10",
  summary: "One line.",
  locked: false,
};
```

To add a code:

1. On a work branch, run `npm run code:new` with a note and what the code grants:

   ```bash
   npm run code:new -- --note "shared 2026-12" --projects all --expires 2027-03-31
   ```

   `--projects` and `--writing` each take `all` or slugs separated by commas, such as `--projects p1,p2 --writing p3`. Give at least one of them. `--expires` is optional and is the last day, in UTC, that the code works. Keep the note neutral: never name a company or a person.

   The script checks that each slug has a file and the date is real, adds the code's SHA-256 to `codes` in `src/content/access.ts`, and prints the code once, as a link. The link opens the granted entry, the granted kind's list, or the home page. The code itself never enters the repo, so keep your own note, outside the repo, of who got it.

2. Commit the change to `access.ts`, open a PR into `dev` and release it. The code works once the release deploys.

3. Share the printed link, such as `https://eora.fi/projects?code=<code>`. A link to any page with `?code=<code>` works too. To share the code by itself, tell the visitor to type it into **Have an access code?** in the footer of any page.

To change a code's note, grants or last day, edit its entry in `codes`. The build fails if a grant names a slug that has no file.

The visitor's browser keeps the hashes of the codes they used. To revoke a code, delete it from `codes`. It stops working at the next deploy.

The codes with an `e2e:` note are for the tests, and anyone can read their plaintext in `e2e/access.spec.ts`. Never let one unlock a real locked entry.

## Issues

Every issue starts from one of four forms: Feature, Bug, Critical fix or Content. Each form sets its own label and title prefix.

Cut the work branch from `dev` with the prefix that fits: `feature/` for Feature, `fix/` for Bug and Critical fix, `content/` for Content. The PR into `dev` says "Closes #<n>". A critical fix also gets a release PR from `dev` into `main` straight away.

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
