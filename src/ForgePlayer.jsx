import React, { useEffect, useRef, useState } from 'react';
import { Captions, Maximize, Minimize, Pause, Play, Volume2, VolumeX } from 'lucide-react';

const videoSource = '/videos/CARTONmp4.mp4';
const poster = '/videos/CARTONmp4-portada.webp';

function timeLabel(seconds) {
  if (!Number.isFinite(seconds)) return '0:00';
  const whole = Math.floor(seconds);
  return Math.floor(whole / 60) + ':' + String(whole % 60).padStart(2, '0');
}

export default function ForgePlayer() {
  const media = useRef(null);
  const player = useRef(null);
  const playControl = useRef(null);
  const [started, setStarted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [duration, setDuration] = useState(0);
  const [position, setPosition] = useState(0);
  const [captions, setCaptions] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    function update() { setFullscreen(document.fullscreenElement === player.current); }
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);

  useEffect(() => {
    if (started) playControl.current?.focus({ preventScroll: true });
  }, [started]);

  async function togglePlayback() {
    const video = media.current;
    if (!video.paused) {
      video.pause();
      return;
    }
    setMessage('');
    if (!video.getAttribute('src')) {
      video.src = videoSource;
      setStarted(true);
    } else if (video.error) {
      video.load();
    }
    try {
      await video.play();
    } catch (error) {
      if (error?.name !== 'AbortError') setMessage('No se pudo reproducir el anuncio. Vuelve a pulsar Reproducir.');
    }
  }

  function toggleCaptions() {
    const track = media.current.textTracks[0];
    if (!track) return;
    const enabled = track.mode !== 'showing';
    track.mode = enabled ? 'showing' : 'disabled';
    setCaptions(enabled);
  }

  async function toggleFullscreen() {
    const video = media.current;
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (player.current.requestFullscreen) await player.current.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else setMessage('La pantalla completa no está disponible en este navegador.');
    } catch {
      setMessage('No se pudo abrir la pantalla completa.');
    }
  }

  return <div className="forge-player" ref={player}>
    <div className="forge-video-frame">
      {!started && <>
        <img className="forge-poster" src={poster} alt="" width="960" height="540" loading="lazy" decoding="async"/>
        <button type="button" className="forge-play-large" onClick={togglePlayback}><Play size={23} fill="currentColor" aria-hidden="true"/> Reproducir anuncio</button>
      </>}
      <video ref={media} hidden={!started} preload="none" playsInline poster={started ? poster : undefined}
        aria-label="Anuncio de proxies de Acomodando Cartón"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onTimeUpdate={event => setPosition(event.currentTarget.currentTime)}
        onLoadedMetadata={event => setDuration(event.currentTarget.duration)}
        onVolumeChange={event => {
          setMuted(event.currentTarget.muted);
          setVolume(event.currentTarget.volume);
        }}
        onError={() => setMessage('No se pudo cargar el anuncio. Vuelve a pulsar Reproducir.')}>
        {started && <track kind="captions" src="/videos/CARTONmp4-es.vtt" srcLang="es" label="Español"/>}
      </video>
    </div>
    {started && <div className="forge-player-controls" role="group" aria-label="Controles del anuncio">
      <button type="button" className="icon-button" ref={playControl} aria-label={playing ? 'Pausar' : 'Reproducir'} onClick={togglePlayback}>
        {playing ? <Pause size={21} aria-hidden="true"/> : <Play size={21} aria-hidden="true"/>}
      </button>
      <div className="forge-player-time">
        <input type="range" min="0" max={Number.isFinite(duration) ? duration : 0} step=".1" value={position} disabled={!duration}
          aria-label="Posición de reproducción" aria-valuetext={timeLabel(position)}
          onChange={event => { media.current.currentTime = Number(event.currentTarget.value); }}/>
        <span aria-hidden="true">{timeLabel(position)} / {timeLabel(duration)}</span>
      </div>
      <button type="button" className="icon-button" aria-label={muted ? 'Activar sonido' : 'Silenciar'}
        onClick={() => { media.current.muted = !media.current.muted; }}>
        {muted || volume === 0 ? <VolumeX size={20} aria-hidden="true"/> : <Volume2 size={20} aria-hidden="true"/>}
      </button>
      <input className="forge-volume" type="range" min="0" max="1" step=".05" value={muted ? 0 : volume} aria-label="Volumen"
        onChange={event => {
          media.current.volume = Number(event.currentTarget.value);
          media.current.muted = false;
        }}/>
      <button type="button" className="icon-button" aria-label="Subtítulos en español" aria-pressed={captions} onClick={toggleCaptions}>
        <Captions size={20} aria-hidden="true"/>
      </button>
      <button type="button" className="icon-button" aria-label={fullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'} onClick={toggleFullscreen}>
        {fullscreen ? <Minimize size={20} aria-hidden="true"/> : <Maximize size={20} aria-hidden="true"/>}
      </button>
    </div>}
    <p role="status" className={message ? 'forge-player-message' : 'generator-sr-only'}>{message}</p>
  </div>;
}
