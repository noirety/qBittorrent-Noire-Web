import { useId, useState } from 'react'
import { Toast } from 'antd-mobile'
import { useTranslation } from 'react-i18next'
import { parseDownloadLocations } from '../../../common/workspace/useDownloadLocations.js'
import { MobileForm, MobileInput, MobileSubmitButton } from '../../components/Fields.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import styles from '../settings.module.css'

export default function Presets({ close }) {
  const { t } = useTranslation()
  const { locations: { downloadLocations, saveDownloadLocations } } = useMobileWorkspace()
  const [text, setText] = useState(() => downloadLocations.join('\n'))
  const form = useId()
  return <MobilePage className={styles.settingsPage} title={t('settings.downloadLocationPresets')} close={close}
    footer={<MobileSubmitButton form={form}>{t('common.save')}</MobileSubmitButton>}>
    <MobileForm id={form} submit={() => {
      saveDownloadLocations(parseDownloadLocations(text))
      Toast.show(t('settings.settingsSaved'))
      close()
    }}>
      <MobileInput label={t('settings.downloadLocations')} hint={t('settings.downloadLocationsHint')}
        multiline rows={5} value={text} onChange={setText} />
    </MobileForm>
  </MobilePage>
}
