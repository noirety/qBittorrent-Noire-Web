import ConfigProvider from 'antd/es/config-provider'
import theme from 'antd/es/theme'
import enUS from 'antd/locale/en_US'
import zhCN from 'antd/locale/zh_CN'
import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { palettes, paletteStyles } from './themePalette.js'

const typography = {
  fontFamily: 'Inter, "Segoe UI", "Microsoft YaHei UI", sans-serif',
  fontSize: 14,
  borderRadius: 8,
  controlHeight: 34,
}

const components = {
  Layout: { headerPadding: '0', headerHeight: 'auto' },
  Table: { cellPaddingBlockSM: 7, cellPaddingInlineSM: 9, headerSplitColor: 'transparent' },
  Tabs: { horizontalMargin: '0', horizontalItemGutter: 24 },
  Form: { itemMarginBottom: 14, verticalLabelPadding: '0 0 5px' },
}

function createTheme(colors, algorithm) {
  const brandColors = {
    colorPrimary: colors.accent,
    colorInfo: colors.accent,
    colorSuccess: colors.success,
    colorWarning: colors.warning,
    colorError: colors.error,
  }
  return {
    // Ant Design adjusts seed colors in dark mode. Keep the chosen base colors after deriving the rest.
    algorithm: (seed) => ({ ...algorithm(seed), ...brandColors }),
    token: {
      ...typography,
      ...brandColors,
      colorPrimaryHover: colors.accentHover,
      colorPrimaryActive: colors.accentActive,
      colorPrimaryBorder: colors.accent,
      colorPrimaryBg: colors.surfaceSidebar,
      colorPrimaryBgHover: colors.selectedBg,
      colorLink: colors.accent,
      colorLinkHover: colors.accentHover,
      colorLinkActive: colors.accentActive,
      colorInfoBg: colors.surfaceSidebar,
      colorSuccessBg: colors.statusSeedingBg,
      colorWarningBg: colors.statusCheckingBg,
      colorErrorBg: colors.statusErrorBg,
      colorTextBase: colors.ink,
      colorText: colors.ink,
      colorTextSecondary: colors.muted,
      colorTextTertiary: colors.muted,
      colorTextPlaceholder: colors.muted,
      colorBorder: colors.controlBorder,
      colorBorderSecondary: colors.line,
      colorBgBase: colors.surfacePanel,
      colorBgLayout: colors.surfaceWorkspace,
      colorBgContainer: colors.surfacePanel,
      colorBgElevated: colors.surfacePanel,
      colorFillTertiary: colors.surfaceMuted,
      controlItemBgHover: colors.surfaceMuted,
      controlItemBgActive: colors.selectedBg,
      controlItemBgActiveHover: colors.selectedBg,
    },
    components: {
      ...components,
      Button: { primaryColor: colors.onAccent, dangerColor: colors.onAccent },
      Checkbox: { colorWhite: colors.onAccent },
      Menu: { itemSelectedColor: colors.selectedInk },
      Select: { optionSelectedColor: colors.selectedInk },
      Table: {
        ...components.Table,
        headerBg: colors.tableHeaderBg,
        headerColor: colors.ink,
        headerSortActiveBg: colors.tableHeaderBg,
        headerSortHoverBg: colors.tableHeaderHoverBg,
        fixedHeaderSortActiveBg: colors.tableHeaderBg,
        rowHoverBg: colors.surfaceMuted,
        rowSelectedBg: colors.selectedBg,
        rowSelectedHoverBg: colors.selectedBg,
      },
    },
  }
}

const themes = {
  light: createTheme(palettes.light, theme.defaultAlgorithm),
  dark: createTheme(palettes.dark, theme.darkAlgorithm),
}

export default function ThemeProvider({ mode, children }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const scheme = mode === 'dark' ? 'dark' : 'light'
  useLayoutEffect(() => { document.documentElement.dataset.theme = scheme }, [scheme])
  return <>
    <style>{paletteStyles}</style>
    <ConfigProvider locale={language === 'en-US' ? enUS : zhCN} theme={themes[scheme]} button={{ autoInsertSpace: false }}
      wave={{ disabled: true }}>{children}</ConfigProvider>
  </>
}
