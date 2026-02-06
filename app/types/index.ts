
export interface MqttConnectionConfig {
  id: string;
  name: string;
  useTls: boolean;
  validateCertificate: boolean;
  host: string;
  port: number;
  basePath: string;
  protocol: 'ws://' | 'wss://' | 'mqtt://' | 'mqtts://';
  username?: string;
  password?: string;
}

export interface MqttMessage {
  id: string;
  topic: string;
  payload: string;
  timestamp: number;
  qos: number;
  retain: boolean;
}

export interface TopicInfo {
  name: string;
  lastMessageAt: number;
  messageCount: number;
}
