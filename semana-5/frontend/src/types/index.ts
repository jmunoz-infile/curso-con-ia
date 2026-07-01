// User & Auth
export type UserRole = 'admin' | 'project_manager' | 'developer' | 'viewer';

export interface User {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  team_id: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface AuthState {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  error: string | null;
}

// Team
export interface Team {
  id: string;
  name: string;
  description: string | null;
  created_by: string;
  members: string[];
  created_at: string;
  updated_at: string;
}

// Project
export interface Project {
  id: string;
  name: string;
  description: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  status: 'active' | 'archived';
  team_id: string;
}

// Sprint
export type SprintStatus = 'planned' | 'active' | 'completed';

export interface Sprint {
  id: string;
  name: string;
  project_id: string;
  start_date: string;
  end_date: string;
  status: SprintStatus;
  created_at: string;
  updated_at: string;
}

// Tag
export interface Tag {
  id: string;
  name: string;
  color: string;
  project_id: string;
  created_at: string;
}

// Task
export type TaskStatus = 'todo' | 'in_progress' | 'in_review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Task {
  id: string;
  title: string;
  description: string;
  project_id: string;
  sprint_id: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  assigned_to: string | null;
  created_by: string;
  parent_task_id: string | null;
  due_date: string | null;
  tags: string[];
  created_at: string;
  updated_at: string;
  order: number;
}

// Comment
export interface Comment {
  id: string;
  task_id: string;
  author_id: string;
  content: string;
  created_at: string;
  updated_at: string | null;
  likes_count: number;
  user_liked?: boolean;
}

// Audit Log
export type AuditAction = 'created' | 'updated' | 'deleted' | 'moved';
export type AuditEntityType = 'task' | 'project' | 'sprint' | 'comment';

export interface AuditLog {
  id: string;
  entity_type: AuditEntityType;
  entity_id: string;
  action: AuditAction;
  changed_by: string;
  changes: Record<string, { old_value: unknown; new_value: unknown }>;
  timestamp: string;
}

// API Response
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// WebSocket Events
export type WebSocketEventType =
  | 'task.updated'
  | 'task.created'
  | 'task.deleted'
  | 'comment.added'
  | 'sprint.updated'
  | 'user.online'
  | 'user.offline';

export interface WebSocketEvent<T = unknown> {
  type: WebSocketEventType;
  data: T;
  timestamp: string;
  client_id?: string;
}

// Form Inputs
export interface LoginInput {
  email: string;
  password: string;
}

export interface SignupInput extends LoginInput {
  full_name: string;
}

export interface CreateProjectInput {
  name: string;
  description: string;
  team_id: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  project_id: string;
  priority?: TaskPriority;
  assigned_to?: string | null;
  sprint_id?: string | null;
  tags?: string[];
  due_date?: string | null;
}

export interface UpdateTaskInput extends Partial<CreateTaskInput> {
  id: string;
  status?: TaskStatus;
}

export interface CreateCommentInput {
  task_id: string;
  content: string;
}

export interface CreateSprintInput {
  name: string;
  project_id: string;
  start_date: string;
  end_date: string;
}

// UI State
export interface NotificationState {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number;
}

export interface FilterState {
  projectId: string | null;
  sprintId: string | null;
  assignedTo: string | null;
  status: TaskStatus | null;
  priority: TaskPriority | null;
  tags: string[];
}
