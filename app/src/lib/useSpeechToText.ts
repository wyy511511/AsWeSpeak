import { useCallback, useEffect, useRef, useState } from 'react'

export type SpeechStatus = 'idle' | 'requesting' | 'listening' | 'denied' | 'unsupported' | 'error'

interface SpeechRecognitionAlternativeLike { transcript: string }
interface SpeechRecognitionResultLike {
  isFinal: boolean
  0: SpeechRecognitionAlternativeLike
}
interface SpeechRecognitionEventLike {
  resultIndex: number
  results: { length: number; [index: number]: SpeechRecognitionResultLike }
}
interface SpeechRecognitionErrorEventLike { error: string }
interface SpeechRecognitionLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor
    webkitSpeechRecognition?: SpeechRecognitionConstructor
  }
}

export function useSpeechToText(onFinal: (text: string) => void) {
  const [status, setStatus] = useState<SpeechStatus>('idle')
  const [interim, setInterim] = useState('')
  const [error, setError] = useState('')
  const [level, setLevel] = useState(0)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const frameRef = useRef<number | null>(null)
  const restartTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const requestRef = useRef(0)
  const activeRef = useRef(false)
  const onFinalRef = useRef(onFinal)
  onFinalRef.current = onFinal

  const releaseAudio = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    frameRef.current = null
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    void audioContextRef.current?.close()
    audioContextRef.current = null
    setLevel(0)
  }, [])

  const stop = useCallback(() => {
    requestRef.current += 1
    activeRef.current = false
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current)
    restartTimerRef.current = null
    recognitionRef.current?.stop()
    recognitionRef.current = null
    releaseAudio()
    setInterim('')
    setStatus('idle')
  }, [releaseAudio])

  const monitorAudio = useCallback((stream: MediaStream) => {
    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.75
    context.createMediaStreamSource(stream).connect(analyser)
    audioContextRef.current = context
    const samples = new Uint8Array(analyser.fftSize)
    let lastUpdate = 0
    const measure = (time: number) => {
      if (!activeRef.current) return
      analyser.getByteTimeDomainData(samples)
      const rms = Math.sqrt(samples.reduce((sum, sample) => sum + ((sample - 128) / 128) ** 2, 0) / samples.length)
      if (time - lastUpdate > 65) {
        setLevel(Math.min(1, rms * 5))
        lastUpdate = time
      }
      frameRef.current = requestAnimationFrame(measure)
    }
    frameRef.current = requestAnimationFrame(measure)
  }, [])

  const start = useCallback(async () => {
    if (activeRef.current || status === 'requesting') return
    setError('')
    setInterim('')
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition
    if (!Recognition) {
      setStatus('unsupported')
      setError('Live transcription needs Chrome or Edge. You can still type your thoughts.')
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported')
      setError('Microphone access requires HTTPS or localhost.')
      return
    }

    const request = ++requestRef.current
    setStatus('requesting')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      // Changing slides may cancel capture while the browser permission dialog is open.
      if (request !== requestRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      activeRef.current = true
      monitorAudio(stream)

      const recognition = new Recognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = 'en-US'
      recognition.maxAlternatives = 1
      recognition.onresult = (event) => {
        let partial = ''
        let final = ''
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index]
          if (result.isFinal) final += `${result[0].transcript} `
          else partial += result[0].transcript
        }
        setInterim(partial)
        if (final.trim()) onFinalRef.current(final.trim())
      }
      recognition.onerror = (event) => {
        if (request !== requestRef.current) return
        if (event.error === 'no-speech' || event.error === 'aborted') return
        const denied = event.error === 'not-allowed' || event.error === 'service-not-allowed'
        setStatus(denied ? 'denied' : 'error')
        setError(denied
          ? 'Microphone permission was blocked. Allow it in your browser settings, then try again.'
          : event.error === 'network'
            ? 'The browser speech service is unavailable. Check your connection or type below.'
            : 'Speech recognition stopped. Please try again or type below.')
        activeRef.current = false
        releaseAudio()
      }
      recognition.onend = () => {
        if (request !== requestRef.current) return
        if (!activeRef.current) return
        restartTimerRef.current = setTimeout(() => {
          try { recognition.start() } catch { activeRef.current = false; setStatus('error') }
        }, 180)
      }
      recognitionRef.current = recognition
      recognition.start()
      setStatus('listening')
    } catch (cause) {
      if (request !== requestRef.current) return
      activeRef.current = false
      releaseAudio()
      const name = cause instanceof DOMException ? cause.name : ''
      const denied = name === 'NotAllowedError' || name === 'SecurityError'
      setStatus(denied ? 'denied' : 'error')
      setError(denied
        ? 'Microphone permission was blocked. Allow access in your browser settings, then try again.'
        : name === 'NotFoundError'
          ? 'No microphone was found. Connect one or type your thoughts below.'
          : 'Couldn’t start the microphone. Please try again.')
    }
  }, [monitorAudio, releaseAudio, status])

  useEffect(() => () => {
    requestRef.current += 1
    activeRef.current = false
    if (restartTimerRef.current) clearTimeout(restartTimerRef.current)
    recognitionRef.current?.abort()
    streamRef.current?.getTracks().forEach((track) => track.stop())
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current)
    void audioContextRef.current?.close()
  }, [])

  return { status, interim, error, level, start, stop, isListening: status === 'listening' }
}
