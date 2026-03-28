import type { Note } from "../../shared/types";

interface NoteCardProps {
  note: Note;
  onUpdate: (text: string) => void;
  onDelete: () => void;
  onSend: () => void;
}

export function NoteCard({ note, onUpdate, onDelete, onSend }: NoteCardProps) {
  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    e.target.style.height = "auto";
    e.target.style.height = `${e.target.scrollHeight}px`;
    onUpdate(e.target.value);
  };

  const canSend = note.text.trim().length > 0;

  return (
    <div
      style={{
        border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          padding: "3px 6px",
          borderBottom: "1px solid var(--border)",
          backgroundColor: "var(--surface-hover)",
        }}
      >
        <button
          onClick={onSend}
          disabled={!canSend}
          style={{
            background: "none",
            border: "none",
            color: canSend ? "var(--accent)" : "var(--text-muted)",
            cursor: canSend ? "pointer" : "not-allowed",
            fontSize: 11,
            padding: "2px 4px",
            opacity: canSend ? 1 : 0.4,
          }}
        >
          Send ↗
        </button>
        <div style={{ flex: 1 }} />
        <button
          onClick={onDelete}
          style={{
            background: "none",
            border: "none",
            color: "var(--text-muted)",
            cursor: "pointer",
            fontSize: 14,
            padding: "2px 4px",
            lineHeight: 1,
          }}
        >
          ×
        </button>
      </div>
      <textarea
        value={note.text}
        onChange={handleChange}
        placeholder="Write a note…"
        rows={3}
        style={{
          display: "block",
          width: "100%",
          background: "none",
          border: "none",
          outline: "none",
          resize: "none",
          padding: "8px",
          color: "var(--text)",
          fontSize: 12,
          fontFamily: "inherit",
          lineHeight: 1.5,
          boxSizing: "border-box",
          overflow: "hidden",
        }}
      />
    </div>
  );
}
