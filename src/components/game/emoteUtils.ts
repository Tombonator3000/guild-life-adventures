/** Predefined emote definitions */
export const EMOTES = [
  { id: 'gg', emoji: '🎉', label: 'GG!' },
  { id: 'lol', emoji: '😂', label: 'LOL' },
  { id: 'nice', emoji: '👍', label: 'Nice!' },
  { id: 'ouch', emoji: '💀', label: 'Ouch!' },
  { id: 'hmm', emoji: '🤔', label: 'Hmm...' },
  { id: 'hurry', emoji: '⏳', label: 'Hurry!' },
  { id: 'rich', emoji: '💰', label: 'Rich!' },
  { id: 'cursed', emoji: '🐸', label: 'Cursed!' },
] as const;

export type EmoteId = typeof EMOTES[number]['id'];

/** Check if a chat message is an emote (starts with emote: prefix) */
export function isEmoteMessage(text: string): boolean {
  return text.startsWith('emote:');
}

/** Get emote data from a chat message */
export function getEmoteFromMessage(text: string) {
  if (!isEmoteMessage(text)) return null;
  const id = text.slice(6);
  return EMOTES.find(e => e.id === id) ?? null;
}
