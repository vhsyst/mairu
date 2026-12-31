import { expect, test } from '@playwright/test'
import { launchApp } from './launch-app.ts'

test('denies every permission the page asks for', async ({}, testInfo) => {
  const { app, close } = await launchApp(testInfo.project.name === 'packaged')
  try {
    const window = await app.firstWindow()
    await expect(window.getByRole('heading', { name: 'Vamos começar?' })).toBeVisible()

    expect(await window.evaluate<string>('Notification.requestPermission()')).toBe('denied')
    for (const name of ['microphone', 'camera', 'geolocation', 'notifications', 'clipboard-read']) {
      const state = await window.evaluate<string>(
        `navigator.permissions.query({ name: '${name}' }).then((status) => status.state)`,
      )
      expect(state, name).toBe('denied')
    }
    const microphone = await window.evaluate<string>(
      `navigator.mediaDevices.getUserMedia({ audio: true }).then(() => 'allowed', (error) => error.name)`,
    )
    expect(microphone).toBe('NotAllowedError')
  } finally {
    await close()
  }
})
