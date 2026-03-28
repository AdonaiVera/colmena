import { contextBridge, ipcRenderer } from "electron";

import type {
  PtyCreateOptions,
  PersistedTab,
  GitSetupResult,
  GitInfoResult,
  GitDiffFile,
  ActivityState,
  Group,
  ClaudeSettingsData,
  HooksScope,
  Note,
} from "../shared/types";

const api = {
  pty: {
    create: (opts: PtyCreateOptions) => ipcRenderer.send("pty:create", opts),
    write: (sessionId: string, data: string) => ipcRenderer.send("pty:write", sessionId, data),
    resize: (sessionId: string, cols: number, rows: number) =>
      ipcRenderer.send("pty:resize", sessionId, cols, rows),
    destroy: (sessionId: string) => ipcRenderer.send("pty:destroy", sessionId),
    onData: (callback: (sessionId: string, data: string) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, sessionId: string, data: string) =>
        callback(sessionId, data);
      ipcRenderer.on("pty:data", handler);
      return () => ipcRenderer.removeListener("pty:data", handler);
    },
    onExit: (callback: (sessionId: string, exitCode: number) => void) => {
      const handler = (_event: Electron.IpcRendererEvent, sessionId: string, exitCode: number) =>
        callback(sessionId, exitCode);
      ipcRenderer.on("pty:exit", handler);
      return () => ipcRenderer.removeListener("pty:exit", handler);
    },
    onActivity: (callback: (sessionId: string, state: ActivityState) => void) => {
      const handler = (
        _event: Electron.IpcRendererEvent,
        sessionId: string,
        state: ActivityState,
      ) => callback(sessionId, state);
      ipcRenderer.on("pty:activity", handler);
      return () => ipcRenderer.removeListener("pty:activity", handler);
    },
  },
  store: {
    saveTabs: (tabs: PersistedTab[]) => ipcRenderer.send("store:saveTabs", tabs),
    loadTabs: (): Promise<PersistedTab[]> => ipcRenderer.invoke("store:loadTabs"),
  },
  dialog: {
    openFolder: (): Promise<string | null> => ipcRenderer.invoke("dialog:openFolder"),
  },
  settings: {
    getSoundEnabled: (): Promise<boolean> => ipcRenderer.invoke("settings:getSoundEnabled"),
    setSoundEnabled: (enabled: boolean) => ipcRenderer.send("settings:setSoundEnabled", enabled),
  },
  git: {
    setup: (
      sessionId: string,
      workingDir: string,
      existingBranch?: string,
    ): Promise<GitSetupResult> =>
      ipcRenderer.invoke("git:setup", sessionId, workingDir, existingBranch),
    listBranches: (workingDir: string): Promise<string[]> =>
      ipcRenderer.invoke("git:listBranches", workingDir),
    cleanup: (
      sessionId: string,
      repoRoot: string,
      worktreePath: string,
      branchName: string,
      isExistingBranch?: boolean,
    ): Promise<void> =>
      ipcRenderer.invoke(
        "git:cleanup",
        sessionId,
        repoRoot,
        worktreePath,
        branchName,
        isExistingBranch,
      ),
    getInfo: (workingDir: string): Promise<GitInfoResult> =>
      ipcRenderer.invoke("git:getInfo", workingDir),
    getBranch: (workingDir: string): Promise<string | null> =>
      ipcRenderer.invoke("git:getBranch", workingDir),
    getDiff: (worktreePath: string, baseBranch: string): Promise<GitDiffFile[]> =>
      ipcRenderer.invoke("git:getDiff", worktreePath, baseBranch),
    revertFile: (worktreePath: string, filePath: string, baseBranch: string): Promise<boolean> =>
      ipcRenderer.invoke("git:revertFile", worktreePath, filePath, baseBranch),
    revertHunk: (
      worktreePath: string,
      filePath: string,
      hunkIndex: number,
      baseBranch: string,
    ): Promise<boolean> =>
      ipcRenderer.invoke("git:revertHunk", worktreePath, filePath, hunkIndex, baseBranch),
    writeFile: (worktreePath: string, filePath: string, content: string): Promise<boolean> =>
      ipcRenderer.invoke("git:writeFile", worktreePath, filePath, content),
  },
  groups: {
    load: (): Promise<Group[]> => ipcRenderer.invoke("groups:load"),
    save: (groups: Group[]) => ipcRenderer.send("groups:save", groups),
  },
  claudeSettings: {
    load: (scope: HooksScope, projectDir?: string): Promise<ClaudeSettingsData> =>
      ipcRenderer.invoke("claude-settings:load", scope, projectDir),
    save: (data: ClaudeSettingsData, scope: HooksScope, projectDir?: string) =>
      ipcRenderer.send("claude-settings:save", data, scope, projectDir),
  },
  notes: {
    load: (): Promise<Record<string, Note[]>> => ipcRenderer.invoke("notes:load"),
    save: (sessionId: string, notes: Note[]) => ipcRenderer.send("notes:save", sessionId, notes),
    delete: (sessionId: string) => ipcRenderer.send("notes:delete", sessionId),
  },
  session: {
    onSyncName: (callback: (colmenaId: string, claudeSessionId: string, name: string) => void) => {
      const handler = (
        _event: Electron.IpcRendererEvent,
        colmenaId: string,
        claudeSessionId: string,
        name: string,
      ) => callback(colmenaId, claudeSessionId, name);
      ipcRenderer.on("session:syncName", handler);
      return () => ipcRenderer.removeListener("session:syncName", handler);
    },
    getClaudeSessionName: (workingDir: string, claudeSessionId: string): Promise<string | null> =>
      ipcRenderer.invoke("session:getClaudeSessionName", workingDir, claudeSessionId),
    setClaudeSessionName: (workingDir: string, claudeSessionId: string, name: string): void =>
      ipcRenderer.send("session:setClaudeSessionName", workingDir, claudeSessionId, name),
  },
};

export type ColmenaApi = typeof api;

contextBridge.exposeInMainWorld("colmena", api);
