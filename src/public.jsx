import './common/i18n/i18n.js'
import { createRoot } from 'react-dom/client'
import Login from './desktop/login/Login.jsx'
import ThemeProvider from './desktop/ThemeProvider.jsx'
import { readPreference } from './common/workspace/preferences.js'
import './desktop/theme.css'

const mode = readPreference('theme', 'light')

createRoot(document.getElementById('root')).render(<ThemeProvider mode={mode}><Login /></ThemeProvider>)
