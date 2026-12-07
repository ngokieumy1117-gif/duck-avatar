import { expect, test } from 'claude-code/testing'

test('the module loads and sets its theme at session.start', async ($, on) => {
  let themeSet = false
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('theme.set', () => {
    themeSet = true

    return { value: { isDrawn: true, requestId: 'r' } }
  })
  on('session.surface', () => ({ value: 'desktop' }))
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('fs.write', () => ({ value: undefined }))
  on('session.start', (_, e) => ({ cwd: e.cwd }))

  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  expect(themeSet).toBe(true)
})
