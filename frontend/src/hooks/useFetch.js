import { useCallback, useEffect, useRef, useState } from 'react'
import { getErrorMessage } from '../services/api'

/**
 * Runs an async loader when its dependencies change and tracks loading/error state.
 * Responses from stale requests are ignored.
 */
export function useFetch(loader, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const requestId = useRef(0)

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(loader, deps)

  const run = useCallback(async () => {
    const id = ++requestId.current
    setLoading(true)
    setError(null)
    try {
      const result = await load()
      if (id === requestId.current) setData(result)
    } catch (err) {
      if (id === requestId.current) setError(getErrorMessage(err))
    } finally {
      if (id === requestId.current) setLoading(false)
    }
  }, [load])

  useEffect(() => {
    run()
  }, [run])

  return { data, setData, loading, error, reload: run }
}
