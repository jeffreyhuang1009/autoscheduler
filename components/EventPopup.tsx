'use client';

import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';

type Label = Tables<'labels'>;

interface EventPopupProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (eventData: { title: string; start_at: string; end_at: string; description?: string; label_id?: string }) => void;
  startDate: string;
  endDate: string;
  position: { x: number; y: number } | null;
  onTimeChange?: (start: string, end: string) => void;
}

export default function EventPopup({ isOpen, onClose, onSave, startDate, endDate, position, onTimeChange }: EventPopupProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [start_at, setStartAt] = useState(startDate);
  const [end_at, setEndAt] = useState(endDate);
  const [isLoading, setIsLoading] = useState(false);
  const [labels, setLabels] = useState<Label[]>([]);
  const [labelId, setLabelId] = useState<string | null>(null);
  const [labelMenuOpen, setLabelMenuOpen] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const [resolvedPosition, setResolvedPosition] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStartAt(startDate);
      setEndAt(endDate);
      setTitle('');
      setDescription('');
      setLabelId(null);
    }
  }, [isOpen, startDate, endDate]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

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

  const handleSave = async () => {
    if (!title.trim()) return;
    
    setIsLoading(true);
    try {
      // Convert local datetime strings to ISO strings with timezone
      const startDate = new Date(start_at);
      const endDate = new Date(end_at);
      
      await onSave({
        title: title.trim(),
        start_at: startDate.toISOString(),
        end_at: endDate.toISOString(),
        description: description.trim() || undefined,
        label_id: labelId || undefined,
      });
      onClose();
    } catch (error) {
      console.error('Failed to save event:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen || !position) return null;

  // Calculate position to keep popup within viewport
  const getPopupPosition = (basePosition: { x: number; y: number }) => {
    const popupWidth = 320; // Approximate popup width
    const popupHeight = 400; // Approximate popup height
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    
    let x = basePosition.x;
    let y = basePosition.y;
    
    // Adjust horizontal position if popup would go off-screen
    if (x + popupWidth > viewportWidth) {
      x = position.x - popupWidth;
    }
    
    // Adjust vertical position if popup would go off-screen
    if (y + popupHeight > viewportHeight) {
      y = position.y - popupHeight;
    }
    
    // Ensure popup doesn't go off the left or top
    x = Math.max(10, x);
    y = Math.max(10, y);
    
    return { x, y };
  };

  useEffect(() => {
    if (isOpen) {
      // Resolve only once per open; if position not yet provided, keep previous
      setResolvedPosition(prev => {
        if (prev) return prev;
        if (position) return getPopupPosition(position);
        return prev;
      });
    } else {
      // Reset when closed
      setResolvedPosition(null);
    }
  }, [isOpen, position]);

  return (
    <div
      ref={popupRef}
      className="event-popup fixed z-50 bg-white rounded-lg shadow-lg border border-gray-200 min-w-80 will-change-auto"
      style={{
        left: `${(resolvedPosition?.x ?? position.x)}px`,
        top: `${(resolvedPosition?.y ?? position.y)}px`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-gray-200">
        <h3 className="text-sm font-medium text-gray-900">Add Event</h3>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Form */}
      <div className="p-3 space-y-3">
        {/* Title */}
        <div>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add title"
            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
            autoFocus
          />
        </div>

        {/* Date/Time */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Start
            </label>
            <input
              type="datetime-local"
              value={start_at.slice(0, 16)}
               onChange={(e) => {
                const newStart = e.target.value;
                setStartAt(newStart);
                if (onTimeChange) {
                  // convert local datetime to ISO to match FullCalendar expectations
                  const isoStart = new Date(newStart).toISOString();
                  const isoEnd = new Date(end_at).toISOString();
                  onTimeChange(isoStart, isoEnd);
                }
              }}
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              End
            </label>
            <input
              type="datetime-local"
              value={end_at.slice(0, 16)}
               onChange={(e) => {
                const newEnd = e.target.value;
                setEndAt(newEnd);
                if (onTimeChange) {
                  const isoStart = new Date(start_at).toISOString();
                  const isoEnd = new Date(newEnd).toISOString();
                  onTimeChange(isoStart, isoEnd);
                }
              }}
              className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add description"
            rows={2}
            className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Label selector */}
        <div>
          <label className="block text-xs font-medium text-gray-700 mb-1">Label</label>
          <div className="relative">
            <button
              type="button"
              onClick={() => setLabelMenuOpen((v) => !v)}
              className="w-full flex items-center gap-2 px-2 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50"
            >
              <span
                className="inline-block w-3 h-3 rounded-full border border-gray-300"
                style={{ backgroundColor: labels.find((l) => l.id === labelId)?.color_hex || '#e5e7eb' }}
              />
              <span className="truncate">{labels.find((l) => l.id === labelId)?.name || 'No label'}</span>
            </button>
            {labelMenuOpen && (
              <div className="absolute z-10 mt-1 w-full bg-white border border-gray-200 rounded shadow">
                <div className="max-h-48 overflow-auto">
                  <button
                    className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-gray-50"
                    onClick={() => { setLabelId(null); setLabelMenuOpen(false); }}
                  >
                    <span className="inline-block w-3 h-3 rounded-full border border-gray-300 bg-gray-200" />
                    No label
                  </button>
                  {labels.map((l) => (
                    <button
                      key={l.id}
                      className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs hover:bg-gray-50"
                      onClick={() => { setLabelId(l.id); setLabelMenuOpen(false); }}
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

      {/* Actions */}
      <div className="flex items-center justify-end gap-2 p-3 border-t border-gray-200">
        <button
          onClick={onClose}
          className="px-3 py-1 text-xs text-gray-700 bg-gray-100 hover:bg-gray-200 rounded transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          disabled={!title.trim() || isLoading}
          className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Saving...' : 'Save'}
        </button>
      </div>
    </div>
  );
} 