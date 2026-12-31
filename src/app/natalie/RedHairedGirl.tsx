"use client"

import { useEffect, useRef, useState, type CSSProperties } from "react"
import envelope from "./envelope.json"
import { createAir } from "./air"
import styles from "./natalie.module.css"

const SONG = "/natalie/red-haired-girl.mp3"
const DURATION = envelope.length / 10

const clock = (s: number) =>
  `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

export default function RedHairedGirl() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const hazeRef = useRef<HTMLCanvasElement>(null)
  const dustRef = useRef<HTMLCanvasElement>(null)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!hazeRef.current || !dustRef.current || !audioRef.current) return
    return createAir(hazeRef.current, dustRef.current, audioRef.current, envelope)
  }, [])

  // timeupdate kommt nur etwa viermal pro Sekunde, das ruckelt im Player
  useEffect(() => {
    if (!playing) return
    const id = setInterval(() => setTime(audioRef.current?.currentTime ?? 0), 100)
    return () => clearInterval(id)
  }, [playing])

  const toggle = () => {
    const audio = audioRef.current
    if (!audio) return
    if (!audio.paused) return audio.pause()
    setFailed(false)
    audio.play().catch((e: DOMException) => {
      if (e.name !== "AbortError") setFailed(true)
    })
  }

  const seek = (value: number) => {
    if (audioRef.current) audioRef.current.currentTime = value
    setTime(value)
  }

  return (
    <main className={styles.page} lang="de">
      <canvas ref={hazeRef} className={styles.layer} aria-hidden />
      <canvas ref={dustRef} className={styles.layer} aria-hidden />
      <div className={styles.grain} aria-hidden />
      <h1 className={styles.title} lang="en">
        Red Haired Girl
      </h1>

      <div className={styles.player}>
        <button
          type="button"
          className={styles.play}
          onClick={toggle}
          aria-label={playing ? "Pause" : "Abspielen"}
        >
          <svg viewBox="0 0 24 24" aria-hidden>
            {playing ? (
              <path d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z" />
            ) : (
              <path d="M8 4.6v14.8L20 12z" />
            )}
          </svg>
        </button>

        <div
          className={styles.track}
          style={{ "--played": Math.min(1, time / DURATION) } as CSSProperties}
        >
          <input
            type="range"
            min={0}
            max={DURATION}
            step={0.1}
            value={Math.min(time, DURATION)}
            onChange={(e) => seek(Number(e.target.value))}
            aria-label="Stelle im Song"
            aria-valuetext={`${clock(time)} von ${clock(DURATION)}`}
          />
        </div>

        <span className={styles.time}>{clock(time > 0 ? time : DURATION)}</span>
        {failed && (
          <p className={styles.error} role="alert">
            Der Song konnte nicht geladen werden. Bitte nochmals tippen.
          </p>
        )}
      </div>

      <audio
        ref={audioRef}
        src={SONG}
        preload="auto"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false)
          seek(0)
        }}
      />
    </main>
  )
}
