import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';

const audioBlobCache = new Map();

function pickBestBrowserVoice(voices = [], language = 'en') {
  const langMatches = voices.filter((v) =>
    language === 'te'
      ? v.lang?.toLowerCase().startsWith('te')
      : language === 'hi'
        ? v.lang?.toLowerCase().startsWith('hi')
        : v.lang?.toLowerCase().startsWith('en')
  );
  const pool = langMatches.length > 0 ? langMatches : voices;

  return (
    pool.find((v) => /natural|neural|online/i.test(v.name) && /aria|jenny|ava|neerja|sonia|shruti|mohan|google/i.test(v.name)) ||
    pool.find((v) => /natural|neural|online/i.test(v.name)) ||
    pool.find((v) => /google/i.test(v.name)) ||
    pool.find((v) => /samantha|karen|moira|tessa|serena|daniel/i.test(v.name)) ||
    pool.find((v) => v.lang === (language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN')) ||
    pool[0] ||
    null
  );
}

/**
 * Splits text into natural sentence chunks so the first chunk plays rapidly
 * (~2-3s) while remaining chunks prefetch silently in the background.
 */
function splitIntoSpeechChunks(text) {
  const sentences = text.match(/[^.!?।]+[.!?।]*\s*/g) || [text];
  const chunks = [];
  let current = '';

  for (const raw of sentences) {
    const s = raw.trim();
    if (!s) continue;
    const maxLen = chunks.length === 0 ? 180 : 380;
    if (!current) {
      current = s;
    } else if ((current + ' ' + s).length <= maxLen) {
      current += ' ' + s;
    } else {
      chunks.push(current);
      current = s;
    }
  }
  if (current) chunks.push(current);
  return chunks.length > 0 ? chunks : [text];
}

export const useVoiceAssistant = () => {
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState(null);

  const recognitionRef = useRef(null);
  const audioRef = useRef(null);
  const audioUrlRef = useRef(null);
  const sessionIdRef = useRef(0);
  const abortControllersRef = useRef([]);

  const speechRecognitionSupported = typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const speechSynthesisSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
  const supported = speechRecognitionSupported && speechSynthesisSupported;

  const stopSpeaking = useCallback(() => {
    sessionIdRef.current += 1;
    for (const c of abortControllersRef.current) {
      try { c.abort(); } catch (_) {}
    }
    abortControllersRef.current = [];
    if (audioRef.current) {
      try {
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
      } catch (_) {}
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      try {
        URL.revokeObjectURL(audioUrlRef.current);
      } catch (_) {}
      audioUrlRef.current = null;
    }
    if (speechSynthesisSupported) {
      window.speechSynthesis.cancel();
    }
    setIsLoadingAudio(false);
    setIsSpeaking(false);
  }, [speechSynthesisSupported]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (_) {}
      }
      stopSpeaking();
    };
  }, [stopSpeaking]);

  const startListening = useCallback(({ language = 'en', onTranscript = null } = {}) => {
    setError(null);
    if (!speechRecognitionSupported) {
      setError('Speech recognition is not supported in this browser. Try Google Chrome or Microsoft Edge.');
      return;
    }

    stopSpeaking();

    try {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognitionRef.current = recognition;

      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognition.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
        setTranscript('');
      };

      recognition.onresult = (event) => {
        let currentTranscript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript;
        }
        setTranscript(currentTranscript);
        if (onTranscript) {
          onTranscript(currentTranscript);
        }
      };

      recognition.onerror = (event) => {
        if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError(`Voice input notice: ${event.error}`);
        }
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.start();
    } catch (err) {
      setError(err.message);
      setIsListening(false);
    }
  }, [speechRecognitionSupported, stopSpeaking]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (_) {}
      setIsListening(false);
    }
  }, []);

  const fallbackBrowserSpeak = useCallback((cleanText, language, rate = 0.94, mySessionId) => {
    if (!speechSynthesisSupported || sessionIdRef.current !== mySessionId) {
      if (sessionIdRef.current === mySessionId) {
        setIsSpeaking(false);
        setIsLoadingAudio(false);
      }
      return;
    }

    const doSpeak = () => {
      if (sessionIdRef.current !== mySessionId) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = rate;
      utterance.pitch = 1.0;
      utterance.lang = language === 'te' ? 'te-IN' : language === 'hi' ? 'hi-IN' : 'en-US';
      const voice = pickBestBrowserVoice(window.speechSynthesis.getVoices(), language);
      if (voice) utterance.voice = voice;

      utterance.onstart = () => {
        if (sessionIdRef.current === mySessionId) {
          setIsLoadingAudio(false);
          setIsSpeaking(true);
        }
      };
      utterance.onend = () => {
        if (sessionIdRef.current === mySessionId) setIsSpeaking(false);
      };
      utterance.onerror = () => {
        if (sessionIdRef.current === mySessionId) {
          setIsLoadingAudio(false);
          setIsSpeaking(false);
        }
      };
      window.speechSynthesis.speak(utterance);
    };

    const existing = window.speechSynthesis.getVoices();
    if (existing && existing.length > 0) {
      doSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        doSpeak();
      };
      setTimeout(doSpeak, 250);
    }
  }, [speechSynthesisSupported]);

  const fetchChunkBlob = useCallback(async (chunkText, language) => {
    const cacheKey = `${language}:${chunkText}`;
    const cached = audioBlobCache.get(cacheKey);
    if (cached) return cached;

    const controller = new AbortController();
    abortControllersRef.current.push(controller);

    const response = await api.post(
      '/ai/tts',
      { text: chunkText, language },
      {
        responseType: 'blob',
        timeout: 18000,
        signal: controller.signal,
      }
    );

    const blob = response instanceof Blob ? response : new Blob([response], { type: 'audio/wav' });
    if (blob.size < 200) {
      throw new Error('Empty TTS audio response');
    }
    if (audioBlobCache.size >= 36) {
      const oldestKey = audioBlobCache.keys().next().value;
      audioBlobCache.delete(oldestKey);
    }
    audioBlobCache.set(cacheKey, blob);
    return blob;
  }, []);

  /**
   * Plays assistant replies via fast Gemini neural TTS using progressive sentence chunking:
   * chunk 1 plays immediately while subsequent chunks prefetch in the background.
   */
  const speak = useCallback(async (text, { language = 'en', rate = 0.94 } = {}) => {
    if (!text) return;
    stopSpeaking();

    const cleanText = String(text)
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/^\s*[-*•]\s+/gm, '')
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 1800);

    if (!cleanText) return;

    const mySessionId = sessionIdRef.current;
    const chunks = splitIntoSpeechChunks(cleanText);
    setIsLoadingAudio(true);

    // Kick off prefetch promises sequentially/eagerly so next chunk is already ready
    const chunkPromises = new Array(chunks.length);
    const ensureFetch = (idx) => {
      if (idx < chunks.length && !chunkPromises[idx]) {
        chunkPromises[idx] = fetchChunkBlob(chunks[idx], language).catch((err) => ({ __error: err }));
      }
      return chunkPromises[idx];
    };

    try {
      ensureFetch(0);
      for (let i = 0; i < chunks.length; i++) {
        if (sessionIdRef.current !== mySessionId) return;

        // Start fetching the next chunk immediately in parallel
        ensureFetch(i + 1);

        const result = await ensureFetch(i);
        if (sessionIdRef.current !== mySessionId) return;

        if (!result || result.__error) {
          if (i === 0) {
            fallbackBrowserSpeak(cleanText, language, rate, mySessionId);
          } else {
            // Continue with browser voice for remaining text if a later chunk fails
            fallbackBrowserSpeak(chunks.slice(i).join(' '), language, rate, mySessionId);
          }
          return;
        }

        await new Promise((resolve) => {
          if (sessionIdRef.current !== mySessionId) return resolve();

          if (audioUrlRef.current) {
            try { URL.revokeObjectURL(audioUrlRef.current); } catch (_) {}
          }
          const url = URL.createObjectURL(result);
          audioUrlRef.current = url;
          const audio = new Audio(url);
          audioRef.current = audio;

          audio.onplay = () => {
            if (sessionIdRef.current === mySessionId) {
              setIsLoadingAudio(false);
              setIsSpeaking(true);
            }
          };
          audio.onended = () => resolve();
          audio.onerror = () => resolve();
          audio.play().catch(() => resolve());
        });
      }

      if (sessionIdRef.current === mySessionId) {
        stopSpeaking();
      }
    } catch (err) {
      if (sessionIdRef.current !== mySessionId) return;
      if (err?.name === 'CanceledError' || err?.name === 'AbortError' || err?.code === 'ERR_CANCELED') {
        return;
      }
      fallbackBrowserSpeak(cleanText, language, rate, mySessionId);
    }
  }, [stopSpeaking, fetchChunkBlob, fallbackBrowserSpeak]);

  return {
    supported,
    isListening,
    isSpeaking,
    isLoadingAudio,
    transcript,
    error,
    startListening,
    stopListening,
    speak,
    stopSpeaking,
  };
};

export default useVoiceAssistant;
