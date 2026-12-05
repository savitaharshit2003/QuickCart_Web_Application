const CHANNEL_NAME = 'quickdash-sync-v1';

let channel: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') {
    return null;
  }
  if (!channel) {
    channel = new BroadcastChannel(CHANNEL_NAME);
  }
  return channel;
}

export function broadcastStateSync(): void {
  const ch = getChannel();
  if (ch) {
    ch.postMessage({ type: 'STATE_UPDATED', ts: Date.now() });
  }
}

export function subscribeStateSync(
  storageKey: string,
  onSync: () => void
): () => void {
  const ch = getChannel();
  const handleChannelMessage = (event: MessageEvent) => {
    if (event.data?.type === 'STATE_UPDATED') {
      onSync();
    }
  };
  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key === storageKey) {
      onSync();
    }
  };

  ch?.addEventListener('message', handleChannelMessage);
  window.addEventListener('storage', handleStorageEvent);

  return () => {
    ch?.removeEventListener('message', handleChannelMessage);
    window.removeEventListener('storage', handleStorageEvent);
  };
}
