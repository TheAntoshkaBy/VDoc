import StreamingAvatar, { StreamingEvents, AvatarQuality, TaskType, TaskMode }
  from 'https://cdn.skypack.dev/@heygen/streaming-avatar';

let avatar;

async function startOnce() {
  if (avatar) return avatar;
  const r = await fetch('http://localhost:8080/api/heygen/token', { method: 'POST' });
  const { data } = await r.json();
  avatar = new StreamingAvatar({ token: data.token });

  const video = document.getElementById('v');
  avatar.on(StreamingEvents.STREAM_READY, (e) => { video.srcObject = e.stream; });

  await avatar.createStartAvatar({
    quality: AvatarQuality.Low,
    avatarName: 'your_avatar_id_or_name',
    voice: { voiceId: 'your_voice_id' },
  });
  return avatar;
}

document.getElementById('btn').onclick = async () => {
  const a = await startOnce();
  await a.speak({
    text: 'Привет! Это живая речь без рендеринга mp4.',
    task_type: TaskType.REPEAT,
    taskMode: TaskMode.SYNC
  });
};