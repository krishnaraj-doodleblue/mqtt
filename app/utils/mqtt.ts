import mqtt, { MqttClient, IClientOptions } from 'mqtt';
import { MqttMessage, MqttConnectionConfig } from '../types';

export class MqttService {
  private client: MqttClient | null = null;
  private onMessageCallback?: (msg: MqttMessage) => void;
  private onConnectCallback?: () => void;
  private onErrorCallback?: (err: Error) => void;

  connect(config: MqttConnectionConfig) {
    const { protocol, host, port, basePath, username, password, validateCertificate } = config;
    
    // Ensure we use WebSocket-compatible protocols for the browser
    let finalProtocol = protocol;
    if (protocol === 'mqtt://') finalProtocol = 'ws://';
    if (protocol === 'mqtts://') finalProtocol = 'wss://';

    const cleanPath = basePath.startsWith('/') ? basePath : `/${basePath}`;
    const url = `${finalProtocol}${host}:${port}${cleanPath}`;

    const options: IClientOptions = {
      keepalive: 60,
      protocolId: 'MQTT',
      protocolVersion: 4,
      clean: true,
      reconnectPeriod: 2000,
      connectTimeout: 15 * 1000, // Updated to 15 seconds
      username: username || undefined,
      password: password || undefined,
      rejectUnauthorized: validateCertificate,
    };

    if (this.client) {
      this.client.end(true);
    }

    try {
      this.client = mqtt.connect(url, options);

      this.client.on('connect', () => {
        this.client?.subscribe(['#', '$SYS/#']);
        this.onConnectCallback?.();
      });

      this.client.on('message', (topic, payload, packet) => {
        const msg: MqttMessage = {
          id: `${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          topic,
          payload: payload.toString(),
          timestamp: Date.now(),
          qos: packet.qos as 0 | 1 | 2,
          retain: packet.retain ?? false,
        };
        this.onMessageCallback?.(msg);
      });

      this.client.on('error', (err) => this.onErrorCallback?.(err));
    } catch (e: any) {
      this.onErrorCallback?.(e);
    }
  }

  publish(topic: string, message: string) {
    return new Promise<void>((resolve, reject) => {
      if (!this.client?.connected) return reject(new Error('Client not connected'));
      this.client.publish(topic, message, { qos: 0 }, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }

  onMessage(cb: (msg: MqttMessage) => void) { this.onMessageCallback = cb; }
  onConnect(cb: () => void) { this.onConnectCallback = cb; }
  onError(cb: (err: Error) => void) { this.onErrorCallback = cb; }

  disconnect() {
    if (this.client) {
      this.client.end(true);
      this.client = null;
    }
  }

  get isConnected() { return this.client?.connected ?? false; }
}

export const mqttService = new MqttService();