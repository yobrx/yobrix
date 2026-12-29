// What the page says in passing: a move that was done, or why it was not.
import { useEffect, useState } from 'react';

const STAYS = 5000;
export interface Message {
  text: string;
  isFault: boolean;
}

export function useMessages() {
  const [message, setMessage] = useState<Message | null>(null);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), STAYS);
    return () => clearTimeout(timer);
  }, [message]);
  return { message, tell: (text: string, isFault = false) => setMessage({ text, isFault }) };
}
export const whyOf = (error: unknown): string => (error instanceof Error ? error.message : String(error));
