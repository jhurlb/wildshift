export const uiState = {
  failureShown: false,
  showFPS: false,
  titleVisible: false,
  seen: new Set(),
  hover: '',
  down: '',
  uiScale: 1,
  insetX: 0,
  insetY: 0,
  measureInsets: true,
  rideCursor: 0,
  rideColumns: 2,
  mode: 'home',
  swipe: null
}
export function showFailure(text) {
  if (uiState.failureShown) return
  uiState.failureShown = true
  const msg = document.getElementById('msg')
  if (!msg) return
  msg.textContent = text + ' '
  const again = document.createElement('button')
  again.textContent = 'Reload'
  again.style.cssText = 'position:static;margin-top:16px;padding:10px 26px;background:white;color:#10212a;font:inherit'
  again.addEventListener('click', () => location.reload())
  msg.append(document.createElement('br'), again)
  Object.assign(msg.style, {
    display: 'block',
    zIndex: 9,
    padding: '22px',
    borderRadius: '18px',
    background: 'rgba(16,33,42,.92)'
  })
}
// Errors from extensions and other origins are ignored.
const ownScript = file => {
  try {
    return new URL(file).origin === location.origin
  } catch {
    return false
  }
}
addEventListener('error', e => {
  if (!e.filename || !ownScript(e.filename)) return
  console.error(e.error || e.message)
  showFailure('Wildshift hit a problem and stopped.')
})
