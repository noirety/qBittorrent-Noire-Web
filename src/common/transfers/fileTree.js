export function fileTree(files) {
  const root = new Map()
  for (const file of files) {
    const parts = file.name.split('/')
    let children = root
    let path = ''
    for (const [index, name] of parts.entries()) {
      path = path ? path + '/' + name : name
      if (index === parts.length - 1) {
        children.set(name, { name, path, file })
        continue
      }
      if (!children.has(name)) children.set(name, { name, path, children: new Map() })
      children = children.get(name).children
    }
  }
  return root
}

export function visibleFiles(tree, collapsed, depth = 0) {
  const items = []
  for (const node of tree.values()) {
    const { children, ...file } = node
    items.push({ ...file, folder: Boolean(children), depth })
    if (children && !collapsed.has(node.path)) items.push(...visibleFiles(children, collapsed, depth + 1))
  }
  return items
}
