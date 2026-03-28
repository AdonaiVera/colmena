import type { Note } from "../../shared/types";
import { NoteCard } from "./NoteCard";

interface NotesPanelProps {
  sessionId: string | null;
  notes: Note[];
  width: number;
  onAddNote: () => void;
  onUpdateNote: (noteId: string, text: string) => void;
  onDeleteNote: (noteId: string) => void;
  onSendNote: (text: string) => void;
  onResizeStart: (e: React.MouseEvent) => void;
}

export function NotesPanel({
  sessionId,
  notes,
  width,
  onAddNote,
  onUpdateNote,
  onDeleteNote,
  onSendNote,
  onResizeStart,
}: NotesPanelProps) {
  return (
    <div style={{ display: "flex", height: "100%", flexShrink: 0 }}>
      <div
        onMouseDown={onResizeStart}
        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--accent)")}
        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "var(--border)")}
        style={{
          width: 4,
          cursor: "col-resize",
          backgroundColor: "var(--border)",
          flexShrink: 0,
          transition: "background-color 0.15s",
        }}
      />
      <div
        style={{
          width,
          display: "flex",
          flexDirection: "column",
          backgroundColor: "var(--bg)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "8px 12px",
            borderBottom: "1px solid var(--border)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexShrink: 0,
          }}
        >
          <span style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Notes</span>
          <button
            onClick={onAddNote}
            disabled={!sessionId}
            style={{
              background: "none",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius)",
              color: "var(--text-muted)",
              cursor: sessionId ? "pointer" : "not-allowed",
              fontSize: 11,
              padding: "3px 8px",
              opacity: sessionId ? 1 : 0.4,
            }}
          >
            + Add
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "8px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          {!sessionId && (
            <p style={{ color: "var(--text-muted)", fontSize: 12, margin: 0 }}>
              No active session.
            </p>
          )}
          {sessionId && notes.length === 0 && (
            <p style={{ color: "var(--text-muted)", fontSize: 12, margin: 0 }}>
              No notes yet — click + Add to create one.
            </p>
          )}
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onUpdate={(text) => onUpdateNote(note.id, text)}
              onDelete={() => onDeleteNote(note.id)}
              onSend={() => onSendNote(note.text)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
