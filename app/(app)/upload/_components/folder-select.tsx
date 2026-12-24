import type { FolderOption } from '@/lib/folders'

type FolderSelectProps = {
    label: string
    /** The first option: upload into the parent folder itself. */
    hereLabel: string
    folders: FolderOption[]
    /** The chosen folder's path; empty for the parent folder itself. */
    value: string
    disabled: boolean
    onChange: (folder: FolderOption | undefined) => void
}

export default function FolderSelect({ label, hereLabel, folders, value, disabled, onChange }: FolderSelectProps) {
    return (
        <label className="flex w-full max-w-80 flex-col gap-[0.4rem] text-sm font-semibold text-heading">
            {label}
            <select
                value={value}
                disabled={disabled}
                onChange={(e) => onChange(folders.find((folder) => folder.path === e.target.value))}
                className="h-11 w-full rounded-md border border-field-border bg-field px-3 text-base font-normal text-foreground outline-none transition-[border-color,box-shadow] duration-150 hover:not-disabled:not-focus:border-field-border-hover focus-visible:border-accent focus-visible:ring-3 focus-visible:ring-accent-ring disabled:cursor-not-allowed disabled:bg-field-disabled disabled:opacity-70"
            >
                <option value="">{hereLabel}</option>
                {folders.map((folder) => <option key={folder.path} value={folder.path}>{folder.name}</option>)}
            </select>
        </label>
    )
}
