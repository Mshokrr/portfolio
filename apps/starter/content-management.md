Each post's place on the site is decided by **`kind`** (which section it belongs to) and three flags (**`featured`**, **`hidden`**, **`order`**). `date` decides the order where `order` doesn't apply.

**What each one does**

- **`kind`** (required: `journal`, `project`, `career` or `page`): which section a post belongs to and the address of its own page.
  - `journal` → `/posts/<slug>`
  - `project` → `/work/<slug>`
  - `career` → `/experience/<slug>`
  - `page` → `/<slug>`
- **`hidden`**: leaves the post out of every list, feed and search. Its own page still works for anyone with the link, and asks search engines not to index it.
- **`featured`**: puts the post in the homepage's Featured strip. Only journal posts and projects can be featured.
- **`order`**: a hand-set position, from 1. Posts with an `order` come first. Posts without one follow, sorted by `date` where that list sorts by date.
- **`date`**: newest first, everywhere `order` isn't used.
- **`category`** (journal only): groups posts on `/categories/<name>` and shows as the label on journal cards.
- **`authors`**: lists the post on each author's page (`/team/<slug>`).

**Where each place gets its posts**

| Place | Which posts | Order |
|---|---|---|
| **Homepage: Featured** | `featured`, kind journal or project, not hidden. Up to 4 | `order`, then newest |
| **Homepage: Experience** | kind career, not hidden | newest `date` first |
| **Homepage: Selected work** *(currently hidden)* | kind project, not hidden. First 2 | `order` |
| **Homepage: From the journal** | kind journal, not hidden, not already in Featured. Up to 4 | newest first |
| **/journal** | kind journal, not hidden | newest first |
| **/categories/…** | kind journal, not hidden, that `category` | newest first |
| **/experience** and "More experience" | kind career, not hidden | newest `date` first |
| **/work** *(link disabled)* and "More work" | kind project, not hidden | `order` |
| **Author pages** | kind journal, not hidden, written by that user | newest first |
| **RSS feed** | kind journal, not hidden | newest first |
| **Search** | kind journal, not hidden | by relevance |
| **Standalone pages** (About, Colophon) | kind page, found by slug. The header and footer link to `about` and `colophon` | none |

A few practical consequences:

- **Publish status comes first.** Only published posts reach the site at all. Drafts are invisible whatever their flags say.
- **`featured` adds, it doesn't move.** A featured journal post still appears in `/journal`, the RSS feed and its category. On the homepage it just shows in Featured instead of "From the journal".
- **`order` only matters in some lists.** It's used for Featured, projects and the Team page. For career steps, `date` is what sorts them, and `end_date` only sets the "2019 – 2022" label.
- **Only `kind` decides where a post can live.** For example, a featured career step won't show in Featured, because that strip only takes journal posts and projects.