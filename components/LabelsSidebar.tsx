"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MoreVertical, Pencil, Plus, Tag, Trash, Folder } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Tables } from "@/lib/database.types";

type Label = Tables<'labels'>;
type Project = Tables<'projects'>;

interface LabelsSidebarProps {
  // Reserved for future wiring; for now we manage local state only
  initialLabels?: Label[];
}

export default function LabelsSidebar({ initialLabels = [] }: LabelsSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [activeTab, setActiveTab] = useState<'labels' | 'projects'>('labels');
  const [isAdding, setIsAdding] = useState(false);
  const [labels, setLabels] = useState<Label[]>(initialLabels);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [projectModalOpen, setProjectModalOpen] = useState(false);
  const [projectModalLoading, setProjectModalLoading] = useState(false);
  const [projectForm, setProjectForm] = useState<{ id?: string; name: string; description: string | null; default_label_id: string | null; scheduling_mode: 'manual' | 'auto' }>({ id: undefined, name: '', description: null, default_label_id: null, scheduling_mode: 'manual' });
  const [projectSaving, setProjectSaving] = useState(false);
  const [projectDeleting, setProjectDeleting] = useState(false);
  const [projectActiveTab, setProjectActiveTab] = useState<'general' | 'events'>('general');
  const [eventForm, setEventForm] = useState<{ title: string; start_at: string; end_at: string; label_id: string | null; description: string | null }>({ title: '', start_at: '', end_at: '', label_id: null, description: null });
  const [eventSaving, setEventSaving] = useState(false);
  const [eventError, setEventError] = useState<string | null>(null);
  const [projectEvents, setProjectEvents] = useState<any[]>([]);
  const [projectEventsLoading, setProjectEventsLoading] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [editingEventDraft, setEditingEventDraft] = useState<any | null>(null);
  const [newLabelName, setNewLabelName] = useState("");
  const [newLabelColor, setNewLabelColor] = useState<string>("#7c3aed");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; name: string; color: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const presetColors = useMemo(
    () => [
      "#ef4444", // red-500
      "#f97316", // orange-500
      "#f59e0b", // amber-500
      "#10b981", // emerald-500
      "#3b82f6", // blue-500
      "#8b5cf6", // violet-500
      "#ec4899", // pink-500
      "#14b8a6", // teal-500
    ],
    []
  );

  function handleAddClick() {
    setIsAdding(true);
    setNewLabelName("");
    setNewLabelColor("#7c3aed");
  }

  function handleCancelAdd() {
    setIsAdding(false);
    setNewLabelName("");
  }

  const fetchLabels = useCallback(async () => {
    try {
      setLoading(true);
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) {
        setLabels([]);
        return;
      }
      const token = sessionData.session.access_token;
      const res = await fetch("/api/labels", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch labels: ${res.statusText}`);
      const data: Label[] = await res.json();
      setLabels(data);
    } catch (err) {
      // Soft-fail: keep current state
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLabels();
  }, [fetchLabels]);

  const fetchProjects = useCallback(async () => {
    try {
      setProjectsLoading(true);
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) {
        setProjects([]);
        return;
      }
      const token = sessionData.session.access_token;
      const res = await fetch('/api/projects', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch projects: ${res.statusText}`);
      const data: Project[] = await res.json();
      setProjects(data);
    } catch (err) {
      console.error(err);
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'projects') fetchProjects();
  }, [activeTab, fetchProjects]);

  async function openProjectModal(projectId: string) {
    try {
      setProjectModalOpen(true);
      setProjectModalLoading(true);
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error('Not authenticated');
      const token = sessionData.session.access_token;

      const res = await fetch(`/api/projects/${projectId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Failed to fetch project: ${res.statusText}`);
      const data = await res.json();
      setProjectForm({ id: data.id, name: data.name || '', description: data.description ?? null, default_label_id: data.default_label_id ?? null, scheduling_mode: (data as any)?.scheduling_mode ?? 'manual' });
      // fetch project events
      fetchProjectEvents(data.id, token);
    } catch (err) {
      console.error(err);
      // close modal on error
      setProjectModalOpen(false);
    } finally {
      setProjectModalLoading(false);
    }
  }

  async function fetchProjectEvents(projectId: string, token?: string) {
    try {
      setProjectEventsLoading(true);
      let authToken = token;
      if (!authToken) {
        const session = await supabase.auth.getSession();
        authToken = session.data?.session?.access_token;
      }
      const res = await fetch(`/api/events?project_id=${projectId}`, {
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
      });
      if (!res.ok) throw new Error(`Failed to fetch events: ${res.statusText}`);
      const data = await res.json();
      // sort by start_at ascending
      data.sort((a: any, b: any) => {
        const ta = a.start_at ? new Date(a.start_at).getTime() : 0;
        const tb = b.start_at ? new Date(b.start_at).getTime() : 0;
        return ta - tb;
      });
      setProjectEvents(data);
    } catch (err) {
      console.error(err);
      setProjectEvents([]);
    } finally {
      setProjectEventsLoading(false);
    }
  }

  function closeProjectModal() {
    setProjectModalOpen(false);
    setProjectForm({ id: undefined, name: '', description: null, default_label_id: null, scheduling_mode: 'manual' });
    setProjectSaving(false);
    setProjectDeleting(false);
  }

  async function handleProjectSave() {
    if (!projectForm.id || projectSaving) return;
    setProjectSaving(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error('Not authenticated');
      const token = sessionData.session.access_token;

      const res = await fetch(`/api/projects/${projectForm.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: projectForm.name, description: projectForm.description, default_label_id: projectForm.default_label_id }),
      });
      if (!res.ok) throw new Error(`Failed to update project: ${res.statusText}`);
      const updated = await res.json();
      // update projects list
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      closeProjectModal();
    } catch (err) {
      console.error(err);
    } finally {
      setProjectSaving(false);
    }
  }

  async function handleProjectDelete() {
    if (!projectForm.id || projectDeleting) return;
    setProjectDeleting(true);
    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error('Not authenticated');
      const token = sessionData.session.access_token;

      const res = await fetch(`/api/projects/${projectForm.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status !== 204) throw new Error(`Failed to delete project: ${res.statusText}`);
      // remove from list
      setProjects((prev) => prev.filter((p) => p.id !== projectForm.id));
      closeProjectModal();
    } catch (err) {
      console.error(err);
    } finally {
      setProjectDeleting(false);
    }
  }

  // Small custom label dropdown to avoid native select flash on open
  function LabelSelect({
    value,
    onChange,
    placeholder = '(none)',
    ariaLabel,
  }: {
    value?: string | null;
    onChange: (v: string | null) => void;
    placeholder?: string;
    ariaLabel?: string;
  }) {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
      function onDocClick(e: MouseEvent) {
        if (!ref.current) return;
        if (e.target instanceof Node && !ref.current.contains(e.target)) setOpen(false);
      }
      document.addEventListener('mousedown', onDocClick);
      return () => document.removeEventListener('mousedown', onDocClick);
    }, []);

    const selected = value ? labels.find((l) => l.id === value) : null;

    return (
      <div className="relative" ref={ref}>
        <button
          type="button"
          aria-label={ariaLabel}
          onClick={() => setOpen((v) => !v)}
          className="w-full text-left px-3 py-2 border border-gray-300 rounded-md bg-white flex items-center justify-between"
        >
          <span className="truncate text-sm">{selected ? selected.name : placeholder}</span>
          <span className="text-gray-500">▾</span>
        </button>

        {open && (
          <ul className="absolute right-0 left-0 mt-1 max-h-56 overflow-auto bg-white border border-gray-200 rounded-md shadow-lg z-30">
            <li
              key="none"
              className="px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              {placeholder}
            </li>
            {labels.map((l) => (
              <li
                key={l.id}
                className="px-3 py-2 text-sm hover:bg-gray-50 cursor-pointer flex items-center gap-2"
                onClick={() => {
                  onChange(l.id);
                  setOpen(false);
                }}
              >
                <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: l.color_hex || '#e5e7eb' }} />
                <span className="truncate">{l.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  async function handleConfirmAdd() {
    if (!newLabelName.trim() || saving) return;
    const optimistic: Label = {
      id: `temp-${Date.now()}`,
      name: newLabelName.trim(),
      color_hex: newLabelColor,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      user_id: "",
    };
    setLabels((prev) => [optimistic, ...prev]);
    setSaving(true);

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error("Not authenticated");
      const token = sessionData.session.access_token;

      const res = await fetch("/api/labels", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: optimistic.name, color_hex: optimistic.color_hex }),
      });
      if (!res.ok) throw new Error(`Failed to create label: ${res.statusText}`);
      const saved: Label = await res.json();
      setLabels((prev) => {
        const withoutTemp = prev.filter((l) => l.id !== optimistic.id);
        return [saved, ...withoutTemp];
      });
      setIsAdding(false);
      setNewLabelName("");
    } catch (err) {
      console.error(err);
      // Revert optimistic add
      setLabels((prev) => prev.filter((l) => l.id !== optimistic.id));
    } finally {
      setSaving(false);
    }
  }

  function closeMenus() {
    setMenuOpenId(null);
  }

  function handleEditStart(label: Label) {
    setEditing({ id: label.id, name: label.name, color: label.color_hex ?? "#7c3aed" });
    closeMenus();
  }

  function handleEditCancel() {
    setEditing(null);
  }

  async function handleEditSave() {
    if (!editing || updatingId || !editing.name.trim()) return;
    const { id, name, color } = editing;
    setUpdatingId(id);

    const previous = labels;
    // Optimistic update
    setLabels((prev) => prev.map((l) => (l.id === id ? { ...l, name: name.trim(), color_hex: color } : l)));

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error("Not authenticated");
      const token = sessionData.session.access_token;

      const res = await fetch(`/api/labels/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: name.trim(), color_hex: color }),
      });
      if (!res.ok) throw new Error(`Failed to update label: ${res.statusText}`);
      const saved: Label = await res.json();
      setLabels((prev) => prev.map((l) => (l.id === id ? saved : l)));
      setEditing(null);
    } catch (err) {
      console.error(err);
      // Revert on failure
      setLabels(previous);
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(label: Label) {
    if (deletingId) return;
    // Optimistically remove
    const toDeleteId = label.id;
    const previous = labels;
    setLabels((prev) => prev.filter((l) => l.id !== toDeleteId));
    setDeletingId(toDeleteId);
    closeMenus();

    // Do not call API for unsaved temp ids
    if (toDeleteId.startsWith("temp-")) {
      setDeletingId(null);
      return;
    }

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !sessionData?.session) throw new Error("Not authenticated");
      const token = sessionData.session.access_token;

      const res = await fetch(`/api/labels/${toDeleteId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok && res.status !== 204) throw new Error(`Failed to delete label: ${res.statusText}`);
    } catch (err) {
      console.error(err);
      // Revert on failure
      setLabels(previous);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div
      className={`
        bg-white border-r border-gray-200 transition-all duration-300 ease-in-out
        ${collapsed ? "w-16" : "w-72"}
        flex flex-col h-full max-h-full
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200">
        {!collapsed && (
          <div className="flex flex-col">
            <h2 className="text-lg font-semibold text-gray-900">Organize</h2>
            <div className="mt-1 flex items-center gap-2">
              <button
                onClick={() => setActiveTab('labels')}
                className={`px-2 py-0.5 text-sm rounded-md ${activeTab === 'labels' ? 'bg-primary-50 text-primary-700 border border-primary-200' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                Labels
              </button>
              <button
                onClick={() => setActiveTab('projects')}
                className={`px-2 py-0.5 text-sm rounded-md ${activeTab === 'projects' ? 'bg-primary-50 text-primary-700 border border-primary-200' : 'text-gray-600 hover:bg-gray-50'}`}
              >
                Projects
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center gap-1">
          <button
            onClick={() => setCollapsed((v) => !v)}
            className="p-1 rounded-md hover:bg-gray-100 transition-colors"
            aria-label={collapsed ? 'Expand labels sidebar' : 'Collapse labels sidebar'}
          >
            {collapsed ? (
              <ChevronRight className="w-5 h-5 text-gray-600" />
            ) : (
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            )}
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-3">
        {!collapsed ? (
          <div className="space-y-3">
            {activeTab === 'labels' ? (
              <div className="space-y-3">
                {/* Add Row */}
                {!isAdding && (
                  <button
                    type="button"
                    onClick={handleAddClick}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 hover:bg-gray-50 text-sm text-gray-700"
                  >
                    <span className="flex-1 text-sm">Add label</span>
                    <Plus className="w-4 h-4 text-primary-600" />
                  </button>
                )}

                {isAdding && (
                  <div className="flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 bg-white">
                    {/* Hidden color input controlled by the circle */}
                    <input
                      id="add-color-input"
                      type="color"
                      value={newLabelColor}
                      onChange={(e) => setNewLabelColor(e.target.value)}
                      className="sr-only"
                      tabIndex={-1}
                      aria-hidden
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const el = document.getElementById('add-color-input') as HTMLInputElement | null;
                        el?.click();
                      }}
                      className="inline-block w-4 h-4 rounded-full border border-gray-300"
                      style={{ backgroundColor: newLabelColor || '#e5e7eb' }}
                      aria-label="Choose label color"
                    />
                    <input
                      type="text"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      placeholder="Label name"
                      className="flex-1 min-w-0 px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                    />
                    <div className="flex items-center gap-2 ml-2">
                      <button
                        onClick={handleCancelAdd}
                        className="px-2 py-1 text-xs rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                        disabled={saving}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={handleConfirmAdd}
                        className="px-2 py-1 text-xs rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60"
                        disabled={saving || !newLabelName.trim()}
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Labels list */}
                <div className="space-y-2">
                  {labels.length === 0 && !isAdding && !loading && (
                    <div className="text-center text-gray-500 text-sm py-6 border border-dashed border-gray-200 rounded-lg">
                      <p>No labels yet</p>
                      <p className="text-xs text-gray-400">Click Add to create your first label</p>
                    </div>
                  )}

                  {loading && (
                    <div className="space-y-2">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="h-9 rounded-md bg-gray-100 animate-pulse" />
                      ))}
                    </div>
                  )}

                  {labels.map((label) => {
                    const isEditing = editing?.id === label.id;
                    const menuOpen = menuOpenId === label.id;
                    const isTemp = label.id.startsWith('temp-');

                    return (
                      <div
                        key={label.id}
                        className="relative flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 hover:bg-gray-50"
                      >
                        {!isEditing ? (
                          <>
                            <span
                              className="inline-block w-3 h-3 rounded-full border border-gray-300"
                              style={{ backgroundColor: label.color_hex || '#e5e7eb' }}
                              aria-hidden
                            />
                            <span className="flex-1 truncate text-sm text-gray-800">{label.name}</span>
                            <button
                              className="p-1 rounded hover:bg-gray-100"
                              aria-label="Label options"
                              onClick={() => setMenuOpenId(menuOpen ? null : label.id)}
                              disabled={isTemp}
                            >
                              <MoreVertical className="w-4 h-4 text-gray-600" />
                            </button>

                            {menuOpen && (
                              <div className="absolute right-2 top-8 z-10 w-32 rounded-md border border-gray-200 bg-white shadow-lg py-1">
                                <button
                                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-50"
                                  onClick={() => handleEditStart(label)}
                                >
                                  <Pencil className="w-4 h-4 text-gray-600" /> Edit
                                </button>
                                <button
                                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-gray-50 text-red-600"
                                  onClick={() => handleDelete(label)}
                                >
                                  <Trash className="w-4 h-4" /> Delete
                                </button>
                              </div>
                            )}
                          </>
                        ) : (
                          <>
                            {/* Hidden native color input; clicking the dot opens it */}
                            <input
                              id={`edit-color-${label.id}`}
                              type="color"
                              value={editing.color}
                              onChange={(e) => setEditing({ ...editing, color: e.target.value })}
                              className="sr-only"
                              tabIndex={-1}
                              aria-hidden
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const el = document.getElementById(`edit-color-${label.id}`) as HTMLInputElement | null;
                                el?.click();
                              }}
                              className="inline-block w-4 h-4 rounded-full border border-gray-300"
                              style={{ backgroundColor: editing.color || '#e5e7eb' }}
                              aria-label="Change label color"
                            />
                            <input
                              type="text"
                              value={editing.name}
                              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                              className="flex-1 min-w-0 px-2 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                            />
                            <div className="flex items-center gap-2 ml-2">
                              <button
                                onClick={handleEditCancel}
                                className="px-2 py-1 text-xs rounded-md border border-gray-300 text-gray-700 hover:bg-gray-50"
                                disabled={updatingId === label.id}
                              >
                                Cancel
                              </button>
                              <button
                                onClick={handleEditSave}
                                className="px-2 py-1 text-xs rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60"
                                disabled={updatingId === label.id || !editing.name.trim()}
                              >
                                {updatingId === label.id ? 'Saving...' : 'Save'}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {projectsLoading && (
                  <div className="space-y-2">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-9 rounded-md bg-gray-100 animate-pulse" />
                    ))}
                  </div>
                )}

                {!projectsLoading && projects.length === 0 && (
                  <div className="text-center text-gray-500 text-sm py-6 border border-dashed border-gray-200 rounded-lg">
                    <p>No projects yet</p>
                    <p className="text-xs text-gray-400">Switch to Labels to add organizational labels</p>
                  </div>
                )}

                {projects.map((project) => (
                  <div
                    key={project.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => openProjectModal(project.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') openProjectModal(project.id);
                    }}
                    className="flex items-center gap-3 px-3 py-2 rounded-md border border-gray-200 hover:bg-gray-50 cursor-pointer"
                  >
                    <Folder className="w-4 h-4 text-gray-600" />
                    <span className="flex-1 truncate text-sm text-gray-800">{project.name}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          // Collapsed content: show only an icon
          <div className="flex justify-center pt-4">
            <Tag className="w-6 h-6 text-gray-400" />
          </div>
        )}
      </div>

      {/* Project Modal (centered) */}
      {projectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black bg-opacity-50" onClick={closeProjectModal} />
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-[95vw] h-[92vh] mx-4">
            <div className="border-b border-gray-200 px-4 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setProjectActiveTab('general')}
                  className={`px-3 py-1 rounded-md text-sm ${projectActiveTab === 'general' ? 'bg-primary-50 text-primary-700 border border-primary-200' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  General
                </button>
                <button
                  onClick={() => setProjectActiveTab('events')}
                  className={`px-3 py-1 rounded-md text-sm ${projectActiveTab === 'events' ? 'bg-primary-50 text-primary-700 border border-primary-200' : 'text-gray-600 hover:bg-gray-50'}`}
                >
                  Events
                </button>
              </div>
              <div>
                <button onClick={closeProjectModal} className="text-sm text-gray-500 hover:text-gray-700">Close</button>
              </div>
            </div>
            <div className="p-6 h-full overflow-auto">
              {projectModalLoading ? (
                <div className="py-12 text-center text-gray-500">Loading...</div>
              ) : projectActiveTab === 'general' ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">Name</label>
                    <input
                      type="text"
                      value={projectForm.name}
                      onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Description</label>
                    <textarea
                      value={projectForm.description ?? ''}
                      onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value || null })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                      rows={4}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700">Default label</label>
                    <select
                      value={projectForm.default_label_id ?? ''}
                      onChange={(e) => setProjectForm({ ...projectForm, default_label_id: e.target.value || null })}
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500"
                    >
                      <option value="">(none)</option>
                      {labels.map((l) => (
                        <option key={l.id} value={l.id}>{l.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center justify-between pt-4">
                    <div>
                      <button
                        type="button"
                        onClick={handleProjectDelete}
                        disabled={projectDeleting}
                        className="px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md"
                      >
                        {projectDeleting ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={closeProjectModal}
                        className="px-3 py-2 text-sm rounded-md border border-gray-300 bg-white hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleProjectSave}
                        disabled={projectSaving}
                        className="px-3 py-2 text-sm rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60"
                      >
                        {projectSaving ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-gray-700">
                  <div className="flex justify-end items-center mb-4 gap-3">
                    <span className="text-sm text-gray-600">Autoschedule: <span className="font-medium text-gray-800">{projectForm.scheduling_mode === 'auto' ? 'On' : 'Off'}</span></span>
                    <button
                      type="button"
                      onClick={() => setProjectForm({ ...projectForm, scheduling_mode: projectForm.scheduling_mode === 'manual' ? 'auto' : 'manual' })}
                      className="relative inline-flex h-6 w-12 items-center rounded-full transition-colors"
                      aria-pressed={projectForm.scheduling_mode === 'auto'}
                      aria-label="Toggle scheduling mode"
                    >
                      <span className={`block h-6 w-12 rounded-full ${projectForm.scheduling_mode === 'auto' ? 'bg-primary-600' : 'bg-gray-200'}`} />
                      <span className={`absolute left-1 top-1 h-4 w-4 rounded-full bg-white shadow transform transition-transform ${projectForm.scheduling_mode === 'auto' ? 'translate-x-6' : 'translate-x-0'}`} />
                    </button>
                  </div>

                  <p className="text-sm text-gray-600">Events for this project will appear here.</p>

                  {/* Inline Event Creation Form (left) and Events list (right) */}
                  <div className="mt-4 p-4 border border-gray-200 rounded-md bg-white">
                    <div className="grid grid-cols-3 gap-4">
                      <div className="col-span-1">
                        <div className="space-y-3">
                          <div>
                            <label className="block text-sm text-gray-700">Title</label>
                            <input
                              type="text"
                              value={eventForm.title}
                              onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                            />
                          </div>

                          <div>
                            <label className="block text-sm text-gray-700">Label</label>
                            <LabelSelect
                              value={eventForm.label_id ?? null}
                              onChange={(v) => setEventForm({ ...eventForm, label_id: v })}
                              placeholder="(none)"
                              ariaLabel="Event label select"
                            />
                          </div>

                          <div>
                            <label className="block text-sm text-gray-700">Start</label>
                            <input
                              type="datetime-local"
                              value={eventForm.start_at}
                              onChange={(e) => setEventForm({ ...eventForm, start_at: e.target.value })}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                            />
                          </div>

                          <div>
                            <label className="block text-sm text-gray-700">End</label>
                            <input
                              type="datetime-local"
                              value={eventForm.end_at}
                              onChange={(e) => setEventForm({ ...eventForm, end_at: e.target.value })}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                            />
                          </div>

                          <div>
                            <label className="block text-sm text-gray-700">Description</label>
                            <input
                              type="text"
                              value={eventForm.description ?? ''}
                              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value || null })}
                              className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md"
                            />
                          </div>

                          <div className="pt-2 flex items-center gap-2 justify-end">
                            <button
                              type="button"
                              onClick={() => { setEventForm({ title: '', start_at: '', end_at: '', label_id: null, description: null }); setEventError(null); }}
                              className="px-3 py-2 rounded-md border border-gray-300 bg-white text-sm hover:bg-gray-50"
                            >
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                setEventError(null);
                                // Basic validation for manual mode: start and end required
                                if (projectForm.scheduling_mode === 'manual') {
                                  if (!eventForm.start_at || !eventForm.end_at) { setEventError('Start and end are required for manual scheduling'); return; }
                                }
                                if (!eventForm.title.trim()) { setEventError('Title is required'); return; }

                                try {
                                  setEventSaving(true);
                                  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
                                  if (sessionError || !sessionData?.session) throw new Error('Not authenticated');
                                  const token = sessionData.session.access_token;

                                  const body: any = {
                                    title: eventForm.title.trim(),
                                    description: eventForm.description,
                                    label_id: eventForm.label_id,
                                    project_id: projectForm.id,
                                    start_at: eventForm.start_at || null,
                                    end_at: eventForm.end_at || null,
                                  };

                                  // Normalize datetimes to UTC ISO strings before sending
                                  const bodyToSend = {
                                    ...body,
                                    start_at: body.start_at ? new Date(body.start_at).toISOString() : null,
                                    end_at: body.end_at ? new Date(body.end_at).toISOString() : null,
                                  };

                                  const res = await fetch('/api/events', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                    body: JSON.stringify(bodyToSend),
                                  });
                                  if (!res.ok) throw new Error(`Failed to create event: ${res.statusText}`);
                                  const created = await res.json();
                                  // add to project event list
                                  setProjectEvents((prev) => {
                                    const next = [...prev, created];
                                    next.sort((a, b) => {
                                      const ta = a.start_at ? new Date(a.start_at).getTime() : 0;
                                      const tb = b.start_at ? new Date(b.start_at).getTime() : 0;
                                      return ta - tb;
                                    });
                                    return next;
                                  });
                                  // Clear calendar cache so main calendar will refresh
                                  try {
                                    localStorage.removeItem('calendar-events-timestamp');
                                    window.dispatchEvent(new Event('calendar:events-updated'));
                                  } catch (e) {
                                    // noop in non-browser env
                                  }

                                  setEventForm({ title: '', start_at: '', end_at: '', label_id: null, description: null });
                                } catch (err: any) {
                                  console.error(err);
                                  setEventError(err?.message || 'Failed to create event');
                                } finally {
                                  setEventSaving(false);
                                }
                              }}
                              className="px-3 py-2 rounded-md bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-60 text-sm"
                              disabled={eventSaving}
                            >
                              {eventSaving ? 'Saving...' : 'Save'}
                            </button>
                          </div>

                          {eventError && <p className="mt-2 text-sm text-red-600">{eventError}</p>}
                        </div>
                      </div>

                      <div className="col-span-2">
                        <div className="h-full min-h-[300px] border border-dashed rounded-md p-3 bg-white">
                          {projectEventsLoading ? (
                            <div className="space-y-2">
                              {[...Array(4)].map((_, i) => (
                                <div key={i} className="h-8 rounded-md bg-gray-100 animate-pulse" />
                              ))}
                            </div>
                          ) : projectEvents.length === 0 ? (
                            <div className="h-32 flex items-center justify-center text-sm text-gray-500">No events yet</div>
                          ) : (
                            <div className="space-y-2">
                              {projectEvents.map((ev) => (
                                <div
                                  key={ev.id}
                                  className="p-2 rounded-md hover:bg-gray-50"
                                  style={{ border: `2px solid ${ev.labels?.color_hex || ev.label?.color_hex || '#9ca3af'}` }}
                                >
                                  {editingEventId === ev.id ? (
                                    <div className="space-y-2">
                                      <input
                                        type="text"
                                        value={editingEventDraft.title}
                                        onChange={(e) => setEditingEventDraft({ ...editingEventDraft, title: e.target.value })}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md"
                                      />
                                      <div>
                                        <label className="block text-sm text-gray-700">Label</label>
                                        <LabelSelect
                                          value={editingEventDraft.label_id ?? null}
                                          onChange={(v) => setEditingEventDraft({ ...editingEventDraft, label_id: v })}
                                          placeholder="(none)"
                                          ariaLabel="Edit event label"
                                        />
                                      </div>
                                      <div className="grid grid-cols-2 gap-2">
                                        <input
                                          type="datetime-local"
                                          value={editingEventDraft.start_at}
                                          onChange={(e) => setEditingEventDraft({ ...editingEventDraft, start_at: e.target.value })}
                                          className="block w-full px-3 py-2 border border-gray-300 rounded-md"
                                        />
                                        <input
                                          type="datetime-local"
                                          value={editingEventDraft.end_at}
                                          onChange={(e) => setEditingEventDraft({ ...editingEventDraft, end_at: e.target.value })}
                                          className="block w-full px-3 py-2 border border-gray-300 rounded-md"
                                        />
                                      </div>
                                      <input
                                        type="text"
                                        value={editingEventDraft.description ?? ''}
                                        onChange={(e) => setEditingEventDraft({ ...editingEventDraft, description: e.target.value })}
                                        className="block w-full px-3 py-2 border border-gray-300 rounded-md"
                                      />
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setEditingEventId(null);
                                            setEditingEventDraft(null);
                                          }}
                                          className="px-2 py-1 rounded-md border border-gray-300 text-sm bg-white hover:bg-gray-50"
                                        >
                                          Cancel
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            try {
                                              const { data: { session } } = await supabase.auth.getSession();
                                              if (!session) throw new Error('Not authenticated');
                                              const token = session.access_token;

                                              // convert local datetime-local to UTC ISO
                                              const bodyToSend: any = {
                                                title: editingEventDraft.title,
                                                description: editingEventDraft.description || null,
                                                label_id: editingEventDraft.label_id || null,
                                                start_at: editingEventDraft.start_at ? new Date(editingEventDraft.start_at).toISOString() : null,
                                                end_at: editingEventDraft.end_at ? new Date(editingEventDraft.end_at).toISOString() : null,
                                              };

                                              const res = await fetch(`/api/events/${ev.id}`, {
                                                method: 'PATCH',
                                                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                                                body: JSON.stringify(bodyToSend),
                                              });
                                              if (!res.ok) throw new Error(`Failed to update event: ${res.statusText}`);
                                              const updated = await res.json();
                                              setProjectEvents((prev) => {
                                                const next = prev.map((p) => (p.id === updated.id ? updated : p));
                                                next.sort((a, b) => {
                                                  const ta = a.start_at ? new Date(a.start_at).getTime() : 0;
                                                  const tb = b.start_at ? new Date(b.start_at).getTime() : 0;
                                                  return ta - tb;
                                                });
                                                return next;
                                              });
                                              // notify calendar to refresh
                                              localStorage.removeItem('calendar-events-timestamp');
                                              window.dispatchEvent(new Event('calendar:events-updated'));
                                              setEditingEventId(null);
                                              setEditingEventDraft(null);
                                            } catch (err) {
                                              console.error(err);
                                            }
                                          }}
                                          className="px-2 py-1 rounded-md bg-primary-600 text-white text-sm hover:bg-primary-700"
                                        >
                                          Save
                                        </button>
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            try {
                                              const { data: { session } } = await supabase.auth.getSession();
                                              if (!session) throw new Error('Not authenticated');
                                              const token = session.access_token;
                                              const res = await fetch(`/api/events/${ev.id}`, {
                                                method: 'DELETE',
                                                headers: { Authorization: `Bearer ${token}` },
                                              });
                                              if (!res.ok && res.status !== 204) throw new Error(`Failed to delete event: ${res.statusText}`);
                                              setProjectEvents((prev) => prev.filter((p) => p.id !== ev.id));
                                              localStorage.removeItem('calendar-events-timestamp');
                                              window.dispatchEvent(new Event('calendar:events-updated'));
                                              setEditingEventId(null);
                                              setEditingEventDraft(null);
                                            } catch (err) {
                                              console.error(err);
                                            }
                                          }}
                                          className="px-2 py-1 rounded-md text-sm text-red-600 hover:bg-red-50 border border-transparent"
                                        >
                                          Delete
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => {
                                        // prepare draft with local datetime-local values
                                        const toLocal = (iso?: string) => {
                                          if (!iso) return '';
                                          const d = new Date(iso);
                                          const pad = (n: number) => n.toString().padStart(2, '0');
                                          const YYYY = d.getFullYear();
                                          const MM = pad(d.getMonth() + 1);
                                          const DD = pad(d.getDate());
                                          const HH = pad(d.getHours());
                                          const mm = pad(d.getMinutes());
                                          return `${YYYY}-${MM}-${DD}T${HH}:${mm}`;
                                        };
                                        setEditingEventId(ev.id);
                                        setEditingEventDraft({
                                          id: ev.id,
                                          title: ev.title || '',
                                          description: ev.description ?? '',
                                          label_id: ev.label_id ?? null,
                                          start_at: toLocal(ev.start_at),
                                          end_at: toLocal(ev.end_at ?? ev.start_at),
                                        });
                                      }}
                                      className="flex items-start gap-3 cursor-pointer"
                                    >
                                      <div className="flex-1">
                                        <div className="text-sm font-medium text-gray-800">{ev.title}</div>
                                        <div className="text-sm text-gray-500">{ev.start_at ? new Date(ev.start_at).toLocaleString() : '—'} — {ev.end_at ? new Date(ev.end_at).toLocaleString() : '—'}</div>
                                        {ev.description && <div className="text-sm text-gray-600 mt-1 truncate">{ev.description}</div>}
                                      </div>
                                    </div>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


