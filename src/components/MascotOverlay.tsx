import { usePathname } from 'expo-router';
import { useState } from 'react';

import { useMascotChat } from '../logic/mascot/useMascotChat';
import { MascotChatSheet } from './MascotChatSheet';
import { MascotFab } from './MascotFab';

const HIDDEN_ROUTE_PREFIXES = ['/settings', '/activity-log', '/profile'] as const;

export function MascotOverlay() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const {
    messages,
    mood,
    busy,
    sendMessage,
    confirmDraft,
    cancelDraft,
    clearChat,
  } = useMascotChat();

  const isHidden = HIDDEN_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  if (isHidden) return null;

  return (
    <>
      <MascotFab mood={mood} onPress={() => setOpen(true)} />
      <MascotChatSheet
        visible={open}
        mood={mood}
        messages={messages}
        busy={busy}
        onClose={() => setOpen(false)}
        onSend={sendMessage}
        onConfirmDraft={confirmDraft}
        onCancelDraft={cancelDraft}
        onClear={clearChat}
      />
    </>
  );
}
