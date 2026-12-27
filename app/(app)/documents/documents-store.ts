import { useSyncExternalStore } from 'react'
import type { Result } from '@/lib/action-result'
import { loadTree } from './actions'
import { type FolderRow, ROOT_ID, type Tree } from './rows'

type State = {
    /** Closed folders stay in it, to show at once when opened again. Empty until the root folder is loaded. */
    tree: Tree
    openIds: ReadonlySet<string>
    /** Uploads already processed when the tree was last loaded: from then on, only the tree says where they are. */
    settledUploadIds: ReadonlySet<string>
    error: string
}

export const UNREACHABLE = { ok: false, message: 'The server could not be reached.' } as const

/**
 * The folders loaded so far and which are open. Kept outside React so that what runs after a request
 * sees the current state, not the one from when it was sent.
 */
export class DocumentsStore {
    private state: State
    private listeners = new Set<() => void>()

    constructor(initial: Result<Tree>) {
        this.state = {
            tree: initial.ok ? initial.data : {},
            openIds: new Set(),
            settledUploadIds: new Set(),
            error: initial.ok ? '' : describeLoadError(initial.message),
        }
    }

    subscribe = (listener: () => void) => {
        this.listeners.add(listener)
        return () => void this.listeners.delete(listener)
    }

    getState = () => this.state

    setError = (error: string) => this.set({ error })

    /** Loads the folder every time it opens, showing what was last known of it meanwhile. */
    open = async (folder: FolderRow) => {
        this.setOpen(folder.id, true)
        this.setError('')

        const result = await loadTree({ id: folder.id, path: folder.path }, [...this.state.openIds]).catch(() => UNREACHABLE)
        if (result.ok) {
            this.set({ tree: { ...this.state.tree, ...result.data } })
        } else {
            this.setOpen(folder.id, false)
            this.setError(`Could not open "${folder.name}": ${result.message}`)
        }
    }

    close = (folder: FolderRow) => this.setOpen(folder.id, false)

    /** Loads the root folder and every open one again, after opening `alsoOpen`. */
    reload = async (processedUploadIds: string[], alsoOpen?: FolderRow | null) => {
        if (alsoOpen) this.setOpen(alsoOpen.id, true)

        const result = await loadTree(null, [...this.state.openIds]).catch(() => UNREACHABLE)
        if (result.ok) {
            this.set({
                tree: { ...this.state.tree, ...result.data },
                settledUploadIds: new Set(processedUploadIds),
            })
        } else {
            this.setError(describeLoadError(result.message))
        }
    }

    private setOpen(id: string, open: boolean) {
        const openIds = new Set(this.state.openIds)
        if (open) openIds.add(id)
        else openIds.delete(id)
        this.set({ openIds })
    }

    private set(changes: Partial<State>) {
        this.state = { ...this.state, ...changes }
        this.listeners.forEach((listener) => listener())
    }
}

export function useDocuments(store: DocumentsStore) {
    return useSyncExternalStore(store.subscribe, store.getState, store.getState)
}

export function isLoaded({ tree }: Pick<State, 'tree'>): boolean {
    return ROOT_ID in tree
}

function describeLoadError(message: string): string {
    return `Could not load your documents: ${message}`
}
