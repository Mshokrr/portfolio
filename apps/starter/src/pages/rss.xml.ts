// Everything the site publishes, as an RSS feed at /rss.xml: every listed
// post of every kind (journal posts, career steps, projects and pages),
// newest first, in full, each linking to its own page. Hidden posts stay out,
// as they do from every list; drafts never reach the site at all.
import rss from "@astrojs/rss"
import type { APIContext } from "astro"
import { allPosts, authorsOf, categoryOf, feed, hrefOf, listed, type Post } from "../lib/content"

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** A post's HTML with its links and images made absolute, which feed readers need. */
const absolute = (html: string, site: URL) =>
  html.replace(/\b(href|src)="\/(?!\/)/g, (_, attribute) => `${attribute}="${new URL("/", site).href}`)

/** Where each kind sits on the site, as the feed's first category. */
const section: Record<Post["data"]["kind"], string> = {
  journal: "Journal",
  career: "Experience",
  project: "Work",
  page: "Page",
}

/** A career step is titled by its role and company; everything else by its title. */
const titleOf = ({ data }: Post) =>
  data.kind === "career" && data.role ? `${data.role} at ${data.client ?? data.title}` : data.title

export async function GET(context: APIContext) {
  const site = context.site!
  const self = new URL("/rss.xml", site).href
  const published = allPosts.filter(listed).sort((a, b) => b.data.date.getTime() - a.data.date.getTime())
  const items = await Promise.all(
    published.map(async (post) => {
      const category = categoryOf(post)
      const html = post.rendered?.html
      return {
        title: titleOf(post),
        link: hrefOf(post),
        pubDate: post.data.date,
        description: post.data.summary,
        content: html ? absolute(html, site) : undefined,
        categories: [
          section[post.data.kind],
          ...(category ? [category.data.name] : []),
          ...(post.data.tags ?? []),
        ],
        // RSS's own <author> takes an email address; names go in dc:creator.
        customData: (await authorsOf(post))
          .map((author) => `<dc:creator>${escape(author.data.name)}</dc:creator>`)
          .join(""),
      }
    })
  )
  return rss({
    title: feed.title,
    description: feed.description,
    site,
    // The site's addresses have no trailing slash (astro.config.mjs).
    trailingSlash: false,
    xmlns: { dc: "http://purl.org/dc/elements/1.1/", atom: "http://www.w3.org/2005/Atom" },
    items,
    customData: [
      "<language>en</language>",
      // Where the feed itself lives, as validators and some readers expect.
      `<atom:link href="${self}" rel="self" type="application/rss+xml"/>`,
      // When the feed was last built, which is when it last changed.
      `<lastBuildDate>${new Date().toUTCString()}</lastBuildDate>`,
    ].join(""),
  })
}
