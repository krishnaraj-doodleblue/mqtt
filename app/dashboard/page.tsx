
"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import DashboardPage from '../pages/DashboardPage';
import { MqttConnectionConfig } from '../types';

export default function DashboardRoute() {
  const router = useRouter();
  const [config, setConfig] = useState<MqttConnectionConfig | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('active_mqtt_config');
    if (!stored) {
      router.push('/');
    } else {
      setConfig(JSON.parse(stored));
    }
  }, [router]);

  const handleDisconnect = () => {
    localStorage.removeItem('active_mqtt_config');
    router.push('/');
  };

  if (!config) return null;

  return <DashboardPage config={config} onDisconnect={handleDisconnect} />;
}
