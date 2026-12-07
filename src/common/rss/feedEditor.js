import { MessageError } from '../i18n/MessageError.js'
import { post } from '../api/client.js'
import { safeExternal } from '../browser/files.js'
import { addFeed } from './feeds.js'

export const feedEditorTitles = {
  feed: 'rss.addFeed', folder: 'rss.addFeedGroup', move: 'rss.moveOrRename', url: 'rss.changeFeedUrl', remove: 'rss.deleteFeedItem',
}

export async function submitFeedEdit(kind, { item, value, path, folders, onChanged }) {
  const input = value.trim()
  const group = path.trim()
  if ((kind === 'feed' || kind === 'url') && !safeExternal(input)) {
    throw new MessageError('errors.invalidFeedUrl')
  }
  if (kind === 'feed') {
    await addFeed(input, group, folders, onChanged)
  } else {
    const requests = {
      folder: ['addFolder', { path: group }],
      move: ['moveItem', { itemPath: item?.path, destPath: input }],
      url: ['setFeedURL', { path: item?.path, url: input }],
      remove: ['removeItem', { path: item?.path }],
    }
    const [method, data] = requests[kind]
    await post('rss/' + method, data)
  }
  return kind === 'move' ? input : kind === 'remove' ? '' : undefined
}
