// utils/validation.js
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const createNoteSchema = z.object({
  title: z.string().min(1, 'Title is required').max(300),
  content: z.string().max(20000).optional().nullable(),
});

export const updateNoteSchema = z
  .object({
    title: z.string().min(1).max(300).optional(),
    content: z.string().max(20000).optional().nullable(),
  })
  .refine((d) => d.title !== undefined || d.content !== undefined, {
    message: 'Provide at least title or content to update',
  });

export const inviteUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['Admin', 'Member']).optional().default('Member'),
  name: z.string().max(200).optional().nullable(),
});

export const paginationSchema = z.object({
  page: z.string().optional(), // we'll parse to int later
  limit: z.string().optional(),
});
