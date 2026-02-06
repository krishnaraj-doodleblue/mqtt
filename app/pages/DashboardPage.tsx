import React, { useState, useMemo, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { 
  Menu, Search, Pause, Play, ChevronDown, ChevronRight, ChevronLeft, 
  Activity, Power, Database, MessageSquare, List, Send 
} from 'lucide-react';
import { useMqtt } from '../utils/hooks';
import { MqttConnectionConfig } from '../types';
import { publishSchema, PublishFormData } from '../schema';

interface DashboardPageProps {
  config: MqttConnectionConfig;
  onDisconnect: () => void;
}

interface TreeNode {
  name: string;
  fullName: string;
  children: Map<string, TreeNode>;
  isTopic: boolean;
  messageCount: number;
}

/**
 * Logic to convert flat topic list into a hierarchical tree structure.
 */
const buildTree = (topics: any[]) => {
  const root: TreeNode = { name: 'Root', fullName: '', children: new Map(), isTopic: false, messageCount: 0 };
  
  topics.forEach(topic => {
    const parts = topic.name.split('/');
    let current = root;
    parts.forEach((part: string, index: number) => {
      if (!current.children.has(part)) {
        current.children.set(part, {
          name: part,
          fullName: parts.slice(0, index + 1).join('/'),
          children: new Map(),
          isTopic: false,
          messageCount: 0
        });
      }
      current = current.children.get(part)!;
      if (index === parts.length - 1) {
        current.isTopic = true;
        current.messageCount = topic.messageCount;
      }
    });
  });
  return root;
};

const DashboardPage: React.FC<DashboardPageProps> = ({ config, onDisconnect }) => {
  const { messages, topics, isConnected, publish, error } = useMqtt(config);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set(['$SYS']));
  const [isPaused, setIsPaused] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<'explorer' | 'detail'>('explorer');

  const { register, handleSubmit, setValue, formState: { isValid } } = useForm<PublishFormData>({
    resolver: zodResolver(publishSchema),
    mode: 'onChange'
  });

  const topicTree = useMemo(() => buildTree(topics), [topics]);
  
  const currentTopicMessage = useMemo(() => {
    if (!selectedTopic || isPaused) return null;
    return messages.find(m => m.topic === selectedTopic);
  }, [messages, selectedTopic, isPaused]);

  const toggleNode = useCallback((path: string) => {
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const handlePublish = async (data: PublishFormData) => {
    const success = await publish(data.topic, data.message);
    if (success) setValue('message', '');
  };

  const renderTree = (node: TreeNode, depth: number = 0): React.ReactNode => {
    const children = Array.from(node.children.values()).sort((a, b) => a.name.localeCompare(b.name));
    
    if (depth === 0 && children.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center py-24 opacity-20 text-slate-900" role="status">
          <Database className="w-16 h-16 mb-4" aria-hidden="true" />
          <p className="text-sm font-medium italic">Discovering topics...</p>
        </div>
      );
    }

    return children.map(child => {
      const isExpanded = expandedNodes.has(child.fullName);
      const hasChildren = child.children.size > 0;
      const isSelected = selectedTopic === child.fullName;
      
      if (searchQuery && !child.fullName.toLowerCase().includes(searchQuery.toLowerCase())) return null;

      return (
        <div key={child.fullName}>
          <div 
            role="button"
            aria-expanded={hasChildren ? isExpanded : undefined}
            aria-selected={isSelected}
            tabIndex={0}
            onClick={() => {
              if (hasChildren) toggleNode(child.fullName);
              setSelectedTopic(child.fullName);
              setValue('topic', child.fullName);
              if (window.innerWidth < 1024) setMobileTab('detail');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (hasChildren) toggleNode(child.fullName);
                setSelectedTopic(child.fullName);
                setValue('topic', child.fullName);
              }
            }}
            className={`flex items-center py-1.5 px-3 cursor-pointer rounded transition-all group outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 ${isSelected ? 'bg-cyan-600 text-white shadow-sm' : 'hover:bg-slate-100 text-slate-700'}`}
            style={{ marginLeft: `${depth * 12}px` }}
          >
            <span className="w-5 flex items-center justify-center opacity-40">
              {hasChildren && (isExpanded ? <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" /> : <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />)}
            </span>
            <span className={`text-sm truncate ${hasChildren ? 'font-bold' : 'font-normal'}`}>{child.name}</span>
            {!hasChildren && (
              <span className={`ml-auto text-[10px] ${isSelected ? 'text-cyan-100' : 'text-slate-400'}`} aria-label={`${child.messageCount} messages`}>
                {child.messageCount}
              </span>
            )}
          </div>
          {hasChildren && isExpanded && renderTree(child, depth + 1)}
        </div>
      );
    });
  };

  return (
    <div className="flex flex-col h-screen bg-slate-100 overflow-hidden font-sans antialiased">
      <header className="h-16 bg-[#375A64] flex items-center px-4 md:px-6 gap-6 shrink-0 z-50 text-white shadow-lg" role="banner">
        <button 
          onClick={() => setIsSidebarOpen(!isSidebarOpen)} 
          className="p-2 hover:bg-white/10 rounded-full transition-colors"
          aria-label={isSidebarOpen ? "Close sidebar" : "Open sidebar"}
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-3">
          <div 
            className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.4)]' : 'bg-red-400 animate-pulse'}`}
            aria-label={isConnected ? "Connected" : "Disconnected"}
            title={isConnected ? "Connected" : "Disconnected"}
          />
          <h1 className="text-xl font-light tracking-tight hidden md:block">Explorer Pro</h1>
        </div>
        <div className="flex-1 flex justify-center px-4">
          <div className="relative w-full max-w-2xl group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
            <input 
              type="text" 
              placeholder="Filter discovered topics..." 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Filter topics"
              className="w-full bg-slate-900/40 border-none rounded-lg py-2 pl-10 pr-4 text-sm placeholder:text-slate-500 focus:bg-white focus:text-slate-900 outline-none transition-all shadow-inner"
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
           <button 
             onClick={() => setIsPaused(!isPaused)} 
             className={`p-2 rounded-lg transition-colors ${isPaused ? 'bg-amber-500 text-white shadow-inner' : 'hover:bg-white/10 text-white'}`}
             aria-pressed={isPaused}
             aria-label={isPaused ? "Resume message stream" : "Pause message stream"}
             title={isPaused ? "Resume stream" : "Pause stream"}
           >
             {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
           </button>
           <button 
            onClick={onDisconnect} 
            className="bg-red-500 hover:bg-red-600 px-5 py-2 rounded-lg flex items-center gap-2 text-xs font-bold uppercase tracking-widest shadow-lg active:scale-95 transition-all focus:ring-2 focus:ring-red-400 outline-none"
            aria-label="Disconnect and exit"
           >
             <Power className="w-4 h-4" aria-hidden="true" /> 
             <span className="hidden sm:inline">Exit</span>
           </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        <aside 
          className={`absolute lg:relative z-40 h-full w-72 bg-white border-r border-slate-200 flex flex-col shrink-0 shadow-2xl lg:shadow-none transition-transform duration-300 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:-ml-72'}`}
          aria-hidden={!isSidebarOpen && window.innerWidth < 1024}
        >
          <div className="p-5 border-b flex items-center justify-between bg-slate-50">
            <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Broker Config</h2>
            <button 
              className="p-1 text-slate-400 hover:text-slate-600" 
              onClick={() => setIsSidebarOpen(false)}
              aria-label="Hide sidebar"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 space-y-8 overflow-y-auto scrollbar-thin">
            <div>
              <label className="text-[10px] uppercase text-slate-400 font-bold mb-1 block">Active Endpoint</label>
              <div className="text-sm font-medium text-slate-700 break-all">{config.host}:{config.port}</div>
            </div>
            <div className="pt-6 border-t">
              <h3 className="text-[10px] font-bold uppercase text-slate-400 mb-4 tracking-widest">Session Summary</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">Unique Topics</span>
                  <span className="text-sm font-bold text-slate-800">{topics.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-xs text-slate-500">Buffer Size</span>
                  <span className="text-sm font-bold text-slate-800">{messages.length}</span>
                </div>
              </div>
            </div>
            {error && (
              <div 
                className="p-3 bg-red-50 border border-red-100 rounded text-xs text-red-600 font-medium"
                role="alert"
              >
                {error}
              </div>
            )}
          </div>
        </aside>

        <div className="flex flex-1 flex-col lg:flex-row overflow-hidden bg-white">
          <main 
            className={`flex-1 overflow-y-auto p-4 md:p-6 scrollbar-thin border-r ${mobileTab === 'explorer' ? 'block' : 'hidden lg:block'}`}
            aria-label="Topic Explorer"
          >
             <div className="flex items-center gap-2 mb-6 pb-2 border-b border-slate-100 text-[#375A64]">
               <Database className="w-5 h-5" aria-hidden="true" />
               <h2 className="text-lg font-light">Discovered Topics</h2>
             </div>
             <div className="space-y-0.5" role="tree" aria-label="Topic Tree">
              {renderTree(topicTree)}
             </div>
          </main>

          <aside 
            className={`flex-1 lg:max-w-xl lg:shrink-0 flex flex-col overflow-hidden ${mobileTab === 'detail' ? 'flex' : 'hidden lg:flex'}`}
            aria-label="Topic Details and Actions"
          >
            <section className="p-6 border-b border-slate-200 bg-slate-50/40">
              <h3 className="text-slate-400 text-[10px] uppercase font-bold mb-2 tracking-widest">Active Topic</h3>
              <div 
                className="text-sm text-slate-800 font-mono break-all leading-relaxed bg-white p-3 rounded border border-slate-200 min-h-[3rem] shadow-sm"
                aria-live="polite"
              >
                {selectedTopic || <span className="text-slate-300 italic font-sans text-xs">Select a node from explorer</span>}
              </div>
            </section>

            <section className="flex-1 flex flex-col p-6 min-h-0 bg-white">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-slate-400 text-[10px] uppercase font-bold tracking-widest">Payload Monitor</h3>
                {isPaused && <span className="text-[9px] bg-amber-100 text-amber-600 px-2 py-0.5 rounded uppercase font-bold tracking-tighter" role="status">Monitoring Paused</span>}
              </div>
              <div 
                className="flex-1 bg-white border border-slate-200 text-slate-800 p-5 rounded-lg shadow-sm overflow-y-auto font-mono text-[13px] leading-relaxed scrollbar-thin relative selection:bg-slate-100"
                aria-label="Latest Payload Data"
                aria-live="polite"
              >
                {currentTopicMessage ? (
                  <pre className="whitespace-pre-wrap break-all">{currentTopicMessage.payload}</pre>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center opacity-20 text-center py-10" aria-hidden="true">
                    <Activity className="w-12 h-12 mb-3" />
                    <p className="text-sm font-medium italic">Awaiting message data</p>
                  </div>
                )}
              </div>
            </section>

            <section className="p-6 bg-slate-50 border-t border-slate-200">
              <h3 className="text-slate-500 font-bold uppercase text-[10px] tracking-widest mb-4">Command Center</h3>
              <form onSubmit={handleSubmit(handlePublish)} className="space-y-4">
                <div className="relative">
                   <label htmlFor="publish-topic" className="text-[9px] font-bold text-slate-400 uppercase absolute -top-2 left-2 px-1 bg-slate-50 z-10">Target Path</label>
                   <input 
                    id="publish-topic"
                    {...register('topic')} 
                    placeholder="e.g. iot/sensors/light/cmd" 
                    className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:border-[#375A64] outline-none transition-all shadow-sm focus:ring-1 focus:ring-[#375A64]" 
                   />
                </div>
                <div className="relative">
                  <label htmlFor="publish-message" className="sr-only">Message Content</label>
                  <textarea 
                    id="publish-message"
                    {...register('message')} 
                    className="w-full h-32 md:h-40 bg-white border border-slate-200 rounded-md p-4 font-mono text-sm outline-none resize-none focus:border-[#375A64] shadow-inner focus:ring-1 focus:ring-[#375A64]" 
                    placeholder="Message content..." 
                  />
                  <button 
                    type="submit" 
                    disabled={!isValid || !isConnected} 
                    className={`absolute bottom-4 right-4 px-8 py-2.5 rounded-lg text-white text-[10px] font-bold uppercase tracking-widest shadow-lg active:scale-95 transition-all flex items-center gap-2 focus:ring-2 focus:ring-[#375A64] focus:ring-offset-2 outline-none ${isValid && isConnected ? 'bg-[#375A64] hover:bg-[#2c4951]' : 'bg-slate-300 cursor-not-allowed'}`}
                  >
                    <Send className="w-3.5 h-3.5" aria-hidden="true" /> Publish Now
                  </button>
                </div>
              </form>
            </section>
          </aside>
        </div>
      </div>

      <nav className="lg:hidden h-16 bg-white border-t border-slate-200 flex shrink-0 divide-x" role="tablist">
        <button 
          role="tab"
          aria-selected={mobileTab === 'explorer'}
          onClick={() => setMobileTab('explorer')} 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${mobileTab === 'explorer' ? 'text-[#375A64] bg-slate-50 font-bold' : 'text-slate-400'}`}
        >
          <List className="w-6 h-6" aria-hidden="true" />
          <span className="text-[10px] uppercase">Explorer</span>
        </button>
        <button 
          role="tab"
          aria-selected={mobileTab === 'detail'}
          onClick={() => setMobileTab('detail')} 
          className={`flex-1 flex flex-col items-center justify-center gap-1 transition-colors ${mobileTab === 'detail' ? 'text-[#375A64] bg-slate-50 font-bold' : 'text-slate-400'}`}
        >
          <MessageSquare className="w-6 h-6" aria-hidden="true" />
          <span className="text-[10px] uppercase">Details</span>
        </button>
      </nav>
    </div>
  );
};

export default DashboardPage;
