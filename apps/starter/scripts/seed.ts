// Uploads the content in seed/ to a Nohead project and publishes it, into the
// two collections of nohead.schema.yaml: users, and posts.
//
//   seed/users.yaml        users (Mohamed, then the demo studio's people)
//   seed/posts/*.md        posts of kind journal
//   seed/projects/*.md     posts of kind project
//   seed/career/*.md       posts of kind career
//   seed/pages/*.md        posts of kind page
//
// Push the schema first, then run it with a key that can write records and
// assets (records:read, records:write, assets:write):
//
//   npm run nohead -- schema push --yes
//   npm run seed
//
// It creates what is missing and leaves records that already exist alone,
// matched by slug, so running it again is safe and never overwrites edits.
//
// `npm run seed -- --dry-run` builds every record without a key or the
// network, and checks it against nohead.schema.yaml.
import { openAsBlob } from "node:fs"
import { readdir, readFile } from "node:fs/promises"
import { basename, join } from "node:path"
import { Nohead } from "@nohead/sdk"
import { parse } from "yaml"

const dryRun = process.argv.includes("--dry-run")
const root = join(import.meta.dirname, "..")
const seed = join(root, "seed")
// The SDK reads NOHEAD_API_KEY itself.
const nohead = dryRun ? undefined : new Nohead()

/** A Markdown file's YAML front matter and its body. */
async function markdown(path: string) {
  const text = await readFile(path, "utf8")
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text)
  if (!match) throw new Error(`${path} has no front matter`)
  return { data: parse(match[1]!), body: match[2]!.trim() }
}

/** The Markdown files of a seed folder, in file order. */
async function markdownIn(folder: string) {
  const files = (await readdir(join(seed, folder))).filter((file) => file.endsWith(".md")).sort()
  return Promise.all(files.map((file) => markdown(join(seed, folder, file))))
}

/** The record being built's uploads, removed again if it isn't created. */
let uploads: string[] = []
let fakeAssets = 0

type Image = { image?: string; url?: string; alt?: string }

/**
 * Uploads an image a seed file names, with its alt text: a file (its path
 * relative to the seed folder it's in), or a URL, downloaded first.
 */
async function upload(folder: string, { image, url, alt = "" }: Image) {
  if (dryRun) return `asset_dry_run_${++fakeAssets}`
  let blob: Blob
  let filename: string
  if (url) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Could not download ${url}: ${response.status}`)
    blob = await response.blob()
    filename = `${basename(new URL(url).pathname) || "image"}.${blob.type.split("/")[1] ?? "jpg"}`
  } else if (image) {
    const path = join(seed, folder, image)
    blob = await openAsBlob(path)
    filename = basename(path)
  } else {
    throw new Error(`An image in seed/${folder} has neither "image" nor "url".`)
  }
  const asset = await nohead!.assets.upload(blob, { filename, alt })
  uploads.push(asset.id)
  return asset.id
}

// ---- Checking records against the schema (always; the dry run stops there) --

type Field = {
  type: string
  required?: boolean
  multiple?: boolean
  format?: string
  max_length?: number
  min?: number
  max?: number
  options?: string[]
}
const schema = parse(await readFile(join(root, "nohead.schema.yaml"), "utf8")) as {
  collections: Record<string, { fields: Record<string, Field> }>
}
const problems: string[] = []

function check(collection: string, slug: string, data: Record<string, unknown>) {
  const fields = schema.collections[collection]?.fields
  if (!fields) throw new Error(`nohead.schema.yaml has no ${collection} collection.`)
  const at = `${collection}/${slug}`
  for (const key of Object.keys(data)) {
    if (!(key in fields)) problems.push(`${at}: "${key}" isn't a field of ${collection}`)
  }
  for (const [key, field] of Object.entries(fields)) {
    const value = data[key]
    const empty =
      value === undefined || value === null || value === "" || (Array.isArray(value) && !value.length)
    if (empty) {
      if (field.required) problems.push(`${at}: "${key}" is required`)
      continue
    }
    if (field.multiple !== Array.isArray(value) && field.multiple) {
      problems.push(`${at}: "${key}" takes a list`)
      continue
    }
    for (const one of field.multiple ? (value as unknown[]) : [value]) {
      const bad = (why: string) => problems.push(`${at}: "${key}" ${why} (${JSON.stringify(one)})`)
      switch (field.type) {
        case "text":
        case "long_text":
          if (typeof one !== "string") bad("isn't text")
          else {
            if (field.max_length && one.length > field.max_length) bad(`is longer than ${field.max_length}`)
            if (field.format === "slug" && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(one)) bad("isn't a slug")
            if (field.format === "url" && !/^https?:\/\/\S+$/.test(one)) bad("isn't a URL")
          }
          break
        case "rich_text":
          if (typeof one !== "string") bad("isn't text")
          break
        case "date":
          if (!/^\d{4}-\d{2}-\d{2}$/.test(String(one))) bad("isn't a date (YYYY-MM-DD)")
          break
        case "integer":
          if (!Number.isInteger(one)) bad("isn't a whole number")
          else if (
            (field.min !== undefined && (one as number) < field.min) ||
            (field.max !== undefined && (one as number) > field.max)
          )
            bad("is out of range")
          break
        case "boolean":
          if (typeof one !== "boolean") bad("isn't true or false")
          break
        case "enum":
          if (!field.options?.includes(one as string)) bad(`isn't one of ${field.options?.join(", ")}`)
          break
        case "asset":
        case "relation":
          if (typeof one !== "string") bad("isn't an ID")
          break
      }
    }
  }
}

/** A record's data without its empty values, so optional fields are left unset. */
const compact = (data: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(data).filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && !v.length))
  )

/**
 * Creates each record the collection doesn't have yet (by slug), published.
 * Returns every slug's record ID, new and old.
 */
async function sync<T>(
  collection: string,
  items: T[],
  slugOf: (item: T) => string,
  dataOf: (item: T, index: number) => Promise<Record<string, unknown>>
) {
  const ids = new Map<string, string>()
  const seen = new Set<string>()
  for (const item of items) {
    const slug = slugOf(item)
    if (seen.has(slug)) problems.push(`${collection}/${slug}: the slug is used twice in seed/`)
    seen.add(slug)
  }
  if (!dryRun) {
    for await (const record of nohead!.records.list(collection)) {
      ids.set(String(record.data.slug), record.id)
    }
  }
  let created = 0
  for (const [index, item] of items.entries()) {
    const slug = slugOf(item)
    if (ids.has(slug)) continue
    uploads = []
    let record
    try {
      const data = compact(await dataOf(item, index))
      const before = problems.length
      check(collection, slug, data)
      if (dryRun) {
        ids.set(slug, `${collection}_dry_run_${slug}`)
        created++
        continue
      }
      if (problems.length > before) throw new Error(problems.slice(before).join("\n"))
      record = await nohead!.records.create(collection, { data, publish: true })
    } catch (error) {
      // Don't leave its images behind; the next run uploads them again.
      await Promise.all(uploads.map((id) => nohead!.assets.delete(id).catch(() => {})))
      throw error
    }
    ids.set(slug, record.id)
    created++
    console.log(`  + ${collection}/${slug}`)
  }
  console.log(
    dryRun
      ? `${collection}: ${created} built`
      : `${collection}: ${created} created, ${items.length - created} already there`
  )
  return ids
}

/** The record ID of the entry a seed file names by slug. */
function idOf(ids: Map<string, string>, slug: string, what: string) {
  const id = ids.get(slug)
  if (!id) throw new Error(`${what} "${slug}" isn't in seed/.`)
  return id
}

// ---- Users -------------------------------------------------------------------

interface User {
  slug: string
  name: string
  role: string
  studio: string
  bio: string
  portrait: Image
  website?: string
}

const users = await sync(
  "users",
  parse(await readFile(join(seed, "users.yaml"), "utf8")) as User[],
  (user) => user.slug,
  async (user, i) => ({
    name: user.name,
    slug: user.slug,
    role: user.role,
    studio: user.studio,
    bio: user.bio,
    // Decorative: the name is always beside it.
    portrait: await upload(".", user.portrait),
    website: user.website,
    order: i + 1,
  })
)

// ---- Posts, of every kind ----------------------------------------------------

type Kind = "journal" | "project" | "career" | "page"
type Entry = { kind: Kind; folder: string; data: Record<string, any>; body: string }

const entries: Entry[] = []
for (const [folder, kind] of [
  ["posts", "journal"],
  ["projects", "project"],
  ["career", "career"],
  ["pages", "page"],
] as const) {
  for (const { data, body } of await markdownIn(folder)) entries.push({ kind, folder, data, body })
}

const authorsOf = ({ data }: Entry) =>
  ((data.authors as string[] | undefined) ?? ["mohamed"]).map((slug) =>
    idOf(users, slug, `Post ${data.slug}'s author`)
  )

await sync(
  "posts",
  entries,
  ({ data }) => data.slug,
  async (entry) => {
    const { kind, folder, data, body } = entry
    // Every post.
    const common = {
      title: data.title,
      slug: data.slug,
      kind,
      // A page has no date of its own: it was last revised when it was seeded.
      date: data.date ?? new Date().toISOString().slice(0, 10),
      authors: authorsOf(entry),
      // A page's `description` and `photo` are a post's `summary` and `cover`.
      summary: data.summary ?? data.description,
      body,
      cover: (data.cover ?? data.photo) && (await upload(folder, data.cover ?? data.photo)),
      tags: data.tags,
      featured: data.featured,
      hidden: data.hidden,
      order: data.order,
      subtitle: data.subtitle,
      link: data.link,
      link_label: data.link_label,
    }
    if (kind === "journal") {
      return {
        ...common,
        category: data.category,
      }
    }
    if (kind === "project") {
      const gallery: string[] = []
      for (const item of (data.gallery ?? []) as Image[]) gallery.push(await upload(folder, item))
      return {
        ...common,
        client: data.client,
        year: data.year,
        location: data.location,
        services: data.services,
        gallery,
        testimonial_quote: data.testimonial_quote,
        testimonial_name: data.testimonial_name,
        testimonial_role: data.testimonial_role,
      }
    }
    if (kind === "career") {
      return {
        ...common,
        client: data.client,
        location: data.location,
        services: data.services,
        role: data.role,
        end_date: data.end_date,
      }
    }
    return common
  }
)

if (problems.length) {
  console.error(
    `\n${problems.length} problem(s) with seed/ against nohead.schema.yaml:\n  ${problems.join("\n  ")}`
  )
  process.exit(1)
}
if (dryRun) console.log("\nDry run: every record matches nohead.schema.yaml. Nothing was sent to Nohead.")
