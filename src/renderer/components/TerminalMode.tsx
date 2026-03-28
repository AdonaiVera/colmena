import { useCallback, useRef, useState } from "react";
import { nanoid } from "nanoid";

import { useSessionStore } from "../hooks/useSessionStore";
import { useKeyboardShortcuts } from "../hooks/useKeyboardShortcuts";
import { useGitBranch } from "../hooks/useGitBranch";
import { useSplitTerminal } from "../hooks/useSplitTerminal";
import { useActivityDetection } from "../hooks/useActivityDetection";
import { useNotifications } from "../hooks/useNotifications";
import { useGroups } from "../hooks/useGroups";
import { useNotes } from "../hooks/useNotes";
import { Sidebar } from "./Sidebar";
import { TitleBar } from "./TitleBar";
import { NewSessionDialog } from "./NewSessionDialog";
import { CloseSessionDialog } from "./CloseSessionDialog";
import { SettingsPanel } from "./SettingsPanel";
import { TerminalArea } from "./TerminalArea";
import { NotesPanel } from "./NotesPanel";
import { HooksDialog } from "./HooksDialog";
import type { ClaudeMode, ClaudeModel } from "../../shared/types";

const NOTES_MIN_WIDTH = 200;
const NOTES_MAX_WIDTH = 520;
const NOTES_DEFAULT_WIDTH = 280;
const SIDEBAR_MIN_WIDTH = 160;
const SIDEBAR_MAX_WIDTH = 400;
const SIDEBAR_DEFAULT_WIDTH = 220;

export function TerminalMode() {
  const {
    sessions,
    activeSessionId,
    restored,
    createSession,
    removeSession,
    renameSession,
    moveSession,
    updateSession,
    setActiveSession,
    moveSessionsToGroup,
  } = useSessionStore();

  const { groups, addGroup, renameGroup, removeGroup } = useGroups();
  const { notes, addNote, updateNote, removeNote, deleteSessionNotes } = useNotes();

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarWidth, setSidebarWidth] = useState(SIDEBAR_DEFAULT_WIDTH);
  const sidebarWidthRef = useRef(SIDEBAR_DEFAULT_WIDTH);

  const [notesPanelOpen, setNotesPanelOpen] = useState(false);
  const [notesWidth, setNotesWidth] = useState(NOTES_DEFAULT_WIDTH);
  const notesWidthRef = useRef(NOTES_DEFAULT_WIDTH);

  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHooksDialog, setShowHooksDialog] = useState(false);
  const [diffPanelOpen, setDiffPanelOpen] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [closingSessionId, setClosingSessionId] = useState<string | null>(null);
  const split = useSplitTerminal();

  const { soundEnabled, toggleSound, handleActivityChange } = useNotifications({ activeSessionId });
  useActivityDetection({ sessions, updateSession, onActivityChange: handleActivityChange });
  useGitBranch({ sessions, updateSession });

  const toggleCheatSheet = useCallback(() => setShowCheatSheet((prev) => !prev), []);
  const toggleDiffPanel = useCallback(() => setDiffPanelOpen((prev) => !prev), []);
  const toggleNotesPanel = useCallback(() => setNotesPanelOpen((prev) => !prev), []);

  const handleSidebarResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidthRef.current;
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(
        SIDEBAR_MIN_WIDTH,
        Math.min(SIDEBAR_MAX_WIDTH, startWidth + ev.clientX - startX),
      );
      sidebarWidthRef.current = next;
      setSidebarWidth(next);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, []);

  const handleNotesResizeStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = notesWidthRef.current;
    const onMove = (ev: MouseEvent) => {
      const next = Math.max(
        NOTES_MIN_WIDTH,
        Math.min(NOTES_MAX_WIDTH, startWidth + startX - ev.clientX),
      );
      notesWidthRef.current = next;
      setNotesWidth(next);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  }, []);

  const handleConfirmNewSession = useCallback(
    async (config: {
      workingDir: string;
      mode: ClaudeMode;
      model: ClaudeModel;
      group: string;
      existingBranch?: string;
    }) => {
      setSessionLoading(true);
      const sessionId = nanoid();
      let gitResult;
      let gitInfo;
      if (config.mode === "new") {
        gitResult = await window.colmena.git.setup(
          sessionId,
          config.workingDir,
          config.existingBranch,
        );
      } else {
        gitInfo = await window.colmena.git.getInfo(config.workingDir);
      }
      createSession(
        sessionId,
        config.workingDir,
        config.mode,
        config.model,
        config.group,
        gitResult,
        gitInfo,
      );
      setShowNewDialog(false);
      setSessionLoading(false);
    },
    [createSession],
  );

  const handleRenameSession = useCallback(
    (sessionId: string, name: string) => {
      renameSession(sessionId, name);
      const session = sessions.find((s) => s.id === sessionId);
      if (!session) return;
      if (session.status === "exited") {
        if (session.claudeSessionId) {
          window.colmena.session.setClaudeSessionName(
            session.workingDir,
            session.claudeSessionId,
            name,
          );
        }
      } else if (session.activityState !== "running") {
        window.colmena.pty.write(sessionId, `/rename ${name}\r`);
      }
    },
    [sessions, renameSession],
  );

  const handleRequestClose = useCallback((sessionId: string) => {
    setClosingSessionId(sessionId);
  }, []);

  const handleConfirmClose = useCallback(() => {
    if (!closingSessionId) return;
    window.colmena.pty.destroy(closingSessionId);
    window.colmena.pty.destroy(`split-${closingSessionId}`);
    deleteSessionNotes(closingSessionId);
    removeSession(closingSessionId);
    setClosingSessionId(null);
  }, [closingSessionId, removeSession, deleteSessionNotes]);

  const handleStatusChange = useCallback(
    (sessionId: string, status: "running" | "exited") => {
      updateSession(sessionId, { status });
    },
    [updateSession],
  );

  const handleRemoveGroup = useCallback(
    (groupId: string, targetId: string) => {
      if (targetId) moveSessionsToGroup(groupId, targetId);
      removeGroup(groupId);
    },
    [moveSessionsToGroup, removeGroup],
  );

  useKeyboardShortcuts({
    sessions,
    activeSessionId,
    setActiveSession,
    onNewTab: () => setShowNewDialog(true),
    onCloseTab: handleRequestClose,
    onToggleCheatSheet: toggleCheatSheet,
    onToggleDiffPanel: toggleDiffPanel,
    onToggleSplitTerminal: split.toggle,
  });

  const active = sessions.find((s) => s.id === activeSessionId);
  const diffPath = active?.worktreePath || (active?.baseBranch ? active?.workingDir : undefined);
  const closingSession = closingSessionId
    ? sessions.find((s) => s.id === closingSessionId)
    : undefined;
  const activeNotes = activeSessionId ? (notes[activeSessionId] ?? []) : [];

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        width: "100vw",
        overflow: "hidden",
        backgroundColor: "var(--bg)",
      }}
    >
      {sidebarOpen ? (
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={setActiveSession}
          onNewSession={() => setShowNewDialog(true)}
          onCloseSession={handleRequestClose}
          onRenameSession={handleRenameSession}
          onMoveSession={moveSession}
          showCheatSheet={showCheatSheet}
          onToggleCheatSheet={toggleCheatSheet}
          groups={groups}
          onManageGroups={() => setShowSettings(true)}
          onManageHooks={() => setShowHooksDialog(true)}
          width={sidebarWidth}
          onResizeStart={handleSidebarResizeStart}
          onCollapse={() => setSidebarOpen(false)}
        />
      ) : (
        <div
          style={{
            width: 32,
            height: "100%",
            backgroundColor: "var(--surface)",
            borderRight: "1px solid var(--border)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            paddingTop: 14,
            flexShrink: 0,
          }}
        >
          <div
            className="titlebar-drag"
            style={{ height: 52, position: "absolute", top: 0, left: 0, width: 32 }}
          />
          <button
            className="titlebar-no-drag"
            onClick={() => setSidebarOpen(true)}
            title="Expand sidebar"
            style={{
              background: "none",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              fontSize: 16,
              padding: "4px 6px",
              lineHeight: 1,
              marginTop: 10,
            }}
          >
            ›
          </button>
        </div>
      )}

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <TitleBar
          active={active}
          splitOpen={split.isOpen}
          diffPanelOpen={diffPanelOpen}
          showDiffButton={!!(diffPath && active?.baseBranch)}
          notesPanelOpen={notesPanelOpen}
          onToggleSplit={split.toggle}
          onToggleDiff={toggleDiffPanel}
          onToggleNotes={toggleNotesPanel}
        />

        <div style={{ flex: 1, display: "flex", overflow: "hidden" }}>
          <TerminalArea
            sessions={sessions}
            activeSessionId={activeSessionId}
            restored={restored}
            diffPanelOpen={diffPanelOpen}
            diffPath={diffPath}
            activeBranch={active?.baseBranch}
            activeSessionName={active?.name}
            onCloseDiffPanel={() => setDiffPanelOpen(false)}
            onStatusChange={handleStatusChange}
            onNewTab={() => setShowNewDialog(true)}
            splitOpen={split.isOpen}
            splitRatio={split.splitRatio}
            onSplitDrag={split.handleDrag}
            onSetContainerHeight={split.setContainerHeight}
          />

          {notesPanelOpen && (
            <NotesPanel
              sessionId={activeSessionId}
              notes={activeNotes}
              width={notesWidth}
              onAddNote={() => activeSessionId && addNote(activeSessionId)}
              onUpdateNote={(noteId, text) =>
                activeSessionId && updateNote(activeSessionId, noteId, text)
              }
              onDeleteNote={(noteId) => activeSessionId && removeNote(activeSessionId, noteId)}
              onSendNote={(text) =>
                activeSessionId && window.colmena.pty.write(activeSessionId, text)
              }
              onResizeStart={handleNotesResizeStart}
            />
          )}
        </div>
      </div>

      <NewSessionDialog
        open={showNewDialog}
        loading={sessionLoading}
        groups={groups}
        onConfirm={handleConfirmNewSession}
        onCancel={() => setShowNewDialog(false)}
      />

      <CloseSessionDialog
        open={!!closingSessionId}
        sessionName={closingSession?.name || "Session"}
        onConfirm={handleConfirmClose}
        onCancel={() => setClosingSessionId(null)}
      />

      <HooksDialog
        open={showHooksDialog}
        onClose={() => setShowHooksDialog(false)}
        projectDir={active?.workingDir}
      />

      <SettingsPanel
        open={showSettings}
        onClose={() => setShowSettings(false)}
        groups={groups}
        sessions={sessions}
        soundEnabled={soundEnabled}
        onToggleSound={() => toggleSound(!soundEnabled)}
        onAddGroup={addGroup}
        onRenameGroup={renameGroup}
        onRemoveGroup={handleRemoveGroup}
      />
    </div>
  );
}
