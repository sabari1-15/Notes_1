import { useState, useEffect, useRef, useCallback } from 'react';
import {
  DndContext,
  closestCenter,
  PointerSensor,
  KeyboardSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  arrayMove,
} from '@dnd-kit/sortable';
import { notesApi } from '../api/notes';
import SortableElement from './SortableElement';
import DeleteModal from './DeleteModal';

export default function NoteEditor({ noteId, onBack }) {
  const [note, setNote] = useState(null);
  const [elements, setElements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showDeleteNoteModal, setShowDeleteNoteModal] = useState(false);

  const titleTimer = useRef(null);
  const elementTimers = useRef({});

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  // Load the note on mount
  useEffect(() => {
    const load = async () => {
      try {
        const data = await notesApi.getOne(noteId);
        setNote({ id: data.id, title: data.title });
        setElements(data.elements || []);
      } catch (err) {
        setError('Failed to load note.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [noteId]);

  // Cleanup debounce timers on unmount
  useEffect(() => {
    return () => {
      if (titleTimer.current) clearTimeout(titleTimer.current);
      Object.values(elementTimers.current).forEach(clearTimeout);
    };
  }, []);

  // --- Title editing ---
  const handleTitleChange = (newTitle) => {
    setNote((prev) => ({ ...prev, title: newTitle }));
    if (titleTimer.current) clearTimeout(titleTimer.current);
    titleTimer.current = setTimeout(() => {
      notesApi.update(noteId, newTitle).catch(() => {});
    }, 500);
  };

  // --- Element updates (debounced) ---
  const handleElementUpdate = useCallback(
    (elementId, data) => {
      setElements((prev) =>
        prev.map((el) => (el.id === elementId ? { ...el, ...data } : el))
      );
      if (elementTimers.current[elementId]) clearTimeout(elementTimers.current[elementId]);
      elementTimers.current[elementId] = setTimeout(() => {
        notesApi.updateElement(noteId, elementId, data).catch(() => {});
      }, 400);
    },
    [noteId]
  );

  // --- Element deletion ---
  const handleElementDelete = useCallback(
    async (elementId) => {
      setElements((prev) => prev.filter((el) => el.id !== elementId));
      try {
        await notesApi.deleteElement(noteId, elementId);
      } catch {
        // If server delete fails, element is already removed from UI — reload to sync
      }
    },
    [noteId]
  );

  // --- Add new element ---
  const handleAddElement = async (type) => {
    try {
      const el = await notesApi.addElement(noteId, type);
      setElements((prev) => [...prev, el]);
    } catch (err) {
      setError('Failed to add element.');
    }
  };

  // --- Drag & drop reorder ---
  const handleDragEnd = async (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setElements((prev) => {
      const oldIndex = prev.findIndex((el) => el.id === active.id);
      const newIndex = prev.findIndex((el) => el.id === over.id);
      const reordered = arrayMove(prev, oldIndex, newIndex);
      // Persist to server
      notesApi.reorderElements(noteId, reordered.map((el) => el.id)).catch(() => {});
      return reordered;
    });
  };

  // --- Delete the whole note ---
  const handleDeleteNote = async () => {
    try {
      await notesApi.delete(noteId);
      onBack();
    } catch {
      setShowDeleteNoteModal(false);
      setError('Failed to delete note.');
    }
  };

  if (loading) return <div className="loading">Loading note…</div>;

  if (error && !note) {
    return (
      <div className="note-editor">
        <div className="error-banner">{error}</div>
        <button className="back-btn" onClick={onBack}>← Back</button>
      </div>
    );
  }

  return (
    <div className="note-editor">
      {/* Header */}
      <div className="editor-header">
        <button className="back-btn" onClick={onBack}>← Back</button>
        <input
          className="note-title-input"
          value={note.title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Note title…"
        />
        <button className="delete-note-btn" onClick={() => setShowDeleteNoteModal(true)}>
          Delete Note
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {/* Elements list with drag-and-drop */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext
          items={elements.map((el) => el.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="elements-list">
            {elements.length === 0 && (
              <div className="empty-elements">
                Add a text block or checklist item below to start writing.
              </div>
            )}
            {elements.map((el) => (
              <SortableElement
                key={el.id}
                element={el}
                onUpdate={handleElementUpdate}
                onDelete={handleElementDelete}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Add element buttons */}
      <div className="add-element-bar">
        <button className="add-element-btn" onClick={() => handleAddElement('text')}>
          + Text Block
        </button>
        <button className="add-element-btn" onClick={() => handleAddElement('checklist')}>
          + Checklist Item
        </button>
      </div>

      {/* Delete note confirmation modal */}
      {showDeleteNoteModal && (
        <DeleteModal
          title="Delete Note"
          message={`Are you sure you want to delete "${note.title}"? This action cannot be undone.`}
          onConfirm={handleDeleteNote}
          onCancel={() => setShowDeleteNoteModal(false)}
        />
      )}
    </div>
  );
}
