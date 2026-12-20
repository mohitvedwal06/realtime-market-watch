import { useEffect, useState } from 'react';
import { formatDate, formatTime } from '../format';
import { refresh, useStatus } from '../socket';

const statuses = {
  connecting: { text: 'Connecting', color: 'bg-divider' },
  live: { text: 'Live', color: 'bg-live' },
  offline: { text: 'Offline', color: 'bg-down' },
};

export function Header() {
  const { text, color } = statuses[useStatus()];

  return (
    <header className="flex h-[52px] items-center rounded-t-xl bg-header px-3.5 text-[12px] text-header-date sm:h-[59px] sm:pr-[21px] sm:pl-[23px]">
      <Logo />
      <h1 className="mr-auto ml-2.5 text-[18px] font-medium text-header-title sm:ml-[26px] sm:text-[22px]">
        Market Watch
      </h1>
      <span
        className="flex items-center gap-[9px] text-header-title"
        role="status"
      >
        <span className={`size-[9px] rounded-full ${color}`} />
        {text}
      </span>
      <span className="mx-2 h-3 w-px bg-divider sm:mx-[13px]" />
      <Clock />
      <button
        className="-mr-2.5 ml-0.5 grid size-10 place-items-center rounded-lg text-header-title sm:ml-3"
        onClick={refresh}
        aria-label="Refresh prices"
      >
        <svg
          className="fill-none stroke-current stroke-[2.2]"
          strokeLinecap="round"
          strokeLinejoin="round"
          viewBox="0 0 24 24"
          width="20"
          height="20"
          aria-hidden="true"
        >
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
    <time className="tabular-nums">
      <span className="mr-2 hidden sm:inline">{formatDate(now)}</span>
      {formatTime(now)}
    </time>
  );
}

function Logo() {
  return (
    <svg
      className="size-[26px] fill-brand sm:size-[33px]"
      viewBox="0 0 33 33"
      aria-hidden="true"
    >
      <rect x="1" y="25" width="6" height="7" rx="1" />
      <rect x="9" y="22" width="6" height="10" rx="1" />
      <rect x="17" y="19" width="6" height="13" rx="1" />
      <rect x="25" y="14" width="6" height="18" rx="1" />
      <path
        className="fill-none stroke-brand stroke-[2.5]"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m2 17 9-8 5 4L28 3M22 2.5h6.5V9"
      />
    </svg>
  );
}
