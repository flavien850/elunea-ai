import { BaseApp } from '@zeppos/zml/base-app'

App(
  BaseApp({
    globalData: {},
    onCreate() {
      console.log('[Elunea Vocal] démarrage')
    },
    onDestroy() {
      console.log('[Elunea Vocal] arrêt')
    }
  })
)
