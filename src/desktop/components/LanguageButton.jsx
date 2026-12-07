import { TranslationOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import Tooltip from 'antd/es/tooltip'
import { useTranslation } from 'react-i18next'
import { languageOptions } from '../../common/i18n/i18n.js'

export default function LanguageButton() {
  const { t, i18n } = useTranslation()
  const target = languageOptions.find(({ value }) => value !== i18n.resolvedLanguage)
  const label = t('interface.switchToOtherLanguage')
  return <Tooltip title={<span lang={target.value}>{label}</span>}>
    <Button className="language-button" type="text" icon={<TranslationOutlined aria-hidden="true" />}
      lang={target.value} aria-label={label} onClick={() => void i18n.changeLanguage(target.value)}>
      <span className="language-text">{target.shortLabel}</span>
    </Button>
  </Tooltip>
}
