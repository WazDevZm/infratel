"use client";
// Dictate instead of typing — handy on a phone. Uses the browser's built-in
// speech recognition (Chrome, Edge, Safari). Hidden where unsupported.
import { useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Mic, MicOff } from "lucide-react";

type Recognition = {
  lang: string; continuous: boolean; interimResults: boolean;
  start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> ; resultIndex: number }) => void) | null;
  onend: (() => void) | null;
};

export function VoiceButton({ onText }: { onText: (text: string) => void }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = "en-GB";
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) onText(e.results[i][0].transcript.trim());
      }
    };
    r.onend = () => setListening(false);
    rec.current = r;
    const id = setTimeout(() => setSupported(true), 0);
    return () => { clearTimeout(id); r.stop(); };
  }, [onText]);

  if (!supported) return null;
  return (
    <button
      type="button"
      onClick={() => {
        if (listening) rec.current?.stop();
        else { rec.current?.start(); setListening(true); }
      }}
      className={clsx("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition", listening ? "bg-rose-brand/15 text-rose-brand" : "bg-white/5 text-white/55 hover:text-white")}
    >
      {listening ? <><MicOff size={12} /> Stop dictation <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-brand" /></> : <><Mic size={12} /> Dictate</>}
    </button>
  );
}
