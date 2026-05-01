'use client';
import { useTypewriter } from '@/hooks/useTypewriter';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { apiFetch, apiFormFetch, getApiErrorMessage } from '@/lib/api';
import { AuthSession } from '@/lib/types';

type WindowWithWebkitAudioContext = Window & {
  webkitAudioContext?: typeof AudioContext;
};

type AttemptResponse = {
  transcript: string;
  evaluation: {
    score: number;
    feedback: string;
  };
  nextQuestion: string;
  isCompleted: boolean;
  score: number;
};

export function InterviewRunner({
  attemptId,
  session,
  duration,
}: {
  attemptId: string;
  session: AuthSession;
  duration: number;
}) {
  const router = useRouter();
  const activeRef = useRef(true);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const isSwappingRef = useRef(false);
  const recognitionRef = useRef<any>(null);
  const liveTranscriptRef = useRef('');
  const timerRef = useRef<number | null>(null);

  const [question, setQuestion] = useState('Loading first question...');
  const [status, setStatus] = useState('Starting interview...');
  const [transcript, setTranscript] = useState('');
  const { displayed: typedQuestion, isDone } = useTypewriter(question, 85);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState<number | null>(null);
  const [running, setRunning] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [swapUsed, setSwapUsed] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [timeLeft, setTimeLeft] = useState(duration * 60);

  function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  function handleTimeUp() {
    cleanup();
    setRunning(false);
    setStatus('Time is up! Interview ended.');
    router.push(`/student/results/${attemptId}`);
  }

  useEffect(() => {
    activeRef.current = true;
    let mounted = true;

    async function startInterview() {
      try {
        const data = await apiFetch<{ nextQuestion: string }>(
          `/attempts/${attemptId}/start`,
          session,
          { method: 'POST' },
        );

        if (!mounted || !activeRef.current) return;

        setQuestion(data.nextQuestion);
        setStatus('Reading question aloud...');

        timerRef.current = window.setInterval(() => {
          setTimeLeft((prev) => {
            if (prev <= 1) {
              clearInterval(timerRef.current!);
              timerRef.current = null;
              handleTimeUp();
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      } catch (error) {
        if (!mounted || !activeRef.current) return;
        setRunning(false);
        setStatus(getApiErrorMessage(error, 'Could not start the interview.'));
      }
    }

    void startInterview();
    return () => {
      mounted = false;
      activeRef.current = false;
      cleanup();
    };
  }, [attemptId, session.accessToken]);

  useEffect(() => {
    if (question && question !== 'Loading first question...') {
      speakQuestion(question);
    }
  }, [question]);

  function cleanup() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (silenceTimerRef.current !== null) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const recorder = recorderRef.current;
    if (recorder && recorder.state === 'recording') {
      recorder.onstop = null;
      recorder.stop();
    }
    recorderRef.current = null;

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    analyserRef.current = null;

    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const audioContext = audioContextRef.current;
    audioContextRef.current = null;
    if (audioContext && audioContext.state !== 'closed') {
      void audioContext.close();
    }
  }

  function speakQuestion(text: string) {
    if (!running || !activeRef.current) return;

    setStatus('Reading question aloud...');

    if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
      setTimeout(() => {
        if (running && activeRef.current) void beginRecording();
      }, 2000);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);

    const fallback = setTimeout(() => {
      clearInterval(resumeInterval);
      if (running && activeRef.current) void beginRecording();
    }, 8000);

    const resumeInterval = setInterval(() => {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
    }, 500);

    utterance.onend = () => {
      clearInterval(resumeInterval);
      clearTimeout(fallback);
      if (running && activeRef.current) void beginRecording();
    };

    utterance.onerror = () => {
      clearInterval(resumeInterval);
      clearTimeout(fallback);
      if (running && activeRef.current) void beginRecording();
    };

    window.speechSynthesis.speak(utterance);
  }

  async function beginRecording() {
    if (!running || !activeRef.current) return;

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setRunning(false);
      setStatus('Audio recording is not supported in this browser.');
      return;
    }

    try {
      setStatus('Listening for your answer...');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      if (!activeRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;

      const AudioContextConstructor =
        window.AudioContext ?? (window as WindowWithWebkitAudioContext).webkitAudioContext;
      if (!AudioContextConstructor) {
        throw new Error('Audio processing is not supported in this browser.');
      }

      const audioContext = new AudioContextConstructor();
      audioContextRef.current = audioContext;
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);
      analyserRef.current = analyser;

      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        recognitionRef.current?.stop();
        recognitionRef.current = null;
        setTranscript(liveTranscriptRef.current);

        stream.getTracks().forEach((track) => track.stop());
        streamRef.current = null;

        if (audioContext.state !== 'closed') await audioContext.close();
        audioContextRef.current = null;
        analyserRef.current = null;
        recorderRef.current = null;

        if (isSwappingRef.current) {
          isSwappingRef.current = false;
          return;
        }

        if (!activeRef.current) return;

        try {
          setStatus('Uploading response...');
          const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
          const formData = new FormData();
          formData.append('audio', blob, 'answer.webm');

          const data = await apiFormFetch<AttemptResponse>(
            `/attempts/${attemptId}/respond`,
            session,
            formData,
          );

          if (!activeRef.current) return;

          setTranscript(data.transcript);
          setFeedback(data.evaluation.feedback);
          setScore(data.score);
          setLiveTranscript('');
          liveTranscriptRef.current = '';

          if (data.isCompleted) {
            if (timerRef.current !== null) {
              clearInterval(timerRef.current);
              timerRef.current = null;
            }
            setRunning(false);
            setStatus('Interview completed.');
            router.push(`/student/results/${attemptId}`);
            return;
          }

          setQuestion(data.nextQuestion);
          setStatus('Preparing next question...');
        } catch (error) {
          if (!activeRef.current) return;
          setStatus(getApiErrorMessage(error, 'The response could not be processed.'));
        }
      };

      recorder.start();

      const SpeechRecognitionAPI =
        (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;

      if (SpeechRecognitionAPI) {
        const recognition = new SpeechRecognitionAPI();
        recognitionRef.current = recognition;
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onresult = (event: SpeechRecognitionEvent) => {
          let full = '';
          for (let i = 0; i < event.results.length; i++) {
            full += event.results[i][0].transcript;
          }
          liveTranscriptRef.current = full;
          setLiveTranscript(full);
        };

        recognition.start();
      }

      monitorSilence();
    } catch (error) {
      cleanup();
      if (!activeRef.current) return;
      setRunning(false);
      setStatus(getApiErrorMessage(error, 'Microphone access is required to continue.'));
    }
  }

  function monitorSilence() {
    const analyser = analyserRef.current;
    const recorder = recorderRef.current;
    if (!analyser || !recorder) return;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);

    const check = () => {
      analyser.getByteFrequencyData(dataArray);
      const volume = dataArray.reduce((sum, value) => sum + value, 0) / dataArray.length;

      if (volume < 15) {
        if (silenceTimerRef.current === null) {
          silenceTimerRef.current = window.setTimeout(() => {
            silenceTimerRef.current = null;
            if (recorder.state === 'recording') {
              recorder.stop();
            }
          }, 6000);
        }
      } else if (silenceTimerRef.current !== null) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }

      if (recorder.state === 'recording') {
        animationFrameRef.current = requestAnimationFrame(check);
      }
    };

    animationFrameRef.current = requestAnimationFrame(check);
  }

  function togglePause() {
    const recorder = recorderRef.current;
    if (!recorder) return;

    if (isPaused) {
      recorder.resume();
      setIsPaused(false);
      setStatus('Listening for your answer...');
      if (silenceTimerRef.current !== null) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      monitorSilence();
    } else {
      recorder.pause();
      if (silenceTimerRef.current !== null) {
        clearTimeout(silenceTimerRef.current);
        silenceTimerRef.current = null;
      }
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
        animationFrameRef.current = null;
      }
      setIsPaused(true);
      setStatus('Paused — read the question and resume when ready.');
    }
  }

  return (
    <div className="interview-stage">
      {isPaused && (
        <div className="card stack" style={{ border: '2px solid var(--accent, #6c63ff)', marginBottom: '16px' }}>
          <span className="pill">Paused</span>
          <h2 style={{ marginTop: '8px' }}>Current Question</h2>
          <p style={{ fontSize: '1.2rem', lineHeight: '1.6' }}>
            {typedQuestion}
            {!isDone && <span className="animate-pulse"> |</span>}
          </p>
          <button className="btn" style={{ marginTop: '12px' }} onClick={togglePause}>
            ▶ Resume answering
          </button>
        </div>
      )}

      <div className="question-box">
        <span className="pill">Live interview</span>
        <h1 className="prompt-title">
          {typedQuestion}
          {!isDone && <span className="animate-pulse"> |</span>}
        </h1>
        <p className="status">{status}</p>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          marginTop: '8px',
          padding: '4px 12px',
          borderRadius: '999px',
          background: timeLeft <= 60 ? 'rgba(255,80,80,0.15)' : 'rgba(255,255,255,0.08)',
          color: timeLeft <= 60 ? '#ff5050' : 'inherit',
          fontSize: '0.9rem',
          fontVariantNumeric: 'tabular-nums',
        }}>
          ⏱ {formatTime(timeLeft)}
        </div>

        {status === 'Listening for your answer...' && !isPaused && (
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px', flexWrap: 'wrap' }}>
            <button
              className="btn"
              onClick={() => {
                if (recorderRef.current?.state === 'recording') {
                  if (silenceTimerRef.current !== null) {
                    clearTimeout(silenceTimerRef.current);
                    silenceTimerRef.current = null;
                  }
                  recorderRef.current.stop();
                }
              }}
            >
              Stop & submit answer
            </button>
            <button className="btn" style={{ opacity: 0.8 }} onClick={togglePause}>
              ⏸ Pause & read question
            </button>
            {!swapUsed && (
              <button
                className="btn"
                style={{ opacity: 0.8 }}
                onClick={async () => {
                  try {
                    isSwappingRef.current = true;
                    if (recorderRef.current?.state === 'recording') {
                      recorderRef.current.stop();
                    }
                    window.speechSynthesis.cancel();
                    setStatus('Fetching easier question...');
                    setSwapUsed(true);

                    const data = await apiFetch<{ nextQuestion: string }>(
                      `/attempts/${attemptId}/swap`,
                      session,
                      { method: 'POST' },
                    );

                    setQuestion(data.nextQuestion);
                    setStatus('Reading question aloud...');
                  } catch (error) {
                    isSwappingRef.current = false;
                    setStatus(getApiErrorMessage(error, 'Could not swap question.'));
                  }
                }}
              >
                🔀 Swap question
              </button>
            )}
          </div>
        )}

        {(status === 'Preparing next question...' || status === 'Reading question aloud...') && (
          <button
            className="btn"
            style={{ marginTop: '12px', opacity: 0.7 }}
            onClick={() => void beginRecording()}
          >
            Skip & answer now
          </button>
        )}
      </div>

      <div className="card stack">
        <h2>Latest transcript</h2>
        {status === 'Listening for your answer...' && liveTranscript ? (
          <p className="muted" style={{ borderLeft: '3px solid var(--accent)', paddingLeft: '10px' }}>
            {liveTranscript}
            <span className="animate-pulse"> |</span>
          </p>
        ) : (
          <p className="muted">{transcript || 'Your spoken response will appear here.'}</p>
        )}
      </div>

      <div className="card stack">
        <h2>AI feedback</h2>
        <p className="feedback">{feedback || 'Feedback appears after the first answer.'}</p>
        <p className="muted">Current score: {score ?? '--'}</p>
      </div>
    </div>
  );
}