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

## Project fields

A project's `meta` can also have these fields. Each one is optional.

```js
export const meta = {
  title: "A project",
  date: "2026-12-10",
  summary: "One line.",
  role: "Solo developer",
  stack: ["Next.js", "TypeScript"],
  year: 2024,
  links: { repo: "https://github.com/you/a-project", demo: "https://a-project.example" },
  cover: { src: "/covers/a-project.png", alt: "The app's home screen" },
};
```

- `year` is the year you made the project. `date` is the day its page went up, and the lists sort by `date`.
- `links` takes `repo`, `demo`, or both, as full `https://` URLs.
- Put the cover image in `public/covers/`. Its `src` is the path from `public/`, so `public/covers/a-project.png` is `/covers/a-project.png`. The image is shown as it is, cropped to 16:9, so export it at that ratio and about 1280 pixels wide.

`/projects` shows each project as a card with its cover, role, stack and links. The project's page shows the role, year, stack, links and cover above the body. These fields are public, like the title, so a locked project still shows them.

The build fails and names the file if a field has the wrong type, a link is not an `http` or `https` URL, or the cover file is missing.

## Project filters

Visitors filter the projects on `/projects` by these fields of a project's `meta`. Each one is optional. Leave out a field when you don't know its value.

```js
export const meta = {
  title: "A project",
  date: "2026-12-10",
  summary: "One line.",
  type: ["Web", "Database"],
  madeFor: ["Course"],
  stack: ["Python", "PostgreSQL"],
  team: "Group",
  ai: "Some AI",
};
```

- `type` is a list of what the project is, such as `Web`, `Game` or `Hardware`.
- `madeFor` is a list of what you made it for, such as `Course` or `Hackathon`.
- `stack` is a list of the languages, frameworks, databases, hardware and tools that it uses.
- `team` is one value: `Solo` or `Group`.
- `ai` is one value for how much of the work AI did: `No AI`, `Some AI` or `Heavy AI (over 50%)`.

`src/lib/project-filters.ts` lists every option. The text of an option is the value you write in `meta` and the label on the page, so copy it exactly. The page sorts the options of each group by how many projects have them. **More filters** shows the options that no project has and the groups marked `extra` in that file. The visitor's selection is in the URL, such as `/projects?type=Web`, so a filtered list can be shared.

Most new projects need no new option. Add one to that file only when a project uses something the list doesn't have, such as a rare language. The types, the build check and the page all read the same list.

The build fails and names the file if a value is not in the list, a list is empty, or a list has the same value twice. The error shows the allowed values.

Writings have no filters.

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
