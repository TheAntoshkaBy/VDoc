import React, { useRef, useState, useEffect } from 'react';
import { Room, RoomEvent, Track } from 'livekit-client';

const API_BASE = process.env.REACT_APP_API_BASE || '';
const AVATAR_ID = 'Thaddeus_ProfessionalLook2_public'; // ваш avatar_id из /v1/avatars

export default function App() {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const roomRef = useRef(null);
  const [session, setSession] = useState(null); // { session_id, access_token, url, ... }
  const [text, setText] = useState('Hello! This is a minimal test.');
  const [status, setStatus] = useState('');
  const [logs, setLogs] = useState([]);

  const log = (...a) =>
      setLogs((p) =>
          [...p, a.map(x => (typeof x === 'object' ? JSON.stringify(x) : String(x))).join(' ')].slice(-200)
      );

  async function newAndStart() {
    setStatus('creating session…'); log('NEW…');

    const sessionCreationResponse = await fetch(`${API_BASE}/api/heygen/session/new`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatarId: AVATAR_ID, quality: 'medium' })
    });
    const sessionCreationResponseInText = await sessionCreationResponse.text();
    log('Session Creation Response', sessionCreationResponseInText);
    if (!sessionCreationResponse.ok) throw new Error(sessionCreationResponseInText);
    const sessionCreationResponseInJson = JSON.parse(sessionCreationResponseInText);
    const sessionCreationData = sessionCreationResponseInJson?.data ?? sessionCreationResponseInJson;
    const sessionId = sessionCreationData?.session_id;
    let liveKitUrl = sessionCreationData?.url;
    const liveKitToken = sessionCreationData?.access_token;
    if (liveKitUrl && !/^wss?:\/\//i.test(liveKitUrl) && !/^https?:\/\//i.test(liveKitUrl)) liveKitUrl = 'wss://' + liveKitUrl;
    log('parsed new →', { sessionId, lkUrl: liveKitUrl, hasToken: !!liveKitToken });
    if (!sessionId || !liveKitUrl || !liveKitToken) throw new Error('streaming.new: missing session_id/url/access_token');

    setStatus('starting stream…'); log('START…');

    const sessionStartResponse = await fetch(`${API_BASE}/api/heygen/session/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId })
    });
    const sessionStartResponseInText = await sessionStartResponse.text();
    log('start resp', sessionStartResponseInText);
    if (!sessionStartResponse.ok) throw new Error(sessionStartResponseInText);

    // 3) LiveKit connect
    const room = new Room();

    const attachTrack = (track) => {
          if (!track) return;
          if (track.kind === Track.Kind.Video && videoRef.current) {
            // RemoteVideoTrack
            try { track.attach(videoRef.current); } catch (e) { log('attach video err', e?.message||e); }
          }
          if (track.kind === Track.Kind.Audio && audioRef.current) {
            // RemoteAudioTrack — вешаем на <audio>
            try { track.attach(audioRef.current); } catch (e) { log('attach audio err', e?.message||e); }
          }
        };

    room.on(RoomEvent.TrackSubscribed, (track) => attachTrack(track));
    room.on(RoomEvent.ConnectionStateChanged, (state) => log('LK state', state));

    await room.connect(liveKitUrl, liveKitToken);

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
    setSession({ session_id: sessionId, url: liveKitUrl, access_token: liveKitToken });
    setStatus('ready'); log('connected');
    return { session_id: sessionId, url: liveKitUrl, access_token: liveKitToken };
  }

  async function speak() {
    try {
      const s = session?.session_id ? session : await newAndStart();
      setStatus('speaking…'); log('TASK…', text);
    try {
      await roomRef.current?.startAudio();
    } catch (e)
    {
      log('startAudio err', e?.message||e);
    }

      if (audioRef.current) {
        audioRef.current.muted = false;
        await audioRef.current.play().catch(()=>{});
      }
      const playVideoAndSoundResponse = await fetch(`${API_BASE}/api/heygen/session/task`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: s.session_id, text, taskType: 'repeat' })
      });
      const t = await playVideoAndSoundResponse.text(); log('task resp', t);
      if (!playVideoAndSoundResponse.ok) throw new Error(t);

      setStatus('ready');
    } catch (e) {
      log('ERR', e?.message || e);
      setStatus('error');
    }
  }

  async function startSession() {
    const currentSession = session?.session_id ? session : await newAndStart();
  }

  async function stopSession() {
    const currentSession = session?.session_id ? session : null;
    if(currentSession !== null) {
      const sessionId = currentSession.session_id ? currentSession.session_id : null;
      const sessionStopResponse = await fetch(`${API_BASE}/api/heygen/session/stop`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId })
      });
      log('stop resp', sessionStopResponse);
      setSession(null);
    }
  }
  // Чистка при размонтировании
  useEffect(() => {
    return () => {
      try { roomRef.current?.disconnect?.(); } catch {}
      roomRef.current = null;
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
        <audio ref={audioRef} autoPlay controls style={{ display:'none' }} />
        <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
          <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              style={{ flex: 1, padding: 8 }}
              placeholder="Type text to speak…"
          />
          <button onClick={speak}>Speak</button>
          <button onClick={startSession}>Start Session</button>
          <button onClick={stopSession}>Finish Session</button>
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