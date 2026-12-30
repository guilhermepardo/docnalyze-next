import ChatViewSwitch from './chat-view-switch'

export default function ChatPageHeader({ title, conversationId }: { title: string, conversationId: string | null }) {
    return (
        <div className="mb-4 flex items-center justify-between gap-4">
            <h1 title={title} className="truncate text-xl text-heading">{title}</h1>
            <ChatViewSwitch current="page" conversationId={conversationId} />
        </div>
    )
}
