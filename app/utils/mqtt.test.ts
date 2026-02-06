
// Import Jest globals to satisfy TypeScript in ESM environment
import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { MqttService } from './mqtt';
import mqtt from 'mqtt';

jest.mock('mqtt', () => ({
  connect: jest.fn(() => ({
    on: jest.fn(),
    subscribe: jest.fn(),
    publish: jest.fn(),
    end: jest.fn(),
    connected: false
  }))
}));

describe('MqttService', () => {
  let mqttService: MqttService;

  beforeEach(() => {
    mqttService = new MqttService();
    jest.clearAllMocks();
  });

  it('should build the correct WebSocket URL for mqtt:// protocol', () => {
    const config: any = {
      protocol: 'mqtt://',
      host: 'localhost',
      port: 8083,
      basePath: 'mqtt',
      validateCertificate: false
    };

    mqttService.connect(config);
    
    // mqtt:// should be converted to ws:// in browser
    expect(mqtt.connect).toHaveBeenCalledWith(
      'ws://localhost:8083/mqtt',
      expect.any(Object)
    );
  });

  it('should build the correct WebSocket URL for mqtts:// protocol', () => {
    const config: any = {
      protocol: 'mqtts://',
      host: 'broker.com',
      port: 8084,
      basePath: '/custom/path',
      validateCertificate: true
    };

    mqttService.connect(config);
    
    // mqtts:// should be converted to wss:// in browser
    expect(mqtt.connect).toHaveBeenCalledWith(
      'wss://broker.com:8084/custom/path',
      expect.objectContaining({ rejectUnauthorized: true })
    );
  });

  it('should reject publish if not connected', async () => {
    await expect(mqttService.publish('test', 'msg')).rejects.toThrow('Client not connected');
  });
});