import React, { useState, useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Save, Power, Eye, EyeOff, ChevronDown, CheckCircle2, Menu, X, AlertCircle, Loader2 } from 'lucide-react';
import { connectionSchema, ConnectionFormData } from '../schema';
import { MqttConnectionConfig } from '../types';

interface ConnectionPageProps {
  onConnect: (config: MqttConnectionConfig) => void;
  isConnecting?: boolean;
  externalError?: string | null;
}

export const ConnectionPageUI: React.FC<ConnectionPageProps> = ({ 
  onConnect, 
  isConnecting = false,
  externalError = null 
}) => {
  const [savedConnections, setSavedConnections] = useState<MqttConnectionConfig[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const { register, handleSubmit, control, reset, watch, getValues, trigger, formState: { isValid } } = useForm<ConnectionFormData>({
    resolver: zodResolver(connectionSchema),
    mode: 'onChange',
    defaultValues: {
      id: Math.random().toString(36).substr(2, 9),
      name: 'Mosquitto Public Test',
      protocol: 'ws://',
      host: 'test.mosquitto.org',
      port: 8080,
      basePath: '/mqtt',
      useTls: false,
      validateCertificate: false,
      username: '',
      password: '',
    },
  });

  const watchValues = watch();

  useEffect(() => {
    const saved = localStorage.getItem('mqtt_connections');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSavedConnections(parsed);
        if (parsed.length > 0 && !selectedId) {
          setSelectedId(parsed[0].id);
          reset(parsed[0]);
        }
      } catch (e) {
        setSavedConnections([]);
      }
    }
  }, [reset, selectedId]);

  const handleSelectConnection = (conn: MqttConnectionConfig) => {
    setSelectedId(conn.id);
    reset(conn);
    setIsSidebarOpen(false);
  };

  const handleAddNew = () => {
    const newId = Math.random().toString(36).substr(2, 9);
    reset({
      id: newId,
      name: 'Mosquitto Public Test',
      protocol: 'ws://',
      host: 'test.mosquitto.org',
      port: 8080,
      basePath: '/mqtt',
      useTls: false,
      validateCertificate: false,
      username: '',
      password: '',
    });
    setSelectedId(newId);
    setIsSidebarOpen(false);
  };

  const handleSave = async () => {
    if (!await trigger()) return;
    const data = getValues();
    const updated = [...savedConnections];
    const index = updated.findIndex(c => c.id === data.id);
    if (index >= 0) updated[index] = data as MqttConnectionConfig;
    else updated.push(data as MqttConnectionConfig);
    setSavedConnections(updated);
    localStorage.setItem('mqtt_connections', JSON.stringify(updated));
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const onSubmit = (data: ConnectionFormData) => onConnect(data as MqttConnectionConfig);

  const inputClass = "w-full py-2 bg-transparent border-b border-slate-300 focus:border-[#375A64] outline-none transition-all text-base text-slate-700 placeholder:text-slate-300 disabled:opacity-50";
  const labelClass = "text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-1 block";

  return (
    <div className="flex flex-col md:flex-row h-screen bg-white font-sans overflow-hidden">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-slate-50 border-b border-slate-200">
        <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600 hover:bg-slate-200 rounded transition-colors"><Menu className="w-6 h-6" /></button>
        <span className="text-lg font-light tracking-tight text-[#375A64]">MQTT Pro</span>
        <button onClick={handleAddNew} className="w-10 h-10 rounded-full bg-amber-400 flex items-center justify-center text-slate-900 shadow-sm active:scale-95"><Plus className="w-6 h-6" /></button>
      </div>

      {/* Sidebar - Connection List */}
      <aside className={`fixed inset-y-0 left-0 z-40 md:relative md:translate-x-0 transform transition-transform duration-300 ease-in-out bg-slate-50 border-r border-slate-200 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} w-80 md:w-72 lg:w-80 flex flex-col`}>
        <div className="p-8 flex items-center gap-4 border-b border-slate-100 bg-white">
          <button onClick={handleAddNew} className="w-12 h-12 rounded-full bg-amber-400 flex items-center justify-center shadow-md hover:bg-amber-500 transition-all text-slate-900 active:scale-95">
            <Plus className="w-8 h-8 stroke-[2.5]" />
          </button>
          <span className="text-xl font-light text-slate-600">Saved</span>
          <button onClick={() => setIsSidebarOpen(false)} className="md:hidden ml-auto p-1 text-slate-400 hover:text-slate-600"><X className="w-6 h-6" /></button>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin divide-y divide-slate-100">
          {savedConnections.length === 0 ? (
            <div className="p-10 text-center text-slate-400 italic text-sm">No connections saved</div>
          ) : (
            savedConnections.map((conn) => (
              <div key={conn.id} onClick={() => !isConnecting && handleSelectConnection(conn)} className={`px-8 py-5 cursor-pointer transition-all ${selectedId === conn.id ? 'bg-white border-l-4 border-l-[#375A64] shadow-sm' : 'hover:bg-white/60 border-l-4 border-l-transparent'} ${isConnecting ? 'cursor-not-allowed opacity-60' : ''}`}>
                <div className="text-lg font-medium text-slate-700 leading-tight">{conn.name}</div>
                <div className="text-xs text-slate-400 mt-1 truncate">{conn.protocol}{conn.host}</div>
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Backdrop for mobile */}
      {isSidebarOpen && <div className="fixed inset-0 bg-slate-900/20 z-30 md:hidden" onClick={() => setIsSidebarOpen(false)} />}

      {/* Main Content Form */}
      <main className="flex-1 flex flex-col bg-white overflow-y-auto scrollbar-thin">
        <div className="max-w-4xl w-full p-8 md:p-16 mx-auto">
          {/* Connection Error Message */}
          {externalError && (
            <div className="mb-8 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h3 className="text-sm font-bold text-red-800 uppercase tracking-wider mb-1">Connection Failed</h3>
                <p className="text-sm text-red-700 leading-relaxed">{externalError}</p>
              </div>
            </div>
          )}

          <header className="mb-12 border-b border-slate-100 pb-8">
            <h1 className="text-4xl font-light text-slate-800 tracking-tight">Setup Broker</h1>
            <p className="mt-4 text-slate-400 font-mono text-sm break-all">
              {watchValues.protocol}{watchValues.host || 'address'}:{watchValues.port}{watchValues.basePath}
            </p>
          </header>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-12">
            <fieldset disabled={isConnecting} className="space-y-12">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
                <div><label className={labelClass}>Connection Name</label><input {...register('name')} className={inputClass} placeholder="My Local Broker" /></div>
                <div className="relative"><label className={labelClass}>Protocol</label>
                  <div className="relative">
                    <select {...register('protocol')} className={`${inputClass} appearance-none pr-8 cursor-pointer`}>
                      <option value="ws://">ws://</option><option value="wss://">wss://</option><option value="mqtt://">mqtt:// (Browser WS)</option><option value="mqtts://">mqtts:// (Browser WSS)</option>
                    </select>
                    <ChevronDown className="absolute right-0 bottom-3 w-4 h-4 text-slate-400 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
                <div><label className={labelClass}>Host Address</label><input {...register('host')} className={inputClass} placeholder="broker.emqx.io" /></div>
                <div><label className={labelClass}>Port</label><input type="number" {...register('port', { valueAsNumber: true })} className={inputClass} /></div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
                <div><label className={labelClass}>Username</label><input {...register('username')} className={inputClass} placeholder="optional" /></div>
                <div className="relative"><label className={labelClass}>Password</label>
                  <div className="relative">
                    <input type={showPassword ? 'text' : 'password'} {...register('password')} className={`${inputClass} pr-10`} placeholder="optional" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-0 bottom-3 text-slate-400 hover:text-slate-600 transition-colors">
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16 items-end">
                <div><label className={labelClass}>Basepath / WS Path</label><input {...register('basePath')} className={inputClass} placeholder="/mqtt" /></div>
                <div className="flex gap-8 justify-between md:justify-end pb-2">
                  <div className="flex flex-col items-center gap-2">
                    <Controller name="validateCertificate" control={control} render={({ field }) => (
                      <div onClick={() => field.onChange(!field.value)} className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${field.value ? 'bg-[#375A64]' : 'bg-slate-200'}`}>
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${field.value ? 'left-7' : 'left-1'}`} />
                      </div>
                    )} />
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">Verify SSL</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <Controller name="useTls" control={control} render={({ field }) => (
                      <div onClick={() => field.onChange(!field.value)} className={`w-12 h-6 rounded-full relative cursor-pointer transition-colors ${field.value ? 'bg-[#375A64]' : 'bg-slate-200'}`}>
                        <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-sm transition-all ${field.value ? 'left-7' : 'left-1'}`} />
                      </div>
                    )} />
                    <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider">TLS Enabled</span>
                  </div>
                </div>
              </div>
            </fieldset>

            <div className="flex flex-col sm:flex-row items-center justify-end pt-12 gap-6">
              <button 
                type="button" 
                onClick={handleSave} 
                disabled={isConnecting}
                className={`w-full sm:w-auto px-12 py-3.5 rounded-lg flex items-center justify-center gap-3 transition-all font-bold uppercase text-xs tracking-widest shadow-md active:scale-95 disabled:opacity-50 ${isSaved ? 'bg-green-100 text-green-700 animate-save' : 'bg-amber-400 text-slate-900 hover:bg-amber-500'}`}
              >
                {isSaved ? <><CheckCircle2 className="w-4 h-4" /> Saved</> : <><Save className="w-4 h-4" /> Save Configuration</>}
              </button>
              <button 
                type="submit" 
                disabled={!isValid || isConnecting} 
                className={`w-full sm:w-auto px-12 py-3.5 bg-[#375A64] text-white rounded-lg flex items-center justify-center gap-3 transition-all font-bold uppercase text-xs tracking-widest shadow-md active:scale-95 ${(!isValid || isConnecting) ? 'opacity-50 cursor-not-allowed' : 'hover:bg-[#2c4951]'}`}
              >
                {isConnecting ? (
                  <><Loader2 className="w-5 h-5 animate-spin" /> Establishing Session...</>
                ) : (
                  <><Power className="w-5 h-5" /> Connect Now</>
                )}
              </button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
};
