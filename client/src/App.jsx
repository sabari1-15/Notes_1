import { useState } from 'react';
import NotesScreen from './components/NotesScreen';
import NoteEditor from './components/NoteEditor';

function App() {
  const [view, setView] = useState('list'); // 'list' | 'editor'
  const [activeNoteId, setActiveNoteId] = useState(null);

  const openNote = (id) => {
    setActiveNoteId(id);
    setView('editor');
  };

  const goBack = () => {
    setActiveNoteId(null);
    setView('list');
  };

  return (
    <div className="app">
      {view === 'list' && <NotesScreen onOpenNote={openNote} />}
      {view === 'editor' && <NoteEditor noteId={activeNoteId} onBack={goBack} />}
    </div>
  );
}

export default App;
