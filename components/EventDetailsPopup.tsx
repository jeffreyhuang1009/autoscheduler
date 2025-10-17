'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Pencil, Trash2 } from 'lucide-react';
import type { Tables } from '@/lib/database.types';

type Label = Tables<'labels'>;

export interface CalendarEvent {
  id: string;
  title: string;
  description?: string | null;
  start_at: string; // ISO string
  end_at?: string | null; // ISO string
  label_id?: string | null;
}

interface EventDetailsPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  event: CalendarEvent & { label?: Label | null };
  position: { x: number; y: number };
}

function formatRangeLocal(startIso: string, endIso?: string | null): string {
  const start = new Date(startIso);
  const end = endIso ? new Date(endIso) : null;
  const dateFormatter = new Intl.DateTimeFormat(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric'
  });
  const timeFormatter = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric', minute: '2-digit'
  });
  if (!end) {
    return `${dateFormatter.format(start)} · ${timeFormatter.format(start)}`;
  }
  const sameDay = start.toDateString() === end.toDateString();
  if (sameDay) {
    return `${dateFormatter.format(start)} · ${timeFormatter.format(start)} – ${timeFormatter.format(end)}`;
  }
  return `${dateFormatter.format(start)} ${timeFormatter.format(start)} – ${dateFormatter.format(end)} ${timeFormatter.format(end)}`;
}

export default function EventDetailsPopup({ isOpen, onClose, onEdit, onDelete, event, position }: EventDetailsPopupProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<Label | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handle = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (event.label) setLabel(event.label);
    else setLabel(null);
  }, [event]);

  if (!isOpen) return null;

  return (
    <div
      ref={ref}
      className="event-popup fixed z-50 bg-white rounded-lg shadow-lg border border-gray-200 min-w-80"
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
    >
      <div className="flex items-center justify-between p-3 border-b border-gray-200">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-medium text-gray-900">Event Details</h3>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 space-y-2">
        <div className="text-base font-semibold text-gray-900 break-words">{event.title}</div>
        <div className="text-xs text-gray-600">{formatRangeLocal(event.start_at, event.end_at ?? undefined)}</div>
        {label && (
          <div className="flex items-center gap-2 text-xs text-gray-700">
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-gray-300" style={{ backgroundColor: label.color_hex || '#e5e7eb' }} />
            <span className="truncate">{label.name}</span>
          </div>
        )}
        {!label && event.label_id === null && (
          <div className="flex items-center gap-2 text-xs text-gray-700">
            <span className="inline-block w-2.5 h-2.5 rounded-full border border-gray-300 bg-gray-200" />
            <span className="truncate">No label</span>
          </div>
        )}
        {event.description ? (
          <div className="text-sm text-gray-800 whitespace-pre-wrap">{event.description}</div>
        ) : (
          <div className="text-sm text-gray-400">No description</div>
        )}
      </div>

      <div className="flex items-center justify-between p-3 border-t border-gray-200">
        <div className="flex items-center gap-2">
          <button onClick={onEdit} className="inline-flex items-center gap-1 px-2 py-1 text-xs bg-gray-100 hover:bg-gray-200 rounded">
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
          <button onClick={onDelete} className="inline-flex items-center gap-1 px-2 py-1 text-xs text-white bg-red-600 hover:bg-red-700 rounded">
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
        <button onClick={onClose} className="px-2 py-1 text-xs text-gray-700 bg-gray-100 hover:bg-gray-200 rounded">Close</button>
      </div>
    </div>
  );
}


