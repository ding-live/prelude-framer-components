import * as React from "react"

type StoreSetter<State extends Record<string, unknown>> = (
    update: Partial<State> | ((state: State) => Partial<State>)
) => void

export function createStore<State extends Record<string, unknown>>(initialStore: State) {
    let store = { ...initialStore }
    const listeners = new Set<React.Dispatch<React.SetStateAction<State>>>()

    const setStore: StoreSetter<State> = (update) => {
        const patch = typeof update === "function" ? update(store) : update

        store = {
            ...store,
            ...patch,
        }

        listeners.forEach((listener) => listener(store))
    }

    return function useStore(): [State, StoreSetter<State>] {
        const [state, setState] = React.useState(store)

        React.useEffect(() => {
            listeners.add(setState)

            return () => {
                listeners.delete(setState)
            }
        }, [])

        return [state, setStore]
    }
}
