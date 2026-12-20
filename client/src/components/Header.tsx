import { useEffect, useState } from 'react';
import { formatDate, formatTime } from '../format';
import { refresh, useStatus } from '../socket';
import './Header.css';

const statusText = {
  connecting: 'Connecting',
  live: 'Live',
  offline: 'Offline',
};

export function Header() {
  const status = useStatus();

  return (
    <header className="header">
      <Logo />
      <h1>Market Watch</h1>
      <span className={`status ${status}`} role="status">
        {statusText[status]}
      </span>
      <span className="divider" />
      <Clock />
      <button className="refresh" onClick={refresh} aria-label="Refresh prices">
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path d="M20.5 12a8.5 8.5 0 1 1-2.6-6.1L20.5 8.4" />
          <path d="M20.5 3v5.4h-5.4" />
        </svg>
      </button>
    </header>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <time className="clock">
      <span className="date">{formatDate(now)}</span>
      {formatTime(now)}
    </time>
  );
}

function Logo() {
  return (
    <svg className="logo" viewBox="0 0 33 33" aria-hidden="true">
      <rect x="1" y="23" width="6" height="9" rx="1" />
      <rect x="9" y="19" width="6" height="13" rx="1" />
      <rect x="17" y="15" width="6" height="17" rx="1" />
      <rect x="25" y="11" width="6" height="21" rx="1" />
      <path d="M2 17 11 10l5 3L28 3M22 2.5h6.5V9" />
    </svg>
  );
}
