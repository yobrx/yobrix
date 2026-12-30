// Reads aloud with a voice of the computer. A voice that needs the network would send there what it says: it is not used.

const localVoice = (language: string): SpeechSynthesisVoice | undefined =>
  globalThis.speechSynthesis?.getVoices().find(({ lang, localService }) => localService && lang.toLowerCase().startsWith(language));

export const canSpeak = (language: string): boolean => localVoice(language) !== undefined;

/** Some browsers only know their voices after a while. Gives what stops listening. */
export function onVoices(heard: () => void): () => void {
  const voices = globalThis.speechSynthesis;
  voices?.addEventListener?.('voiceschanged', heard);
  return () => voices?.removeEventListener?.('voiceschanged', heard);
}

export function speak(text: string, language: string): void {
  const voice = localVoice(language);
  if (!voice) return;
  const said = new SpeechSynthesisUtterance(text);
  said.voice = voice;
  said.lang = voice.lang;
  speechSynthesis.cancel();
  speechSynthesis.speak(said);
}

export const hush = (): void => { globalThis.speechSynthesis?.cancel(); };
