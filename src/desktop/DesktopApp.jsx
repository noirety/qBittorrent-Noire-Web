import AntApp from 'antd/es/app'
import Workbench from './transfers/Workbench/Workbench.jsx'
import './components/forms.css'

export default function DesktopApp(props) {
  return <AntApp><Workbench {...props} /></AntApp>
}
