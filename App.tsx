import React, { useState, useEffect } from 'react';
import { ConnectionPageUI } from './app/pages/ConnectionPage';
import DashboardPage from './app/pages/DashboardPage';
import { MqttConnectionConfig } from './app/types';
import { mqttService } from './app/utils/mqtt';

/**
 * Root Application Entry
 * Orchestrates navigation and handles pre-connection validation.
 */
const App: React.FC = () => {
  const [config, setConfig] = useState<MqttConnectionConfig | null>(null);
  const [view, setView] = useState<'connection' | 'dashboard'>('connection');
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  // Hydrate session from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('active_mqtt_config');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setConfig(parsed);
        setView('dashboard');
      } catch (e) {
        localStorage.removeItem('active_mqtt_config');
      }
    }
  }, []);

  const handleConnectAttempt = (newConfig: MqttConnectionConfig) => {
    setIsConnecting(true);
    setConnectionError(null);

    let attemptActive = true;

    // Set a 15-second safety timeout for the connection attempt
    const timeoutId = setTimeout(() => {
      if (attemptActive) {
        attemptActive = false;
        setConnectionError("Connection timed out. Please check your broker host, port, and network (15s limit reached).");
        setIsConnecting(false);
        mqttService.disconnect();
      }
    }, 15000);

    // One-time listeners for the initial connection attempt
    mqttService.onConnect(() => {
      if (!attemptActive) return;
      attemptActive = false;
      clearTimeout(timeoutId);
      setIsConnecting(false);
      setConnectionError(null);
      localStorage.setItem('active_mqtt_config', JSON.stringify(newConfig));
      setConfig(newConfig);
      setView('dashboard');
    });

    mqttService.onError((err) => {
      if (!attemptActive) return;
      attemptActive = false;
      clearTimeout(timeoutId);
      setConnectionError(err.message || "Failed to establish connection with the broker.");
      setIsConnecting(false);
      mqttService.disconnect();
    });

    mqttService.connect(newConfig);
  };

  const handleDisconnect = () => {
    localStorage.removeItem('active_mqtt_config');
    mqttService.disconnect();
    setConfig(null);
    setView('connection');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex flex-col antialiased selection:bg-cyan-100">
      <main className="flex-1 flex flex-col">
        {view === 'connection' || !config ? (
          <ConnectionPageUI 
            onConnect={handleConnectAttempt} 
            isConnecting={isConnecting}
            externalError={connectionError}
          />
        ) : (
          <DashboardPage config={config} onDisconnect={handleDisconnect} />
        )}
      </main>
    </div>
  );
};

export default App;