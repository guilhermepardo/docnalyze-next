/** The page that shows a file. It takes the name from here: the API cannot look a file up by its ID. */
export function viewFileHref(id: string, name: string): string {
    return `/documents/${id}/view?name=${encodeURIComponent(name)}`
}
