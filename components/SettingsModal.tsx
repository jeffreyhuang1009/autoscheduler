'use client';

import { useEffect, useState } from 'react';
import TimezoneSelector from './TimezoneSelector';

export default function SettingsModal() {
  const [open, setOpen] = useState(false);
  const [section, setSection] = useState<'account_profile'|'calendar_time'|'scheduling_preferences'|'notifications'|'appearance'>('account_profile');

  useEffect(() => {
    function onOpen() {
      setOpen(true);
    }
    function onClose() {
      setOpen(false);
    }
    window.addEventListener('open:settings', onOpen as EventListener);
    window.addEventListener('close:settings', onClose as EventListener);
    return () => {
      window.removeEventListener('open:settings', onOpen as EventListener);
      window.removeEventListener('close:settings', onClose as EventListener);
    };
  }, []);

  if (!open) return null;

  const sections = [
    { key: 'account_profile', label: 'Account & Profile' },
    { key: 'calendar_time', label: 'Calendar & Time' },
    { key: 'scheduling_preferences', label: 'Scheduling Preferences' },
    { key: 'notifications', label: 'Notifications' },
    { key: 'appearance', label: 'Appearance' },
  ] as const;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black opacity-50" onClick={() => setOpen(false)}></div>

      <div className="relative bg-white rounded-lg shadow-lg w-full max-w-4xl p-6 z-10">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold">Settings</h3>
          <button onClick={() => setOpen(false)} className="text-gray-500">Close</button>
        </div>

        <div className="flex space-x-6">
          <aside className="w-48 border-r pr-4">
            <nav className="space-y-1">
              {sections.map(s => (
                <button
                  key={s.key}
                  onClick={() => setSection(s.key)}
                  className={`w-full text-left px-3 py-2 rounded-md ${section === s.key ? 'bg-gray-100 font-medium' : 'text-gray-700 hover:bg-gray-50'}`}
                >
                  {s.label}
                </button>
              ))}
            </nav>
          </aside>

          <section className="flex-1">
            {section === 'account_profile' && (
              <div>
                <h4 className="font-semibold mb-2">Account & Profile</h4>
                <p className="text-sm text-gray-600">Email, display name, avatar, connected accounts, change password (not implemented)</p>
              </div>
            )}

            {section === 'calendar_time' && (
              <div>
                <h4 className="font-semibold mb-2">Calendar & Time</h4>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Timezone</label>
                  <TimezoneSelector />
                </div>
                <p className="text-sm text-gray-600">First day of week, working hours, default calendar view (not implemented)</p>
              </div>
            )}

            {section === 'scheduling_preferences' && (
              <div>
                <h4 className="font-semibold mb-2">Scheduling Preferences</h4>
                <p className="text-sm text-gray-600">Default event duration, auto-scheduling rules, availability windows (not implemented)</p>
              </div>
            )}

            {section === 'notifications' && (
              <div>
                <h4 className="font-semibold mb-2">Notifications</h4>
                <p className="text-sm text-gray-600">Email and in-app notification settings (not implemented)</p>
              </div>
            )}

            {section === 'appearance' && (
              <div>
                <h4 className="font-semibold mb-2">Appearance</h4>
                <p className="text-sm text-gray-600">Theme (light/dark), density, and other UI preferences (not implemented)</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}


