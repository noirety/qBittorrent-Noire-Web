const narrowViewport = '(max-width: 699px)'

export function mobileDevice({ userAgent = '', userAgentData, maxTouchPoints = 0 }, narrow) {
  return userAgentData?.mobile === true || /Android|iPhone|iPad|iPod|Mobile/i.test(userAgent)
    || (/Macintosh/i.test(userAgent) && maxTouchPoints > 1) || narrow
}

export function watchInterface() {
  const viewport = window.matchMedia(narrowViewport)
  const detect = () => mobileDevice(navigator, viewport.matches)
  const initialMobile = detect()
  let reloadTimer
  viewport.addEventListener('change', () => {
    clearTimeout(reloadTimer)
    if (detect() !== initialMobile) reloadTimer = setTimeout(() => {
      if (detect() !== initialMobile) window.location.reload()
    }, 200)
  })
  return initialMobile
}
