// The screen of a child: what to do next, the stars, the voice, and the small sum that keeps the settings for the parents.
import { useEffect, useMemo, useState } from 'react';
import { choice, choose } from '../browser/choices.ts';
import { canSpeak, hush, onVoices, speak } from '../browser/voice.ts';
import type { PartColour } from '../model/colours/colours.ts';
import { challengeOf, playedAgain, withStar } from '../model/colours/play.ts';
import { challengeTold } from '../told/colours.ts';
import type { Around } from './desk.ts';
import type { Work } from './work.ts';

/** From 6 to 9: a parent knows it, and a child who does is old enough to see the settings. */
const factor = (): number => 6 + Math.floor(Math.random() * 4);
export const newSum = () => ({ a: factor(), b: factor() });

function useVoice(language: string) {
  const [isOn, setOn] = useState(() => choice('voice') === 'on');
  const [, setTurn] = useState(0);
  useEffect(() => onVoices(() => setTurn((now) => now + 1)), []);
  return {
    canSpeak: canSpeak(language), isOn,
    turn: (on: boolean) => {
      setOn(on);
      choose('voice', on ? 'on' : 'off');
      if (!on) hush();
    },
    speak: (text: string) => speak(text, language),
  };
}

/** `isForKids`: the project is in the mode for children. */
export function useChild({ project, change }: Work, { say, language }: Pick<Around, 'say' | 'language'>, isForKids: boolean) {
  const [isOpen, setOpen] = useState(false);
  const [skipped, setSkipped] = useState(0);
  /** The colour that has just won a star. */
  const [won, setWon] = useState<PartColour | null>(null);
  const voice = useVoice(language);
  const isLocked = isForKids && !isOpen && project.containers.length > 0;
  const challenge = useMemo(() => (isForKids ? challengeOf(project, skipped) : null), [isForKids, project, skipped]);
  const told = challenge && challengeTold(challenge, say);
  const aloud = told ? `${told.what}. ${told.where}.` : say('kids.all');
  useEffect(() => {
    if (isLocked && voice.isOn) voice.speak(aloud);
  }, [isLocked, voice.isOn, aloud]);
  return {
    isLocked, challenge, told, won, voice,
    /** Shows the settings, to a parent. */
    open: () => {
      hush();
      setOpen(true);
    },
    close: () => {
      setWon(null);
      setOpen(false);
    },
    win: () => {
      if (!challenge) return;
      change((now) => withStar(now, challenge.colour));
      setWon(challenge.colour);
      setSkipped(0);
    },
    skip: () => {
      setWon(null);
      setSkipped((now) => now + 1);
    },
    playAgain: () => {
      change(playedAgain);
      setWon(null);
      setSkipped(0);
    },
    hear: () => voice.speak(aloud),
  };
}
