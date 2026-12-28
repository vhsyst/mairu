import type { MairuApi } from '../shared/ipc'

declare global {
  interface Window {
    mairu: MairuApi
  }
}
