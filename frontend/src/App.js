import React, { useState } from 'react';

export default function App() {
  const [status, setStatus] = useState('');

  const handleClick = async () => {
    setStatus('Отправка...');
    try {
      const res = await fetch('/api/click', { method: 'GET' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json') && !ct.includes('text/plain')) {
        throw new Error('Не похоже на ответ бэкенда');
      }
      setStatus('Успех');
      alert('Отправлено!');
    } catch (e) {
      console.error(e);
      setStatus('Ошибка: ' + e.message);
      alert('Ошибка: ' + e.message);
    }
  };

  return (
    <div style={{
      height: '100vh', display: 'flex', alignItems: 'center',
      justifyContent: 'center', fontFamily: 'system-ui'
    }}>
      <div style={{ textAlign: 'center' }}>
        <h1>POC: Кнопка → Backend (GET)</h1>
        <button onClick={handleClick} style={{
          padding: '12px 20px', fontSize: 16, cursor: 'pointer',
          borderRadius: 10, border: '1px solid #ccc'
        }}>Нажать</button>
        <p style={{ marginTop: 12, color: '#555' }}>{status}</p>
      </div>
    </div>
  );
}
