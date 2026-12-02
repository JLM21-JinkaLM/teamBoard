export type Role = 'admin' | 'member';
export type Priority = 'low' | 'medium' | 'high' | 'urgent';

export interface User {
  id: string;
  name: string;
  email: string;
  avatarColor: string;
}

export interface Member {
  user: User;
  role: Role;
}

export interface Board {
  id: string;
  title: string;
  description: string;
  color: string;
  owner: string;
  members: Member[];
  createdAt: string;
  updatedAt: string;
  taskCount?: number;
  role?: Role;
}

export interface Column {
  id: string;
  board: string;
  title: string;
  position: number;
}

export interface Task {
  id: string;
  board: string;
  column: string;
  title: string;
  description: string;
  priority: Priority;
  labels: string[];
  assignees: User[];
  dueDate: string | null;
  position: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface BoardDetail {
  board: Board;
  columns: Column[];
  tasks: Task[];
  role: Role;
}

export interface Activity {
  id: string;
  board: string;
  actor: User;
  action: string;
  message: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

/** Fields the client may change on a task. Assignees are sent as user ids. */
export interface TaskPatch {
  columnId?: string;
  position?: number;
  title?: string;
  description?: string;
  priority?: Priority;
  labels?: string[];
  assignees?: string[];
  dueDate?: string | null;
}

export type BoardEvent =
  | { type: 'board:updated'; payload: Board }
  | { type: 'board:deleted'; payload: { id: string } }
  | { type: 'member:removed'; payload: { userId: string } }
  | { type: 'column:created' | 'column:updated'; payload: Column }
  | { type: 'column:deleted'; payload: { id: string } }
  | { type: 'task:created' | 'task:updated'; payload: Task }
  | { type: 'task:deleted'; payload: { id: string; columnId: string } }
  | { type: 'activity:created'; payload: Activity };
