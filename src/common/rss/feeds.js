import { MessageError } from '../i18n/MessageError.js'
import { post, read } from '../api/client.js'

export const readFeeds = (signal) => read('rss/items', { withData: true }, signal)

export function flattenFeeds(items, parent = '', depth = 0) {
  const rows = []
  for (const [name, node] of Object.entries(items ?? {})) {
    if (!node || typeof node !== 'object') continue
    const path = parent ? parent + '\\' + name : name
    const folder = !Object.hasOwn(node, 'uid') && !Object.hasOwn(node, 'url')
    rows.push({ name, node, path, depth, folder })
    if (folder) rows.push(...flattenFeeds(node, path, depth + 1))
  }
  return rows
}

export async function addFeed(url, group, folders, onChanged) {
  const names = group ? group.split('\\') : []
  if (names.some((name) => !name.trim())) throw new MessageError('errors.emptyFeedGroupName')

  const existing = new Set(folders)
  let parent = ''
  let created = false
  try {
    for (const name of names) {
      parent = parent ? parent + '\\' + name : name
      if (existing.has(parent)) continue
      try {
        await post('rss/addFolder', { path: parent })
        created = true
      } catch (error) {
        if (error.status !== 409) throw error
        const items = flattenFeeds(await readFeeds())
        if (!items.some((item) => item.folder && item.path === parent)) throw error
      }
    }
    await post('rss/addFeed', { url, path: parent ? parent + '\\' + url : '' })
  } catch (error) {
    if (created) onChanged()
    throw error
  }
}

export function feedArticles(feeds, selected, isFolder, unreadOnly) {
  const articles = []
  for (const { path, node } of feeds) {
    if (selected && !(isFolder ? path.startsWith(selected + '\\') : path === selected)) continue
    for (const article of node.articles ?? []) {
      if (unreadOnly && article.isRead) continue
      const timestamp = typeof article.date === 'string' ? Date.parse(article.date) : NaN
      articles.push({ ...article, path, publishedAt: timestamp > 0 ? timestamp / 1000 : null })
    }
  }
  return articles.sort((left, right) => (right.publishedAt ?? 0) - (left.publishedAt ?? 0))
}
