import { createApp } from 'vue'

import '@fontsource/barlow-condensed/latin-700.css'
import '@fontsource/barlow-condensed/latin-800.css'
import '@fontsource/barlow-condensed/latin-900.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import App from './Root.vue'
import offline from './offline.json'
import './ui.css'
import './hud.css'
import './responsive.css'
import './geo/survey.css'
import './campaign.css'
import './season.css'
import './coach/access.css'

createApp(App).mount('#app')
if (
  import.meta.env.PROD &&
  !window.__LOCAL_FILES__ &&
  location.protocol !== 'file:' &&
  'serviceWorker' in navigator
) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(offline.script).catch(() => {
      /* private browsing */
    })
  })
}
