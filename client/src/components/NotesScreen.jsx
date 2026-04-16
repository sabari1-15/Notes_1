import { useState, useEffect } from 'react';
import { notesApi } from '../api/notes';
import NoteCard from './NoteCard';

export default function NotesScreen({ onOpenNote }) {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      setError(null);
      const data = await notesApi.getAll();
      setNotes(data);
    } catch (err) {
      setError('Failed to load notes. Is the server running?');
    } finally {
      setLoading(false);
    }
  };

  const handleAddNote = async () => {
    setCreating(true);
    try {
      const newNote = await notesApi.create('Untitled');
      onOpenNote(newNote.id);
    } catch (err) {
      setError('Failed to create note.');
      setCreating(false);
    }
  };

  return (
    <div className="notes-screen">
      <div className="notes-header">
        <h1>My Notes</h1>
        <button className="add-note-btn" onClick={handleAddNote} disabled={creating}>
          {creating ? 'Creating…' : '+ Add New Note'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="loading">Loading notes…</div>
      ) : notes.length === 0 ? (
        <div className="empty-state">
          <p>No notes yet.</p>
          <p>Click <strong>+ Add New Note</strong> to get started.</p>
        </div>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <NoteCard key={note.id} note={note} onClick={() => onOpenNote(note.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
