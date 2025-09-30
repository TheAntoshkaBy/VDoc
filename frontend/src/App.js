import React, { useRef, useState, useEffect } from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';

const API_BASE = 'http://localhost:8080';
const AVATAR_ID = 'Thaddeus_ProfessionalLook2_public'; // ваш avatar_id из /v1/avatars

export default function App() {
  const videoRef = useRef(null);
  const roomRef = useRef(null);
  const mediaRef = useRef(null);     // общий MediaStream (видео+аудио)
  const [session, setSession] = useState(null); // { session_id, access_token, url, ... }
  const [text, setText] = useState('Hello! This is a minimal test.');
  const [status, setStatus] = useState('');
  const [logs, setLogs] = useState([]);

  const log = (...a) =>
      setLogs((p) =>
          [...p, a.map(x => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' ')].slice(-200)
      );

  // Подключение LiveKit и старт сессии
  async function newAndStart() {
    setStatus('creating session…'); log('NEW…');

    // 1) streaming.new (v2)
    const r1 = await fetch(`${API_BASE}/api/heygen/session/new`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatarId: AVATAR_ID, quality: 'medium' })
    });
    const t1 = await r1.text(); log('new resp', t1);
    if (!r1.ok) throw new Error(t1);
    const info = JSON.parse(t1); // { session_id, access_token, url, ... }

    // 2) streaming.start
    setStatus('starting stream…'); log('START…');

    const r2 = await fetch(`${API_BASE}/api/heygen/session/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: info.data.session_id })
    });
    const t2 = await r2.text(); log('start resp', t2);
    if (!r2.ok) throw new Error(t2);

    // 3) LiveKit connect
    const room = new Room();
    mediaRef.current = new MediaStream();

    const attachTrack = (track) => {
      if (!track?.mediaStreamTrack) return;
      if (track.kind !== Track.Kind.Video && track.kind !== Track.Kind.Audio) return;
      // собираем общий stream
      mediaRef.current.addTrack(track.mediaStreamTrack);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaRef.current;
        videoRef.current.play?.().catch(() => {});
      }
    };

    room.on(RoomEvent.TrackSubscribed, (track) => attachTrack(track));
    room.on(RoomEvent.ConnectionStateChanged, (state) => log('LK state', state));

    await room.connect(info.data.url, info.data.access_token);

    // на случай, если треки уже опубликованы до подписки
    room.remoteParticipants.forEach((p) => {
      p.trackPublications.forEach((pub) => pub.track && attachTrack(pub.track));
    });

    // для автоплея: оставляем muted=true
    if (videoRef.current) {
      videoRef.current.muted = true;
      await videoRef.current.play().catch(() => {});
    }

    roomRef.current = room;
    setSession(info.data);
    setStatus('ready'); log('connected');
    return info.data;
  }

  // Отправка текста на озвучку
  async function speak() {
    try {
      const s = session?.session_id ? session : await newAndStart();
      setStatus('speaking…'); log('TASK…', text);

      const r = await fetch(`${API_BASE}/api/heygen/session/task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: s.session_id, text, taskType: 'repeat' })
      });
      const t = await r.text(); log('task resp', t);
      if (!r.ok) throw new Error(t);

      setStatus('ready');
    } catch (e) {
      log('ERR', e?.message || e);
      setStatus('error');
    }
  }

  // Чистка при размонтировании
  useEffect(() => {
    return () => {
      try { roomRef.current?.disconnect?.(); } catch {}
      roomRef.current = null;
      mediaRef.current = null;
      setSession(null);
    };
  }, []);

  return (
      <div style={{ padding: 16, fontFamily: 'system-ui, sans-serif' }}>
        <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ width: 720, height: 405, background: '#000', borderRadius: 12 }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={{ flex: 1, padding: 8 }}
              placeholder="Type text to speak…"
          />
          <button onClick={speak}>Speak</button>
        </div>
        <div style={{ marginTop: 6, fontFamily: 'monospace' }}>status: {status}</div>
        <pre
            style={{
              whiteSpace: 'pre-wrap',
              fontSize: 12,
              lineHeight: 1.4,
              marginTop: 12,
              padding: 8,
              border: '1px solid #eee',
              borderRadius: 8,
              maxWidth: 720
            }}
        >
{logs.join('\n')}
      </pre>
      </div>
  );
}