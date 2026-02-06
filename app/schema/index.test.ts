
// Import Jest globals to satisfy TypeScript in ESM environment
import { describe, it, expect } from '@jest/globals';
import { connectionSchema, publishSchema } from './index';

describe('Zod Schemas', () => {
  describe('connectionSchema', () => {
    const validData = {
      id: 'test-id',
      name: 'Test Broker',
      useTls: false,
      validateCertificate: false,
      protocol: 'ws://',
      host: 'localhost',
      port: 1883,
      basePath: '/mqtt',
      username: 'user',
      password: 'pass'
    };

    it('should validate a correct connection object', () => {
      const result = connectionSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should fail if name is empty', () => {
      const result = connectionSchema.safeParse({ ...validData, name: '' });
      expect(result.success).toBe(false);
    });

    it('should fail if port is out of range', () => {
      const result = connectionSchema.safeParse({ ...validData, port: 70000 });
      expect(result.success).toBe(false);
    });

    it('should fail if host is missing', () => {
      const result = connectionSchema.safeParse({ ...validData, host: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('publishSchema', () => {
    it('should validate correct publish data', () => {
      const result = publishSchema.safeParse({ topic: 'test/topic', message: 'hello' });
      expect(result.success).toBe(true);
    });

    it('should fail if topic is empty', () => {
      const result = publishSchema.safeParse({ topic: '', message: 'hello' });
      expect(result.success).toBe(false);
    });

    it('should fail if message is empty', () => {
      const result = publishSchema.safeParse({ topic: 'test', message: '' });
      expect(result.success).toBe(false);
    });
  });
});