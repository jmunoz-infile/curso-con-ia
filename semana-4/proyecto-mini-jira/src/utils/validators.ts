import { z } from 'zod';

export const emailSchema = z.string().email('Email inválido');

export const passwordSchema = z
  .string()
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .regex(/[A-Z]/, 'Debe contener una mayúscula')
  .regex(/[0-9]/, 'Debe contener un número')
  .regex(/[!@#$%^&*]/, 'Debe contener un carácter especial');

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Contraseña requerida'),
});

export const signupSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  full_name: z.string().min(2, 'Nombre requerido').max(100),
});

export const createProjectSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').max(100),
  description: z.string().max(500).optional(),
  team_id: z.string().min(1, 'Equipo requerido'),
});

export const createTaskSchema = z.object({
  title: z.string().min(1, 'Título requerido').max(200),
  description: z.string().max(2000).optional(),
  project_id: z.string().min(1, 'Proyecto requerido'),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  assigned_to: z.string().optional().nullable(),
  sprint_id: z.string().optional().nullable(),
  tags: z.array(z.string()).optional(),
  due_date: z.string().optional().nullable(),
});

export const createSprintSchema = z.object({
  name: z.string().min(1, 'Nombre requerido').max(100),
  project_id: z.string().min(1, 'Proyecto requerido'),
  start_date: z.string().refine((date) => !isNaN(new Date(date).getTime()), 'Fecha inválida'),
  end_date: z.string().refine((date) => !isNaN(new Date(date).getTime()), 'Fecha inválida'),
});

export const createCommentSchema = z.object({
  task_id: z.string().min(1),
  content: z.string().min(1, 'Comentario requerido').max(2000),
});
