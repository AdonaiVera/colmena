export type SessionStatus = "running" | "exited";
export type ActivityState = "idling" | "running" | "finished" | "needs_input";
export type ClaudeMode = "new" | "continue" | "resume";
export type ClaudeModel = "default" | "sonnet" | "opus" | "haiku";

export const CLAUDE_MODES = [
  { value: "new" as const, label: "New session", desc: "Start fresh" },
  {
    value: "continue" as const,
    label: "Continue",
    desc: "Continue last conversation in this folder",
  },
  {
    value: "resume" as const,
    label: "Resume",
    desc: "Pick a previous session to resume",
  },
];

export const CLAUDE_MODELS = [
  { value: "default" as const, label: "Default" },
  { value: "sonnet" as const, label: "Sonnet" },
  { value: "opus" as const, label: "Opus" },
  { value: "haiku" as const, label: "Haiku" },
];

export function buildClaudeCommand(mode: ClaudeMode, model: ClaudeModel): string {
  const parts = ["claude"];
  if (mode === "continue") parts.push("--continue");
  if (mode === "resume") parts.push("--resume");
  if (model !== "default") parts.push("--model", model);
  return parts.join(" ");
}

export interface Session {
  id: string;
  name: string;
  group?: string;
  workingDir: string;
  command: string;
  mode: ClaudeMode;
  model: ClaudeModel;
  status: SessionStatus;
  activityState: ActivityState;
  gitBranch?: string;
  worktreePath?: string;
  baseBranch?: string;
  repoRoot?: string;
  isExistingBranch?: boolean;
  createdAt: number;
  claudeSessionId?: string;
  userSetName?: boolean;
}

export interface PersistedTab {
  id: string;
  name: string;
  group?: string;
  workingDir: string;
  command: string;
  mode: ClaudeMode;
  model: ClaudeModel;
  worktreePath?: string;
  baseBranch?: string;
  repoRoot?: string;
  isExistingBranch?: boolean;
  claudeSessionId?: string;
  userSetName?: boolean;
}

export interface PtyCreateOptions {
  sessionId: string;
  cols: number;
  rows: number;
  workingDir?: string;
  command?: string;
}

export interface GitInfoResult {
  isRepo: boolean;
  repoRoot: string;
  currentBranch: string;
  defaultBranch: string;
}

export interface GitSetupResult {
  success: boolean;
  worktreePath: string;
  branchName: string;
  baseBranch: string;
  repoRoot: string;
  isExistingBranch?: boolean;
  error?: string;
}

export interface GitDiffHunk {
  oldStart: number;
  oldLines: number;
  newStart: number;
  newLines: number;
  header: string;
  content: string;
}

export interface GitDiffFile {
  filePath: string;
  status: "added" | "modified" | "deleted" | "renamed";
  oldPath?: string;
  hunks: GitDiffHunk[];
  originalContent: string;
  modifiedContent: string;
}

export interface Group {
  id: string;
  label: string;
}

export const DEFAULT_GROUPS: Group[] = [
  { id: "focus", label: "Focus" },
  { id: "sleep", label: "Sleep" },
  { id: "research", label: "Research" },
  { id: "archive", label: "Archive" },
];

export type HookEvent =
  | "PreToolUse"
  | "PostToolUse"
  | "Stop"
  | "UserPromptSubmit"
  | "Notification"
  | "PermissionRequest"
  | "SubagentStop"
  | "SubagentToolUse";

export type HooksScope = "user" | "project";

export interface ClaudeHookCommand {
  type: string;
  command: string;
}

export interface ClaudeHookRule {
  matcher: string;
  hooks: ClaudeHookCommand[];
}

export interface ClaudeSettingsData {
  presets: Record<string, boolean>;
  denyRules: string[];
  customHooks: Record<string, ClaudeHookRule[]>;
}

export interface Note {
  id: string;
  text: string;
}

export interface IpcChannels {
  "pty:create": (opts: PtyCreateOptions) => void;
  "pty:write": (sessionId: string, data: string) => void;
  "pty:resize": (sessionId: string, cols: number, rows: number) => void;
  "pty:destroy": (sessionId: string) => void;
  "pty:data": (sessionId: string, data: string) => void;
  "pty:exit": (sessionId: string, exitCode: number) => void;
  "pty:activity": (sessionId: string, state: ActivityState) => void;
  "git:setup": (
    sessionId: string,
    workingDir: string,
    existingBranch?: string,
  ) => Promise<GitSetupResult>;
  "git:listBranches": (workingDir: string) => Promise<string[]>;
  "git:cleanup": (
    sessionId: string,
    repoRoot: string,
    worktreePath: string,
    branchName: string,
    isExistingBranch?: boolean,
  ) => Promise<void>;
  "git:getInfo": (workingDir: string) => Promise<GitInfoResult>;
  "git:getBranch": (workingDir: string) => Promise<string | null>;
  "git:getDiff": (worktreePath: string, baseBranch: string) => Promise<GitDiffFile[]>;
  "git:revertFile": (
    worktreePath: string,
    filePath: string,
    baseBranch: string,
  ) => Promise<boolean>;
  "git:revertHunk": (
    worktreePath: string,
    filePath: string,
    hunkIndex: number,
    baseBranch: string,
  ) => Promise<boolean>;
  "git:writeFile": (worktreePath: string, filePath: string, content: string) => Promise<boolean>;
  "session:syncName": (colmenaId: string, claudeSessionId: string, name: string) => void;
  "session:getClaudeSessionName": (
    workingDir: string,
    claudeSessionId: string,
  ) => Promise<string | null>;
  "session:setClaudeSessionName": (
    workingDir: string,
    claudeSessionId: string,
    name: string,
  ) => void;
  "settings:getSoundEnabled": () => Promise<boolean>;
  "settings:setSoundEnabled": (enabled: boolean) => void;
  "groups:load": () => Promise<Group[]>;
  "groups:save": (groups: Group[]) => void;
  "claude-settings:load": (scope: HooksScope, projectDir?: string) => Promise<ClaudeSettingsData>;
  "claude-settings:save": (
    data: ClaudeSettingsData,
    scope: HooksScope,
    projectDir?: string,
  ) => void;
}
