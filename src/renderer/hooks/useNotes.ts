import { useCallback, useEffect, useRef, useState } from "react";
import { nanoid } from "nanoid";

import type { Note } from "../../shared/types";

export function useNotes() {
  const [notes, setNotes] = useState<Record<string, Note[]>>({});
  const notesRef = useRef<Record<string, Note[]>>({});
  const saveTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    window.colmena.notes.load().then((loaded) => {
      notesRef.current = loaded;
      setNotes(loaded);
    });
  }, []);

  const scheduleSave = useCallback((sessionId: string, sessionNotes: Note[]) => {
    const existing = saveTimers.current.get(sessionId);
    if (existing) clearTimeout(existing);
    saveTimers.current.set(
      sessionId,
      setTimeout(() => {
        window.colmena.notes.save(sessionId, sessionNotes);
        saveTimers.current.delete(sessionId);
      }, 500),
    );
  }, []);

  const addNote = useCallback((sessionId: string) => {
    const note: Note = { id: nanoid(), text: "" };
    const sessionNotes = [...(notesRef.current[sessionId] ?? []), note];
    notesRef.current = { ...notesRef.current, [sessionId]: sessionNotes };
    setNotes({ ...notesRef.current });
    window.colmena.notes.save(sessionId, sessionNotes);
  }, []);

  const updateNote = useCallback(
    (sessionId: string, noteId: string, text: string) => {
      const sessionNotes = (notesRef.current[sessionId] ?? []).map((n) =>
        n.id === noteId ? { ...n, text } : n,
      );
      notesRef.current = { ...notesRef.current, [sessionId]: sessionNotes };
      setNotes({ ...notesRef.current });
      scheduleSave(sessionId, sessionNotes);
    },
    [scheduleSave],
  );

  const removeNote = useCallback((sessionId: string, noteId: string) => {
    const sessionNotes = (notesRef.current[sessionId] ?? []).filter((n) => n.id !== noteId);
    notesRef.current = { ...notesRef.current, [sessionId]: sessionNotes };
    setNotes({ ...notesRef.current });
    window.colmena.notes.save(sessionId, sessionNotes);
  }, []);

  const deleteSessionNotes = useCallback((sessionId: string) => {
    notesRef.current = Object.fromEntries(
      Object.entries(notesRef.current).filter(([k]) => k !== sessionId),
    );
    setNotes({ ...notesRef.current });
    window.colmena.notes.delete(sessionId);
  }, []);

  return { notes, addNote, updateNote, removeNote, deleteSessionNotes };
}
