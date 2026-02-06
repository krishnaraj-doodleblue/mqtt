
"use client";

import React from 'react';
import { useRouter } from 'next/navigation';
import { ConnectionPageUI } from './pages/ConnectionPage';
import { MqttConnectionConfig } from './types';

export default function HomeRoute() {
  const router = useRouter();

  const handleConnect = (config: MqttConnectionConfig) => {
    localStorage.setItem('active_mqtt_config', JSON.stringify(config));
    router.push('/dashboard');
  };

  return <ConnectionPageUI onConnect={handleConnect} />;
}
