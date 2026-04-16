const express = require('express');
const router = express.Router();
const db = require('../db');

// GET /api/notes — list all notes ordered by most recently updated
router.get('/', (req, res) => {
  const notes = db.prepare('SELECT * FROM notes ORDER BY updated_at DESC').all();
  res.json(notes);
});

// POST /api/notes — create a new note
router.post('/', (req, res) => {
  const { title = 'Untitled' } = req.body;
  const result = db.prepare('INSERT INTO notes (title) VALUES (?)').run(title);
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(note);
});

// GET /api/notes/:id — get a note with all its elements
router.get('/:id', (req, res) => {
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });
  const elements = db
    .prepare('SELECT * FROM note_elements WHERE note_id = ? ORDER BY position')
    .all(req.params.id);
  res.json({ ...note, elements });
});

// PUT /api/notes/:id — update note title
router.put('/:id', (req, res) => {
  const { title } = req.body;
  const result = db
    .prepare('UPDATE notes SET title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(title, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Note not found' });
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  res.json(note);
});

// DELETE /api/notes/:id — delete a note (cascades to elements)
router.delete('/:id', (req, res) => {
  const result = db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Note not found' });
  res.json({ message: 'Note deleted' });
});

// PUT /api/notes/:id/elements/reorder — reorder elements (must be before /:elementId)
router.put('/:id/elements/reorder', (req, res) => {
  const { elementIds } = req.body;
  if (!Array.isArray(elementIds)) {
    return res.status(400).json({ error: 'elementIds must be an array' });
  }

  const updatePos = db.prepare(
    'UPDATE note_elements SET position = ? WHERE id = ? AND note_id = ?'
  );
  const reorder = db.transaction((ids) => {
    ids.forEach((id, index) => {
      updatePos.run(index, id, req.params.id);
    });
  });
  reorder(elementIds);

  db.prepare('UPDATE notes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);

  const elements = db
    .prepare('SELECT * FROM note_elements WHERE note_id = ? ORDER BY position')
    .all(req.params.id);
  res.json(elements);
});

// POST /api/notes/:id/elements — add an element to a note
router.post('/:id/elements', (req, res) => {
  const note = db.prepare('SELECT id FROM notes WHERE id = ?').get(req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });

  const { type, content = '', completed = false } = req.body;
  if (!['text', 'checklist'].includes(type)) {
    return res.status(400).json({ error: 'type must be "text" or "checklist"' });
  }

  const maxPos = db
    .prepare('SELECT COALESCE(MAX(position), -1) AS maxPos FROM note_elements WHERE note_id = ?')
    .get(req.params.id);
  const position = maxPos.maxPos + 1;

  const result = db
    .prepare(
      'INSERT INTO note_elements (note_id, type, content, completed, position) VALUES (?, ?, ?, ?, ?)'
    )
    .run(req.params.id, type, content, completed ? 1 : 0, position);

  db.prepare('UPDATE notes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);

  const element = db.prepare('SELECT * FROM note_elements WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(element);
});

// PUT /api/notes/:id/elements/:elementId — update an element
router.put('/:id/elements/:elementId', (req, res) => {
  const element = db
    .prepare('SELECT * FROM note_elements WHERE id = ? AND note_id = ?')
    .get(req.params.elementId, req.params.id);
  if (!element) return res.status(404).json({ error: 'Element not found' });

  const newContent = req.body.content !== undefined ? req.body.content : element.content;
  const newCompleted =
    req.body.completed !== undefined ? (req.body.completed ? 1 : 0) : element.completed;

  db.prepare(
    'UPDATE note_elements SET content = ?, completed = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  ).run(newContent, newCompleted, req.params.elementId);

  db.prepare('UPDATE notes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);

  const updated = db.prepare('SELECT * FROM note_elements WHERE id = ?').get(req.params.elementId);
  res.json(updated);
});

// DELETE /api/notes/:id/elements/:elementId — remove an element
router.delete('/:id/elements/:elementId', (req, res) => {
  const result = db
    .prepare('DELETE FROM note_elements WHERE id = ? AND note_id = ?')
    .run(req.params.elementId, req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Element not found' });
  db.prepare('UPDATE notes SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(req.params.id);
  res.json({ message: 'Element deleted' });
});

module.exports = router;
