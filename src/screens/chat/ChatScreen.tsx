import { EmptyState } from '../../components/EmptyState';
import { t } from '../../i18n/t';
import { useChat } from '../../chat/useChat';
import { CodeEntry } from './CodeEntry';
import { Conversation } from './Conversation';

// Fråga (BESLUT 2026-12-25): free-text questions answered from the catalogue, and the web when asked for.
// Without a configured service the screen explains calmly; without a code it asks for one first.
export function ChatScreen() {
  const chat = useChat();
  if (!chat.endpoint) {
    return (
      <div className="chat-screen">
        <EmptyState title={t('chat.notReady.title')} text={t('chat.notReady.text')} action={{ href: '#/', label: t('tab.start') }} />
      </div>
    );
  }
  if (!chat.code) return <CodeEntry endpoint={chat.endpoint} onAccepted={chat.acceptCode} />;
  return <Conversation chat={chat} />;
}
