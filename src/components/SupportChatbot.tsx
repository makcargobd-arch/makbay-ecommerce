import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, X, Send, Mic, Square, Volume2, VolumeX, Loader2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { SUPPORTED_LANGUAGES, getLanguageOption, type LanguageCode } from '../i18n/translations';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  audioBase64?: string | null;
  viaVoice?: boolean;
}

export function SupportChatbot() {
  const { language, setLanguage, t } = useStore();
  const [open, setOpen] = useState(false);
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: t('chat.welcome'),
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);

  const langOpt = getLanguageOption(language);
  const languageName = `${langOpt.englishName} (${langOpt.nativeName})`;

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === 'welcome' ? { ...m, text: t('chat.welcome'), audioBase64: null } : m))
    );
  }, [language, t]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open, sending, recording]);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setPlayingId(null);
  };

  const playBase64Audio = async (msgId: string, base64: string) => {
    stopPlayback();
    try {
      const audio = new Audio(`data:audio/wav;base64,${base64}`);
      audioRef.current = audio;
      setPlayingId(msgId);
      audio.onended = () => setPlayingId(null);
      audio.onerror = () => setPlayingId(null);
      await audio.play();
    } catch {
      setPlayingId(null);
    }
  };

  const handleListenMessage = async (msg: ChatMessage) => {
    if (playingId === msg.id) {
      stopPlayback();
      return;
    }
    if (msg.audioBase64) {
      await playBase64Audio(msg.id, msg.audioBase64);
      return;
    }
    setPlayingId(msg.id);
    setErrorMsg('');
    try {
      const res = await fetch('/api/support-tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: msg.text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not generate voice playback.');
        setPlayingId(null);
        return;
      }
      setMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, audioBase64: data.audioBase64 } : m))
      );
      await playBase64Audio(msg.id, data.audioBase64);
    } catch {
      setErrorMsg('Voice playback request failed.');
      setPlayingId(null);
    }
  };

  const sendTextMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending || recording) return;

    setErrorMsg('');
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/support-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
          wantVoice: voiceReplyEnabled,
          languageName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Support assistant could not respond.');
        return;
      }

      const botMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: 'assistant',
        text: data.reply,
        audioBase64: data.audioBase64 || null,
      };
      setMessages((prev) => [...prev, botMsg]);
      if (data.ttsWarning) {
        setErrorMsg(data.ttsWarning);
      } else if (voiceReplyEnabled && data.audioBase64) {
        await playBase64Audio(botMsg.id, data.audioBase64);
      }
    } catch {
      setErrorMsg('Network error reaching support service.');
    } finally {
      setSending(false);
    }
  };

  const startVoiceRecording = async () => {
    if (sending || recording) return;
    setErrorMsg('');
    stopPlayback();

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMsg('Voice recording is not supported in this browser.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const mimeType = preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (timerRef.current) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setRecording(false);
        setRecordingSeconds(0);

        const blobType = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: blobType });
        if (blob.size < 400) {
          setErrorMsg('Recording was too short. Hold and speak your question clearly.');
          return;
        }

        setSending(true);
        try {
          const base64Audio = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
              const result = String(reader.result || '');
              const idx = result.indexOf(',');
              resolve(idx >= 0 ? result.slice(idx + 1) : result);
            };
            reader.onerror = () => reject(new Error('Failed to encode audio'));
            reader.readAsDataURL(blob);
          });

          const res = await fetch('/api/support-voice', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              audioBase64: base64Audio,
              mimeType: blobType,
              history: messages.map((m) => ({ role: m.role, text: m.text })),
              wantVoice: voiceReplyEnabled,
              languageName,
            }),
          });
          const data = await res.json();
          if (!res.ok) {
            setErrorMsg(data.error || 'Voice support failed.');
            return;
          }

          const userMsg: ChatMessage = {
            id: `uv_${Date.now()}`,
            role: 'user',
            text: data.transcript,
            viaVoice: true,
          };
          const botMsg: ChatMessage = {
            id: `av_${Date.now() + 1}`,
            role: 'assistant',
            text: data.reply,
            audioBase64: data.audioBase64 || null,
          };
          setMessages((prev) => [...prev, userMsg, botMsg]);

          if (data.ttsWarning) {
            setErrorMsg(data.ttsWarning);
          } else if (voiceReplyEnabled && data.audioBase64) {
            await playBase64Audio(botMsg.id, data.audioBase64);
          }
        } catch {
          setErrorMsg('Could not send voice message.');
        } finally {
          setSending(false);
        }
      };

      recorder.start();
      setRecording(true);
      setRecordingSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordingSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setErrorMsg('Microphone permission denied. Please allow microphone access to use voice support.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const quickTopics = [
    t('chat.topic1'),
    t('chat.topic2'),
    t('chat.topic3'),
    t('chat.topic4'),
    t('chat.topic5'),
  ];

  return (
    <>
      {/* Floating Support Launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t('chat.launcher')}
          className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl shadow-lg transition-colors whitespace-nowrap"
        >
          <MessageSquare className="w-4 h-4" />
          <span>{t('chat.launcher')}</span>
        </button>
      )}

      {/* Support Chat & Voice Panel */}
      {open && (
        <section
          aria-label={t('chat.title')}
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] sm:w-[400px] h-[550px] max-h-[82vh] bg-white border border-slate-200 rounded-xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0">
              <div className="font-display text-sm font-bold truncate">{t('chat.title')}</div>
              <div className="text-xs text-slate-300 truncate">{t('chat.subtitle')}</div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <select
                aria-label={t('nav.language')}
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="px-2 py-1 text-xs font-medium bg-slate-800 border border-slate-700 text-slate-100 rounded-lg focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.nativeName}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => {
                  if (voiceReplyEnabled) stopPlayback();
                  setVoiceReplyEnabled((v) => !v);
                }}
                title={voiceReplyEnabled ? t('chat.muted') : t('chat.voiceOn')}
                aria-label={voiceReplyEnabled ? t('chat.muted') : t('chat.voiceOn')}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                  voiceReplyEnabled
                    ? 'bg-blue-700 border-blue-600 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {voiceReplyEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{voiceReplyEnabled ? t('chat.voiceOn') : t('chat.muted')}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopPlayback();
                  setOpen(false);
                }}
                aria-label="Close support chat"
                className="p-1.5 text-slate-300 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-blue-700 text-white'
                      : 'bg-white border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.viaVoice && (
                    <div className="text-[11px] text-blue-200 mb-0.5">{t('chat.voiceMessageTag')}</div>
                  )}
                  <p className="whitespace-pre-wrap">{msg.text}</p>

                  {msg.role === 'assistant' && (
                    <div className="mt-2 pt-1.5 border-t border-slate-100 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => handleListenMessage(msg)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{playingId === msg.id ? t('chat.stopAudio') : t('chat.listen')}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && (
              <div className="pt-2 flex flex-wrap gap-1.5">
                {quickTopics.map((topic) => (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => sendTextMessage(topic)}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 hover:border-blue-700 text-slate-700 rounded-lg text-left transition-colors"
                  >
                    {topic}
                  </button>
                ))}
              </div>
            )}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500 px-1">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" />
                <span>{t('chat.preparing')}</span>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Input Bar: Text + Voice */}
          <div className="p-3 bg-white border-t border-slate-200 shrink-0">
            {recording ? (
              <div className="flex items-center justify-between gap-3 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                <span className="text-xs font-semibold text-rose-800 font-mono tabular-nums">
                  {t('chat.recording')} ({recordingSeconds}s)...
                </span>
                <button
                  type="button"
                  onClick={stopVoiceRecording}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>{t('chat.stopSend')}</span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendTextMessage(input);
                }}
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={startVoiceRecording}
                  disabled={sending}
                  title="Speak voice message"
                  aria-label="Record voice message"
                  className="p-2.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-50 shrink-0"
                >
                  <Mic className="w-4 h-4" />
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={sending}
                  placeholder={t('chat.placeholder')}
                  className="flex-1 min-w-0 px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  aria-label="Send message"
                  className="p-2.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-50 shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </section>
      )}
    </>
  );
}
