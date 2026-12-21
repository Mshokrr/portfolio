// The site's content: the content collections Nohead's Astro loader fills from
// Nohead (src/content.config.ts), in the order the pages list them, and the
// little that several pages share. A page reads an entry's data, follows
// its references with getEntry(), and renders its body with render().
import type { ImageMetadata } from "astro"
import { getCollection, getEntries, type CollectionEntry } from "astro:content"
import { NOHEAD_API_KEY, PUBLIC_NOHEAD_SEARCH_TOKEN } from "astro:env/server"
import { imageMetadata } from "@nohead/astro"
import { Nohead } from "@nohead/sdk"

export type User = CollectionEntry<"users">
/** A user, as the pages named people before users. */
export type Person = User
/** Every post, of any kind: journal, project, career or page. */
export type Post = CollectionEntry<"posts">
export type Project = Post
export type Page = Post

/**
 * A journal category. Categories are a post's text now, not records, so a
 * category is made from its name: the same shape the pages read before.
 */
export interface Category {
  id: string
  data: { name: string; slug: string; description?: string }
}

/**
 * An image for <Image>: the original's image metadata (its URL on Nohead's
 * image CDN), its size and its alt text.
 */
export interface Photo {
  src: ImageMetadata
  width: number
  height: number
  alt: string
}

/**
 * The widths every photo is made in, wherever it shows; each image's
 * `sizes` picks one. Every width is a URL of its own, which Nohead's image
 * CDN makes on the first request and then caches, so one list shared by
 * the cards, lists and pages means a photo shown in several places is made
 * once, and most requests are cache hits. 1280 covers a phone at 3x; 1600
 * is the largest, a little under 2x for a post's cover or a gallery photo
 * on a wide screen, which doesn't show in a photo and is a third lighter.
 */
export const WIDTHS = [400, 640, 960, 1280, 1600]

type Asset = { content_type: string; image_url?: string; width?: number; height?: number; alt?: string }

/**
 * An embedded image asset as a Photo; one not processed yet is none. Its size
 * is the original's, which Astro then knows: no `srcset` width is larger than
 * it, and the image service never makes one larger than the largest of an
 * image's `widths`.
 */
export function photoOf(asset?: Asset): Photo | undefined {
  const src = imageMetadata(asset)
  return src && { src, width: src.width, height: src.height, alt: asset?.alt ?? "" }
}

/** The photos among embedded assets, in order. */
export const photosOf = (assets: Asset[] = []) =>
  assets.map(photoOf).filter((photo): photo is Photo => photo !== undefined)

/** Hand-ordered first (by `order`, from 1), then the rest, newest first. */
const byOrder = (
  a: { data: { order?: number; date?: Date } },
  b: { data: { order?: number; date?: Date } }
) =>
  (a.data.order ?? Infinity) - (b.data.order ?? Infinity) ||
  (b.data.date?.getTime() ?? 0) - (a.data.date?.getTime() ?? 0)

const newestFirst = (a: Post, b: Post) => b.data.date.getTime() - a.data.date.getTime()

/** The users, in their order on the Team page. */
export const users = (await getCollection("users")).sort(byOrder)
/** The users, as the pages named them before. */
export const people = users

/** Whose site this is: the first user, by their order. */
export const owner = users[0]?.data

/** The site's name: in every page's title, the header, link previews, covers and the feed. */
export const siteName = "Mohamed Shokr"

/** The header's live clock: where the site's owner is, and that place's time zone. */
export const clock = { city: "Cairo", timeZone: "Africa/Cairo" }

/** Where else to find the site's owner, in the order they're shown (the homepage and the footer). */
export const social = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/mshokrr/" },
  { label: "GitHub", href: "https://github.com/Mshokrr" },
  { label: "Instagram", href: "https://instagram.com/mshokrr" },
]

/** The résumé, a PDF served from public/. */
export const resume = { label: "RESUME", href: "/Mohamed-Shokr-Resume.pdf" }

/** The feed of everything the site publishes: its title, as the feed and the page head both name it. */
export const feed = {
  title: siteName,
  description: owner
    ? `Everything ${owner.name} publishes here: journal posts, experience and projects, by a ${owner.role.toLowerCase()}.`
    : `Everything ${siteName} publishes here: journal posts, experience and projects.`,
}

/** Every post, of every kind. */
export const allPosts = await getCollection("posts")
const ofKind = (kind: Post["data"]["kind"]) => allPosts.filter((post) => post.data.kind === kind)

/**
 * Whether a post shows in lists. A hidden post is still published, so its
 * own page works for anyone with the link, but it's left out of every list:
 * the journal, the work, the experience, the homepage, categories, authors,
 * "more" sections, search and the feed. Lists use `posts`, `projects` and
 * `career`; only a post's own page uses the `all…` lists.
 */
export const listed = (post: Post) => !post.data.hidden

/** Every journal post, hidden ones too, newest first: for the posts' own pages. */
export const allJournal = ofKind("journal").sort(newestFirst)
/** The journal's posts, newest first. */
export const posts = allJournal.filter(listed)

/** Every project, hidden ones too: for the projects' own pages. */
export const allProjects = ofKind("project").sort(byOrder)
/** The projects, in their order on the homepage. */
export const projects = allProjects.filter(listed)

/** Every career step, hidden ones too: for the steps' own pages. */
export const allCareer = ofKind("career").sort(newestFirst)
/** The career steps, the latest first, for the experience pages. */
export const career = allCareer.filter(listed)

/** Standalone pages, like About and the Colophon. */
export const pages = ofKind("page")

/** A career step's years: "2019 – 2022", or "2024 – Present" while it runs. */
export const periodOf = ({ data }: Post) =>
  `${data.date.getUTCFullYear()} – ${data.end_date ? data.end_date.getUTCFullYear() : "Present"}`

/** Where a post lives on the site, by its kind. */
export const hrefOf = (post: Post) =>
  ({
    journal: `/posts/${post.data.slug}`,
    project: `/work/${post.data.slug}`,
    page: `/${post.data.slug}`,
    career: `/experience/${post.data.slug}`,
  })[post.data.kind]

/** The link-preview image for pages without their own: the first project's first photo, as on the homepage. */
export const leadPhoto = photosOf(projects[0]?.data.gallery)[0]

const slugify = (name: string) =>
  name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")

/** A journal post's category, or none. */
export const categoryOf = (post: Post): Category | undefined => {
  const name = post.data.category?.trim()
  if (!name) return undefined
  const slug = slugify(name)
  return { id: slug, data: { name, slug } }
}

/** The categories with posts, by name. */
export const categories = [
  ...new Map(
    posts.flatMap((post) => {
      const category = categoryOf(post)
      return category ? [[category.id, category] as const] : []
    })
  ).values(),
].sort((a, b) => a.data.name.localeCompare(b.data.name))

export const categoryHref = (category: Category) => `/categories/${category.data.slug}`

/** A post's authors; unpublished people aren't in the collection, so they're left out. */
export const authorsOf = async (post: Post) =>
  (await getEntries(post.data.authors)).filter((author) => author !== undefined)

/** Whether the person wrote, or co-wrote, the post. */
export const byAuthor = (post: Post, person: Person) =>
  post.data.authors.some((author) => author.id === person.id)

/**
 * Public search of the posts: the site's search token and the posts' index.
 * The token is made in Nohead's web app (Search tokens) and is public: it
 * sits in the page. Without one, the site has no search box.
 */
export const search = PUBLIC_NOHEAD_SEARCH_TOKEN
  ? {
      token: PUBLIC_NOHEAD_SEARCH_TOKEN,
      index: await new Nohead({ apiKey: NOHEAD_API_KEY }).collections.searchIndex.get("posts").then(
        (searchIndex) => searchIndex.index,
        (error) => {
          throw new Error(
            "Search needs the posts' search index: give NOHEAD_API_KEY the schema:read scope, or unset PUBLIC_NOHEAD_SEARCH_TOKEN to build without search.",
            { cause: error }
          )
        }
      ),
    }
  : undefined
if (!search) console.warn("PUBLIC_NOHEAD_SEARCH_TOKEN is not set: the site is built without search.")

export const formatDate = (date: Date) =>
  date.toLocaleDateString("en-IE", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
