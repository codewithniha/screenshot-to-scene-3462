import { useCallback, useEffect, useState } from "react";
import { usePreferences } from "@/context/ThemeContext";

/** Text-to-speech through the browser's SpeechSynthesis API, using the saved voice settings. */
export function useSpeech() {
  const { preferences } = usePreferences();
  const [supported, setSupported] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    setSupported(true);
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  const speak = useCallback(
    (text: string) => {
      if (!("speechSynthesis" in window)) return false;
      const synth = window.speechSynthesis;
      synth.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const voice = synth.getVoices().find((v) => v.voiceURI === preferences.voiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
      utterance.rate = preferences.speechRate;
      utterance.volume = preferences.speechVolume;
      utterance.onend = () => setSpeakingText((current) => (current === text ? null : current));
      utterance.onerror = () => setSpeakingText((current) => (current === text ? null : current));
      setSpeakingText(text);
      synth.speak(utterance);
      return true;
    },
    [preferences.voiceURI, preferences.speechRate, preferences.speechVolume],
  );

  const cancel = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeakingText(null);
  }, []);

  return { supported, voices, speakingText, speak, cancel };
}
