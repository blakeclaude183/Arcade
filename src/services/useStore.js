import { useSyncExternalStore, useCallback, useRef } from 'react'
import { subscribe } from './storage.js'

// Re-renders when local storage data changes. selector must return JSON-able data.
export function useStore(selector) {
  const cache = useRef({ json: null, value: null })
  const get = useCallback(() => {
    const v = selector(); const j = JSON.stringify(v)
    if (j !== cache.current.json) cache.current = { json: j, value: v }
    return cache.current.value
  }, [selector])
  return useSyncExternalStore(subscribe, get, get)
}
