'use client';

import { useEffect, useState } from 'react';

// Minimal timezone list; in a real app you'd use a comprehensive list or a library
const TIMEZONES = [
  'UTC',
  'America/Los_Angeles',
  'America/Denver',
  'America/Chicago',
  'America/New_York',
  'Europe/London',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
];

export default function TimezoneSelector({ value, onChange }: { value?: string; onChange?: (tz: string) => void }) {
  const [tz, setTz] = useState(value ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC');

  useEffect(() => {
    setTz(value ?? Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC');
  }, [value]);

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setTz(e.target.value);
    onChange?.(e.target.value);
  }

  return (
    <select value={tz} onChange={handleChange} className="mt-1 block w-full rounded-md border-gray-200 shadow-sm">
      {TIMEZONES.map(t => (
        <option key={t} value={t}>{t}</option>
      ))}
    </select>
  );
}



