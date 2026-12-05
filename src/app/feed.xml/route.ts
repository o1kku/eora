import { getAll } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;" })[c]!);

/** RFC 822 date, as RSS requires. */
const rfc822 = (iso: string) => new Date(iso).toUTCString();

export async function GET() {
  const posts = await getAll("writing");
  const items = posts.map(({ slug, meta }) => {
    const link = `${site.url}/writing/${slug}`;
    return `    <item>
      <title>${escape(meta.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${rfc822(meta.date)}</pubDate>
      <description>${escape(meta.summary)}</description>
    </item>`;
  });
  // The newest post's date, not the build time, so the same content builds the same feed.
  const lastBuildDate = posts.length ? `\n    <lastBuildDate>${rfc822(posts[0].meta.date)}</lastBuildDate>` : "";

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escape(site.name)}</title>
    <link>${site.url}/</link>
    <description>${escape(site.description)}</description>
    <language>en</language>${lastBuildDate}
    <atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
