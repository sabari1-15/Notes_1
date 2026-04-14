export default function NoteCard({ note, onClick }) {
  const formatDate = (dateStr) =>
    new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });

  return (
    <div className="note-card" onClick={onClick} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}>
      <h3 className="note-card-title">{note.title || 'Untitled'}</h3>
      <span className="note-date">Updated {formatDate(note.updated_at)}</span>
    </div>
  );
}
