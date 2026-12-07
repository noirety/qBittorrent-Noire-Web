import {createContext, useCallback, useContext, useLayoutEffect, useRef, useState} from 'react'

const historyKey = 'qbt-noire.mobile.screens'
const Navigation = createContext(null)
const legacySettingsPages = new Map([
    ['行为', 'behavior'], ['下载', 'downloads'], ['连接', 'connection'], ['速度', 'speed'],
    ['BitTorrent', 'bittorrent'], ['Web UI', 'webUi'], ['高级', 'advanced'],
])

function readScreens(state) {
    const screens = state?.[historyKey]
    if (!Array.isArray(screens)) return []
    return screens.map((screen) => {
        if (screen.name === 'settingsPage' && legacySettingsPages.has(screen.value)) {
            return {...screen, value: legacySettingsPages.get(screen.value)}
        }
        if (screen.name === 'operation' && screen.value?.key === '设置分类') {
            return {...screen, value: {...screen.value, key: 'setCategory'}}
        }
        return screen
    })
}

export function MobileNavigation({children, busy}) {
    const [screens, setScreens] = useState(() => readScreens(history.state))
    const current = useRef(screens)
    const busyRef = useRef(busy)
    const pendingBack = useRef(null)

    useLayoutEffect(() => {
        busyRef.current = busy
    }, [busy])

    useLayoutEffect(() => {
        function handlePop(event) {
            const next = readScreens(event.state)
            const pending = pendingBack.current
            pendingBack.current = null

            // Keep the current screen while a write is in progress.
            if (!pending && busyRef.current && next.length < current.current.length) {
                history.go(current.current.length - next.length)
                return
            }
            current.current = next
            setScreens(next)
            if (!next.length) pending?.afterHome?.()
        }

        window.addEventListener('popstate', handlePop)
        return () => window.removeEventListener('popstate', handlePop)
    }, [])

    const open = useCallback((name, value, replace = false) => {
        if (pendingBack.current) return
        const id = Date.now().toString(36) + Math.random().toString(36).slice(2)
        const previous = current.current
        const next = [...(replace ? previous.slice(0, -1) : previous), {name, value, id}]
        const state = {...history.state, [historyKey]: next}
        if (replace && previous.length) history.replaceState(state, '')
        else history.pushState(state, '')
        current.current = next
        setScreens(next)
    }, [])

    const close = useCallback((id) => {
        if (!id || current.current.at(-1)?.id !== id || pendingBack.current) return
        pendingBack.current = {}
        history.back()
    }, [])

    const goHome = useCallback((afterHome) => {
        if (pendingBack.current) return
        const depth = current.current.length
        if (!depth) {
            afterHome()
            return
        }
        pendingBack.current = {afterHome}
        history.go(-depth)
    }, [])

    return <Navigation.Provider value={{screens, open, close, goHome}}>{children}</Navigation.Provider>
}

export function useMobileScreen(name) {
    const {screens, open, close, goHome} = useContext(Navigation)
    const screen = [...screens].reverse().find((screen) => screen.name === name)
    const show = useCallback((value, replace) => open(name, value, replace), [name, open])
    const back = useCallback(() => close(screen?.id), [close, screen?.id])
    return [screen?.value, show, back, goHome]
}
