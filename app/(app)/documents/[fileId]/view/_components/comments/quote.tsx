/** What a comment is about: the marked text, or the text box's content. */
export default function Quote({ text }: { text: string }) {
    return (
        <span className="line-clamp-3 min-w-0 flex-1 border-l-3 border-primary pl-2 text-left text-sm wrap-anywhere">
            {text.trim() || 'No text'}
        </span>
    )
}
