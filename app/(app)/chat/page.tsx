import ChatPageHeader from './_components/chat-page-header'
import NewChat from './_components/new-chat'

export default function Chat() {
    return (
        <>
            <ChatPageHeader title="DocnAI" conversationId={null} />
            <NewChat />
        </>
    )
}
