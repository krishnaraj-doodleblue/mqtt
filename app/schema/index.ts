
import { z } from 'zod';

export const connectionSchema = z.object({
  id: z.string(),
  name: z.string().min(1, 'Connection name is required'),
  useTls: z.boolean(),
  validateCertificate: z.boolean(),
  protocol: z.enum(['ws://', 'wss://', 'mqtt://', 'mqtts://']),
  host: z.string().min(1, 'Host is required'),
  port: z.number().int().min(1).max(65535, 'Invalid port range (1-65535)'),
  basePath: z.string().min(1, 'Base path is required'),
  username: z.string().optional(),
  password: z.string().optional(),
});

export type ConnectionFormData = z.infer<typeof connectionSchema>;

export const publishSchema = z.object({
  topic: z.string().min(1, 'Topic is required'),
  message: z.string().min(1, 'Message cannot be empty'),
});

export type PublishFormData = z.infer<typeof publishSchema>;
