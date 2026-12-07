import { MessageError } from '../i18n/MessageError.js'
import { post, read } from '../api/client.js'
import { splitTags } from '../transfers/transferList.js'

const defaults = { enabled: true, mustContain: '', mustNotContain: '', useRegex: false, episodeFilter: '',
  smartFilter: false, ignoreDays: 0, affectedFeeds: [] }
const torrentDefaults = { stopped: null, category: '', tags: [], save_path: '', content_layout: null }

export const readRules = (signal) => read('rss/rules', undefined, signal)
export const readRuleMatches = (ruleName, signal) => read('rss/matchingArticles', { ruleName }, signal)
export const deleteRule = (ruleName) => post('rss/removeRule', { ruleName })
export const ruleConditions = (rule) => ({ ...defaults, ...rule })
export const ruleTorrentOptions = (rule) => ({ ...torrentDefaults, ...rule?.torrentParams })

export async function saveRule({ name, selected, allRules, draft, torrent, onRefresh }) {
  const ruleName = name.trim()
  if (!ruleName) throw new MessageError('errors.missingRuleName')
  if (Object.hasOwn(allRules, ruleName) && ruleName !== selected) throw new MessageError('errors.duplicateRuleName')
  const { addPaused, assignedCategory, savePath, ...conditions } = draft
  const torrentParams = {
    ...torrent,
    ...(torrent.save_path ? { use_auto_tmm: false } : {}),
    tags: typeof torrent.tags === 'string' ? splitTags(torrent.tags) : torrent.tags,
  }
  const ruleDef = JSON.stringify({ ...conditions, torrentParams, ignoreDays: Number(draft.ignoreDays) })
  await post('rss/setRule', { ruleName: selected || ruleName, ruleDef })
  if (selected && selected !== ruleName) {
    try {
      await post('rss/renameRule', { ruleName: selected, newRuleName: ruleName })
    } finally {
      onRefresh()
    }
  }
  return ruleName
}
