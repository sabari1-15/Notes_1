import { useEffect, useRef } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

export default function SortableElement({ element, onUpdate, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: element.id,
  });

  const textareaRef = useRef(null);

  // Auto-resize textarea as content grows
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = textareaRef.current.scrollHeight + 'px';
    }
  }, [element.content]);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.45 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`element-item${isDragging ? ' dragging' : ''}`}
    >
      {/* Drag handle */}
      <span className="drag-handle" {...attributes} {...listeners} title="Drag to reorder">
        ⠿
      </span>

      {/* Content */}
      <div className="element-content">
        {element.type === 'text' ? (
          <textarea
            ref={textareaRef}
            value={element.content}
            onChange={(e) => onUpdate(element.id, { content: e.target.value })}
            placeholder="Type your note here…"
            rows={1}
          />
        ) : (
          <div className="checklist-element">
            <input
              type="checkbox"
              checked={!!element.completed}
              onChange={(e) => onUpdate(element.id, { completed: e.target.checked })}
            />
            <input
              type="text"
              value={element.content}
              onChange={(e) => onUpdate(element.id, { content: e.target.value })}
              className={element.completed ? 'completed' : ''}
              placeholder="Checklist item…"
            />
          </div>
        )}
      </div>

      {/* Delete element */}
      <button
        className="delete-element-btn"
        onClick={() => onDelete(element.id)}
        title="Remove this item"
      >
        ✕
      </button>
    </div>
  );
}
