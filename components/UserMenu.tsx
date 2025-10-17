'use client';

import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { User } from '@supabase/supabase-js';
import SettingsModal from './SettingsModal';

export default function UserMenu() {
  const [user, setUser] = useState<User | null>(null);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    window.addEventListener('click', onClick);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener('click', onClick);
    };
  }, []);

  async function handleSignOut() {
    await supabase.auth.signOut();
    setOpen(false);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-700"
        aria-haspopup="true"
        aria-expanded={open}
      >
        {user?.email ? user.email.charAt(0).toUpperCase() : 'U'}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-white border rounded-md shadow-lg z-50">
          <div className="px-4 py-2 text-sm text-gray-700">{user?.email}</div>
          <div className="border-t" />
          <button onClick={() => { setOpen(false); /* placeholder for username action */ }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Username</button>
          <button onClick={() => { setOpen(false); window.dispatchEvent(new Event('open:settings')); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Settings</button>
          <div className="border-t" />
          <button onClick={handleSignOut} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">Sign out</button>
        </div>
      )}

      <SettingsModal />
    </div>
  );
}


