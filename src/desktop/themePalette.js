// The qBittorrent tray icon uses #356EBF and #72B4F5 for its gradient and #DAEFFF for its outline.
export const palettes = {
  light: {
    accent: '#356EBF',
    accentHover: '#2E62AD',
    accentActive: '#24518F',
    onAccent: '#FFFFFF',
    surfaceWorkspace: '#F3F8FE',
    surfaceSidebar: '#ECF5FF',
    surfacePanel: '#FFFFFF',
    surfaceMuted: '#EDF4FC',
    line: '#D2E2F4',
    controlBorder: '#7995B5',
    panelShadow: '#0D1B2D24',
    ink: '#182E49',
    muted: '#4B6380',
    tableHeaderBg: '#DAEFFF',
    tableHeaderHoverBg: '#D0E6FB',
    selectedBg: '#D6E9FF',
    selectedInk: '#182E49',
    success: '#216C4D',
    warning: '#94530F',
    error: '#BA3545',
    statusIdleBg: '#EAF2FC',
    statusSeedingBg: '#E5F4EC',
    statusDownloadingBg: '#ECF5FF',
    statusCheckingBg: '#FFF1D5',
    statusErrorBg: '#FCEAEF',
    pieceMissing: '#D2E2F4',
    piecePartial: '#72B4F5',
  },
  dark: {
    accent: '#72B4F5',
    accentHover: '#90C8FB',
    accentActive: '#5C9EE3',
    onAccent: '#0D1B2D',
    surfaceWorkspace: '#0D1B2D',
    surfaceSidebar: '#122136',
    surfacePanel: '#142841',
    surfaceMuted: '#1B304B',
    line: '#2D4664',
    controlBorder: '#6284A8',
    panelShadow: '#050E1A7A',
    ink: '#E5F2FF',
    muted: '#A9BED6',
    tableHeaderBg: '#1C334F',
    tableHeaderHoverBg: '#24415F',
    selectedBg: '#25466A',
    selectedInk: '#C8E8FF',
    success: '#82D5AB',
    warning: '#F2BD74',
    error: '#FF9EA9',
    statusIdleBg: '#1C334F',
    statusSeedingBg: '#1D3B39',
    statusDownloadingBg: '#214466',
    statusCheckingBg: '#45341F',
    statusErrorBg: '#462835',
    pieceMissing: '#2D4664',
    piecePartial: '#3D70A8',
  },
}

export const paletteStyles = Object.entries(palettes).map(([mode, colors]) => {
  const selector = mode === 'light' ? ':root[data-theme]' : ':root[data-theme="dark"]'
  const variables = Object.entries(colors).map(([name, value]) => {
    const property = name.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
    return `--${property}: ${value};`
  }).join('\n')
  return `${selector} {\n${variables}\n}`
}).join('\n')
