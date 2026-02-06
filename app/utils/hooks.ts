import { useState, useEffect, useCallback } from 'react';
import { mqttService } from './mqtt';
import { MqttConnectionConfig, MqttMessage, TopicInfo } from '../types';

/**
 * useMqtt Hook
 * Manages the connection lifecycle, message buffering, and topic discovery logic.
 */
export const useMqtt = (config: MqttConnectionConfig | null) => {
  const [messages, setMessages] = useState<MqttMessage[]>([]);
  const [topics, setTopics] = useState<Map<string, TopicInfo>>(new Map());
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!config) return;

    mqttService.onConnect(() => {
      setIsConnected(true);
      setError(null);
    });

    mqttService.onError((err) => {
      setError(err.message);
      setIsConnected(false);
    });

    mqttService.onMessage((msg) => {
      setMessages((prev) => [msg, ...prev].slice(0, 300));
      setTopics((prev: Map<string, TopicInfo>) => {
        const next = new Map<string, TopicInfo>(prev);
        const existing = next.get(msg.topic);
        next.set(msg.topic, {
          name: msg.topic,
          lastMessageAt: msg.timestamp,
          messageCount: (existing ? existing.messageCount : 0) + 1,
        });
        return next;
      });
    });

    mqttService.connect(config);

    return () => {
      mqttService.disconnect();
      setIsConnected(false);
      setMessages([]);
      setTopics(new Map());
    };
  }, [config]);

  const publish = useCallback(async (topic: string, message: string) => {
    try {
      await mqttService.publish(topic, message);
      return true;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  const sortedTopics = Array.from(topics.values()).sort((a: TopicInfo, b: TopicInfo) => 
    b.lastMessageAt - a.lastMessageAt
  );

  return {
    messages,
    topics: sortedTopics,
    isConnected,
    error,
    publish,
  };
};