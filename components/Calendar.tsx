"use client";

import { useEffect, useState, useRef } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/lib/database.types';
import EventPopup from './EventPopup';
import EventDetailsPopup from './EventDetailsPopup';
import EventEditPopup from './EventEditPopup';

type Label = Tables<'labels'>;

interface Event {
  id: string;
  title: string;
  description?: string;
  start_at: string;
  end_at?: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  label_id?: string | null;
  label?: Label | null;
}

export default function Calendar() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isPopupOpen, setIsPopupOpen] = useState(false);
  const [selectedDateRange, setSelectedDateRange] = useState<{ start: string; end: string } | null>(null);
  const [popupPosition, setPopupPosition] = useState<{ x: number; y: number } | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [activeEvent, setActiveEvent] = useState<Event | null>(null);
  const calendarRef = useRef<any>(null);

  function hexToRgb(hex: string) {
    const sanitized = hex.replace('#', '');
    const bigint = parseInt(sanitized.length === 3 ? sanitized.split('').map(c=>c+c).join('') : sanitized, 16);
    return {
      r: (bigint >> 16) & 255,
      g: (bigint >> 8) & 255,
      b: bigint & 255,
    };
  }

  function isColorDark(hex: string) {
    try {
      const { r, g, b } = hexToRgb(hex);
      // Perceived luminance
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      return luminance < 0.6; // threshold tuned for UI
    } catch (e) {
      return true;
    }
  }

  useEffect(() => {
    fetchEvents();
  }, []);

  useEffect(() => {
    function onEventsUpdated() {
      // Force refetch of fresh events when other components signal updates
      (async () => {
        try {
          const { data: { session } } = await supabase.auth.getSession();
          if (session) {
            await fetchFreshEvents(session.access_token);
            setLoading(false);
          }
        } catch (err) {
          console.error('Failed to refresh events on external update', err);
        }
      })();
    }

    window.addEventListener('calendar:events-updated', onEventsUpdated);
    return () => window.removeEventListener('calendar:events-updated', onEventsUpdated);
  }, []);

  const fetchEvents = async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session) {
        setError('Not authenticated');
        setLoading(false);
        return;
      }
      const cachedEvents = localStorage.getItem('calendar-events');
      const lastFetch = localStorage.getItem('calendar-events-timestamp');
      const now = Date.now();
      if (cachedEvents && lastFetch && (now - parseInt(lastFetch)) < 5 * 60 * 1000) {
        setEvents(JSON.parse(cachedEvents));
        setLoading(false);
        fetchFreshEvents(session.access_token);
        return;
      }
      await fetchFreshEvents(session.access_token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch events');
    } finally {
      setLoading(false);
    }
  };

  const fetchFreshEvents = async (accessToken: string) => {
    const response = await fetch('/api/events', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch events: ${response.statusText}`);
    }
    const data = await response.json();
    // Normalize: API returns joined label under data.labels
    const normalized = data.map((e: any) => ({
      ...e,
      label_id: e.label_id ?? e.labels?.id ?? null,
      label: e.labels ?? null,
    }));
    setEvents(normalized);
    localStorage.setItem('calendar-events', JSON.stringify(normalized));
    localStorage.setItem('calendar-events-timestamp', Date.now().toString());
  };

  const handleDateSelect = (selectInfo: any) => {
    const isProgrammatic = !selectInfo.jsEvent;
    const target = (selectInfo.jsEvent?.target as HTMLElement) ?? null;
    const rect = target?.getBoundingClientRect();
    const position = rect
      ? { x: rect.left + rect.width, y: rect.top }
      : null;
    setSelectedDateRange({
      start: selectInfo.startStr,
      end: selectInfo.endStr,
    });
    if (!isProgrammatic && position) {
      setPopupPosition(position);
    }
    if (!isProgrammatic) {
      setIsPopupOpen(true);
    }
    // Don't unselect - keep the selection visible
  };

  const handleEventClick = (clickInfo: any) => {
    const target = (clickInfo.jsEvent?.target as HTMLElement) ?? null;
    const rect = target?.getBoundingClientRect();
    const position = rect
      ? { x: rect.left + rect.width, y: rect.top }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const fcEvent = clickInfo.event;
    // Prefer the canonical event object from our local `events` state, which includes joined `label`.
    const stored = events.find((e) => e.id === fcEvent.id);
    if (stored) {
      setActiveEvent(stored);
    } else {
      const evt: Event = {
        id: fcEvent.id,
        title: fcEvent.title,
        description: fcEvent.extendedProps?.description,
        start_at: fcEvent.start?.toISOString() ?? new Date().toISOString(),
        end_at: fcEvent.end?.toISOString() ?? new Date().toISOString(),
        created_at: '',
        updated_at: '',
        user_id: '',
        label_id: fcEvent.extendedProps?.label_id ?? null,
        label: fcEvent.extendedProps?.label ?? null,
      };
      setActiveEvent(evt);
    }
    setPopupPosition(position);
    setDetailsOpen(true);
  };

  const updateSelection = (start: string, end: string) => {
    if (!calendarRef.current) return;
    const calendarApi = calendarRef.current.getApi();
    const startDate = new Date(start);
    const endDate = new Date(end);
    calendarApi.select(startDate, endDate);
  };

  const createEvent = async (eventData: { title: string; start_at: string; end_at: string; description?: string; label_id?: string }) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        return;
      }
      const tempEvent: Event = {
        id: `temp-${Date.now()}`,
        title: eventData.title,
        description: eventData.description,
        start_at: eventData.start_at,
        end_at: eventData.end_at,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        user_id: session.user.id,
        label_id: eventData.label_id ?? null,
      };
      setEvents(prev => [...prev, tempEvent]);
      const response = await fetch('/api/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(eventData),
      });
      if (!response.ok) {
        setEvents(prev => prev.filter(e => e.id !== tempEvent.id));
        throw new Error(`Failed to create event: ${response.statusText}`);
      }
      const createdEvent = await response.json();
      const normalized = { ...createdEvent, label_id: createdEvent.label_id ?? createdEvent.labels?.id ?? null, label: createdEvent.labels ?? null };
      setEvents(prev => {
        const updated = prev.map(e => e.id === tempEvent.id ? normalized : e);
        localStorage.setItem('calendar-events', JSON.stringify(updated));
        return updated;
      });

      // Ensure local state reflects canonical server data (including joined label)
      try {
        await fetchFreshEvents(session.access_token);
      } catch (err) {
        // If refresh fails, keep optimistic state but log for debugging
        console.error('Failed to refresh events after create:', err);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event');
      throw err;
    }
  };

  const deleteEvent = async (eventId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Not authenticated');
        return;
      }
      const eventToDelete = events.find(e => e.id === eventId);
      setEvents(prev => {
        const updated = prev.filter(e => e.id !== eventId);
        localStorage.setItem('calendar-events', JSON.stringify(updated));
        return updated;
      });
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
        },
      });
      if (!response.ok) {
        if (eventToDelete) {
          setEvents(prev => [...prev, eventToDelete]);
        }
        throw new Error(`Failed to delete event: ${response.statusText}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    }
  };

  const calendarEvents = events.map(event => {
    // Use label color when present; otherwise default to gray for "No label"
    const bg = event.label?.color_hex ?? '#9ca3af';
    const textColor = isColorDark(bg) ? '#ffffff' : '#111827';
    return {
      id: event.id,
      title: event.title,
      start: event.start_at,
      end: event.end_at,
      description: event.description,
      label_id: event.label_id ?? null,
      label: event.label ?? null,
      backgroundColor: bg,
      borderColor: bg,
      textColor,
    };
  });

  if (loading) {
    return (
      <div className="relative h-full">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          headerToolbar={{
            left: 'prev,next today',
            center: 'title',
            right: 'dayGridMonth,timeGridWeek,timeGridDay'
          }}
          initialView="dayGridMonth"
          nowIndicator={true}
          editable={true}
          selectable={true}
          selectMirror={true}
          dayMaxEvents={true}
          weekends={true}
          events={[]}
          height="100%"
          unselectAuto={false}
          unselectCancel=".event-popup, .event-popup *"
          scrollTime="08:00:00"
          slotMinTime="00:00:00"
          slotMaxTime="24:00:00"
          allDaySlot={false}
          slotDuration="00:30:00"
          slotLabelInterval="01:00"
          expandRows={true}
          stickyHeaderDates={true}
          stickyFooterScrollbar={true}
        />
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
          <div className="flex items-center space-x-2">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
            <span className="text-gray-600">Loading events...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-red-600">Error: {error}</div>
      </div>
    );
  }

  return (
    <div className="relative h-full">
      <FullCalendar
        ref={calendarRef}
        plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
        headerToolbar={{
          left: 'prev,next today',
          center: 'title',
          right: 'dayGridMonth,timeGridWeek,timeGridDay'
        }}
        initialView="dayGridMonth"
        nowIndicator={true}
        editable={true}
        selectable={true}
        selectMirror={true}
        dayMaxEvents={true}
        weekends={true}
        events={calendarEvents}
        select={handleDateSelect}
        eventClick={handleEventClick}
        height="100%"
        unselectAuto={false}
          unselectCancel=".event-popup, .event-popup *"
        scrollTime="08:00:00"
        slotMinTime="00:00:00"
        slotMaxTime="24:00:00"
        allDaySlot={false}
        slotDuration="00:30:00"
        slotLabelInterval="01:00"
        expandRows={true}
        stickyHeaderDates={true}
        stickyFooterScrollbar={true}
      />
      {/* Custom Event Popup */}
      {selectedDateRange && (
        <EventPopup
          isOpen={isPopupOpen}
          onClose={() => {
            setIsPopupOpen(false);
            setSelectedDateRange(null);
            setPopupPosition(null);
            if (calendarRef.current) {
              calendarRef.current.getApi().unselect();
            }
          }}
          onSave={createEvent}
          startDate={selectedDateRange.start}
          endDate={selectedDateRange.end}
          position={popupPosition}
          onTimeChange={updateSelection}
        />
      )}

      {/* Event Details Popup */}
      {detailsOpen && activeEvent && popupPosition && (
        <EventDetailsPopup
          isOpen={detailsOpen}
          onClose={() => {
            setDetailsOpen(false);
            setActiveEvent(null);
          }}
          onEdit={() => {
            setDetailsOpen(false);
            setEditOpen(true);
          }}
          onDelete={() => {
            setDetailsOpen(false);
            deleteEvent(activeEvent.id);
            setActiveEvent(null);
          }}
          position={popupPosition}
          event={{
            id: activeEvent.id,
            title: activeEvent.title,
            description: activeEvent.description,
            start_at: activeEvent.start_at,
            end_at: activeEvent.end_at,
            label_id: activeEvent.label_id ?? null,
            label: activeEvent.label ?? null,
          }}
        />
      )}

      {/* Event Edit Popup */}
      {editOpen && activeEvent && popupPosition && (
        <EventEditPopup
          isOpen={editOpen}
          onClose={() => {
            // Cancel: close without persisting; event list stays as-is
            setEditOpen(false);
            setActiveEvent(null);
          }}
          onSave={async (updates) => {
            const { data: { session } } = await supabase.auth.getSession();
            if (!session) {
              setError('Not authenticated');
              return;
            }
            const response = await fetch(`/api/events/${activeEvent.id}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${session.access_token}`,
              },
              body: JSON.stringify(updates),
            });
            if (!response.ok) {
              throw new Error(`Failed to update event: ${response.statusText}`);
            }
            const updated = await response.json();
            setEvents(prev => {
              const next = prev.map(e => e.id === activeEvent.id ? updated : e);
              localStorage.setItem('calendar-events', JSON.stringify(next));
              localStorage.setItem('calendar-events-timestamp', Date.now().toString());
              return next;
            });
            // Ensure UI reflects persisted data
            await fetchFreshEvents(session.access_token);
            // Clear any selection and transient UI state after saving
            const api = calendarRef.current?.getApi();
            api?.unselect();
            setIsPopupOpen(false);
            setDetailsOpen(false);
            setSelectedDateRange(null);
            setPopupPosition(null);
            setEditOpen(false);
            setActiveEvent(null);
          }}
          position={popupPosition}
          initial={{
            id: activeEvent.id,
            title: activeEvent.title,
            description: activeEvent.description,
            start_at: activeEvent.start_at,
            end_at: activeEvent.end_at,
            label_id: activeEvent.label_id ?? null,
          }}
        />
      )}
    </div>
  );
} 