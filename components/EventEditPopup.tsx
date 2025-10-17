'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Check } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

type Label = Tables<'labels'>;

export interface EditableEvent {
  id: string;
  title: string;
  description?: string | null;
  start_at: string; // ISO
  end_at?: string | null; // ISO
  label_id?: string | null;
}

interface EventEditPopupProps {
  isOpen: boolean;
  onClose: () => void; // cancel
  onSave: (updates: { title: string; description?: string; start_at: string; end_at: string; label_id?: string }) => Promise<void> | void;
  onLiveChange?: (updates: { title: string; start_at: string; end_at: string }) => void;
  position: { x: number; y: number };
  initial: EditableEvent;
}

function toLocalInputValue(iso: string): string {
  // yyyy-MM-ddTHH:mm for input[type=datetime-local]
  const d = new Date(iso);
  const pad = (n: number) => `${n}`.padStart(2, '0');
  const yyyy = d.getFullYear();
  const mm = pad(d.getMonth() + 1);
  const dd = pad(d.getDate());
  const hh = pad(d.getHours());
  const mi = pad(d.getMinutes());
  return `${yyyy}-${mm}-${dd}T${hh}:${mi}`;
}

export default function EventEditPopup({ isOpen, onClose, onSave, onLiveChange, position, initial }: EventEditPopupProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [title, setTitle] = useState(initial.title);
  const [description, setDescription] = useState(initial.description ?? '');
  const [startLocal, setStartLocal] = useState(toLocalInputValue(initial.start_at));
  const [endLocal, setEndLocal] = useState(toLocalInputValue(initial.end_at ?? initial.start_at));
  // Removed strict touched gating so Save is always clickable
  const [saving, setSaving] = useState(false);
  const [labels, setLabels] = useState<Label[]>([]);
  const [labelId, setLabelId] = useState<string | null>(initial.label_id ?? null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [isOpen, onClose]);

  useEffect(() => {
    // Reset when initial changes (new event)
    if (!isOpen) return;
    setTitle(initial.title);
    setDescription(initial.description ?? '');
    setStartLocal(toLocalInputValue(initial.start_at));
    setEndLocal(toLocalInputValue(initial.end_at ?? initial.start_at));
    setLabelId(initial.label_id ?? null);
  }, [isOpen, initial]);

  const emitLive = (nextStartLocal: string, nextEndLocal: string, nextTitle?: string) => {
    if (!onLiveChange) return;
    const startIso = new Date(nextStartLocal).toISOString();
    const endIso = new Date(nextEndLocal).toISOString();
    onLiveChange({ title: nextTitle ?? title, start_at: startIso, end_at: endIso });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description: description.trim() || undefined,
        start_at: new Date(startLocal).toISOString(),
        end_at: new Date(endLocal).toISOString(),
        label_id: labelId ?? undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  useEffect(() => {
    async function fetchLabels() {
      if (!isOpen) return;
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;
      if (!token) {
        setLabels([]);
        return;
      }
      const res = await fetch('/api/labels', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const data: Label[] = await res.json();
        setLabels(data);
      }
    }
    fetchLabels();
  }, [isOpen]);

  return (
    <div
      ref={ref}
      className="event-popup fixed z-50 bg-white rounded-lg shadow-lg border border-gray-200 min-w-80"
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
    >
      <div className="flex items-center justify-between p-3 border-b border-gray-200">
        <h3 className="text-sm font-medium text-gray-900">Edit Event</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 space-y-3">
        <div>
          <input
            className="w-full px-2 py-1 text-sm border border-gray-300 rounded"
            placeholder="Title"
            value={title}
            onChange={(e) => { setTitle(e.target.value); }}
          />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs text-gray-600 mb-1">Start</label>
            <input
              type="datetime-local"
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
              value={startLocal}
              onChange={(e) => { setStartLocal(e.target.value); }}
            />
          </div>
          <div>
            <label className="block text-xs text-gray-600 mb-1">End</label>
            <input
              type="datetime-local"
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
              value={endLocal}
              onChange={(e) => { setEndLocal(e.target.value); }}
            />
          </div>
        </div>
        <div>
          <label className="block text-xs text-gray-600 mb-1">Description</label>
          <textarea
            className="w-full px-2 py-1 text-xs border border-gray-300 rounded"
            rows={3}
            placeholder="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {/* Label selector */}
        <div>
          <label className="block text-xs text-gray-600 mb-1">Label</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              className="w-full flex items-center gap-2 px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50"
            >
              <span
                className="inline-block w-3 h-3 rounded-full border border-gray-300"
                style={{ backgroundColor: labels.find((l) => l.id === labelId)?.color_hex || '#e5e7eb' }}
              />
              <span className="truncate">{labels.find((l) => l.id === labelId)?.name || 'No label'}</span>
            </button>
            {menuOpen && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded shadow">
                <div className="max-h-48 overflow-auto">
                  <button
                    className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-gray-50"
                    onClick={() => { setLabelId(null); setMenuOpen(false); }}
                  >
                    <span className="inline-block w-3 h-3 rounded-full border border-gray-300 bg-gray-200" />
                    No label
                  </button>
                  {labels.map((l) => (
                    <button
                      key={l.id}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-gray-50"
                      onClick={() => { setLabelId(l.id); setMenuOpen(false); }}
                    >
                      <span className="inline-block w-3 h-3 rounded-full border border-gray-300" style={{ backgroundColor: l.color_hex || '#e5e7eb' }} />
                      {l.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 p-3 border-t border-gray-200">
        <button onClick={onClose} className="px-3 py-1 text-xs text-gray-700 bg-gray-100 hover:bg-gray-200 rounded">Cancel</button>
        <button onClick={handleSave} disabled={saving} className="inline-flex items-center gap-1 px-3 py-1 text-xs text-white bg-blue-600 hover:bg-blue-700 rounded disabled:opacity-50">
          <Check className="w-3.5 h-3.5" /> Save
        </button>
      </div>
    </div>
  );
}


