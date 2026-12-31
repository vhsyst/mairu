import { session } from 'electron'

/** O app não usa câmera, microfone, notificações nem outro recurso que peça permissão: tudo é negado. */
export function denyPermissions(): void {
  // Sem isto, o Electron aceita todos os pedidos.
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false))
  session.defaultSession.setPermissionCheckHandler(() => false)
}
