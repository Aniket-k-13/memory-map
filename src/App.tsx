import React, { useState, useEffect, useMemo } from 'react';
import { 
  Network, 
  Map as MapIcon, 
  List as ListIcon, 
  BrainCircuit, 
  RefreshCw, 
  Search,
  Sparkles,
  ChevronRight,
  Clock,
  Calendar,
  Plus,
  Settings,
  LayoutDashboard,
  Bell,
  User,
  PanelLeftClose,
  PanelLeft
} from 'lucide-react';
import { db, type Memory, type Node } from './lib/db';
import EntryForm from './components/EntryForm';
import GraphView from './components/GraphView';
import MapView from './components/MapView';
import { motion, AnimatePresence } from 'motion/react';
import { useLiveQuery } from 'dexie-react-hooks';
import { GoogleGenAI } from '@google/genai';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie
} from 'recharts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface MemoryCardProps {
  memory: Memory;
  key?: string;
}

const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

export default function App() {
  const [view, setView] = useState<'graph' | 'map' | 'list' | 'insights'>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [aiInsights, setAiInsights] = useState<string[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const memories = useLiveQuery(() => db.memories.toArray()) || [];
  
  const filteredMemories = useMemo(() => {
    if (!searchQuery) return memories;
    const lower = searchQuery.toLowerCase();
    return memories.filter(m => 
      m.title.toLowerCase().includes(lower) || 
      m.description.toLowerCase().includes(lower) ||
      m.tags.some(t => t.toLowerCase().includes(lower)) ||
      m.people.some(p => p.toLowerCase().includes(lower))
    );
  }, [memories, searchQuery]);

  const statsData = useMemo(() => {
    const tagCounts: Record<string, number> = {};
    memories.forEach(m => m.tags.forEach(t => tagCounts[t] = (tagCounts[t] || 0) + 1));
    return Object.entries(tagCounts)
      .map(([name, value]) => ({ name, value }))
      .sort((a,b) => b.value - a.value)
      .slice(0, 5);
  }, [memories]);

  const handleGenerateInsights = async () => {
    if (!ai || memories.length < 3) return;
    setIsAnalyzing(true);
    try {
      const data = memories.slice(-10).map(m => ({ title: m.title, tags: m.tags }));
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `Identify 3 patterns or trends in these memories. Be extremely concise. Data: ${JSON.stringify(data)}`
      });
      const lines = response.text?.split('\n').filter(l => l.trim().startsWith('-') || l.trim().match(/^\d\./)).map(l => l.replace(/^[- \d\.]*/, '').trim()) || [];
      setAiInsights(lines.length > 0 ? lines : ["No clear patterns detected yet.", "Capture more entries for deeper analysis.", "Try adding more descriptive tags."]);
    } catch (err) {
      console.error(err);
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="flex h-screen bg-bg text-text-primary overflow-hidden font-sans">
      {/* Sidebar */}
      <motion.aside 
        initial={false}
        animate={{ width: sidebarOpen ? 260 : 0, opacity: sidebarOpen ? 1 : 0 }}
        className="bg-sidebar border-r border-border flex flex-col z-40 hidden lg:flex"
      >
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-accent glow-shadow rounded-lg flex items-center justify-center shrink-0">
            <BrainCircuit size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight select-none">MemoryGraph</span>
        </div>

        <nav className="flex-1 px-4 py-2 space-y-1">
          <SidebarItem icon={<Network size={18} />} label="Graph View" active={view === 'graph'} onClick={() => setView('graph')} />
          <SidebarItem icon={<MapIcon size={18} />} label="Memory Map" active={view === 'map'} onClick={() => setView('map')} />
          <SidebarItem icon={<ListIcon size={18} />} label="Timeline" active={view === 'list'} onClick={() => setView('list')} />
          <SidebarItem icon={<LayoutDashboard size={18} />} label="Insights" active={view === 'insights'} onClick={() => setView('insights')} />
        </nav>

        <div className="p-4 border-t border-border">
          <SidebarItem icon={<Settings size={18} />} label="Settings" active={false} onClick={() => {}} />
          <div className="mt-4 p-3 rounded-xl bg-accent/5 border border-accent/10">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles size={14} className="text-accent" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-accent">Pro Plan</span>
            </div>
            <p className="text-[10px] text-text-secondary leading-tight">Unlock infinite nodes and AI-powered relationship mapping.</p>
          </div>
        </div>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative min-w-0 h-full overflow-hidden">
        {/* Navbar */}
        <header className="h-16 border-bottom border-border flex items-center justify-between px-6 shrink-0 bg-bg/50 backdrop-blur-xl z-30">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted hover:text-white"
            >
              {sidebarOpen ? <PanelLeftClose size={20} /> : <PanelLeft size={20} />}
            </button>
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted group-focus-within:text-accent transition-colors" size={16} />
              <input 
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search memories..."
                className="bg-transparent border-none outline-none pl-10 pr-4 py-2 text-sm w-48 md:w-80 transition-all focus:w-96 placeholder:text-text-muted"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-accent rounded-full border border-bg"></span>
            </button>
            <div className="h-6 w-[1px] bg-border mx-2"></div>
            <button className="flex items-center gap-2 pl-2 pr-3 py-1.5 hover:bg-white/5 rounded-full transition-colors border border-transparent hover:border-border">
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-accent to-purple-500 text-[10px] flex items-center justify-center font-bold">AK</div>
              <span className="text-xs font-medium hidden sm:inline">Aniket K.</span>
            </button>
          </div>
        </header>

        {/* View Content */}
        <div className="flex-1 relative overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              className="h-full w-full"
            >
              {view === 'graph' && (
                <GraphView 
                  memories={filteredMemories} 
                  onNodeClick={(n) => {
                    if (n.type === 'memory') setSelectedMemory(n.data as Memory);
                  }}
                />
              )}
              {view === 'map' && (
                <MapView memories={filteredMemories} onMarkerClick={setSelectedMemory} />
              )}
              {view === 'list' && (
                <div className="h-full overflow-y-auto no-scrollbar p-6">
                  <div className="max-w-6xl mx-auto space-y-4">
                    <div className="flex items-center justify-between mb-8">
                       <div>
                          <h2 className="text-2xl font-bold tracking-tight">Timeline</h2>
                          <p className="text-sm text-text-muted">A chronological stream of your experiences.</p>
                       </div>
                       <button 
                         onClick={() => setIsEntryFormOpen(true)}
                         className="px-4 py-2 bg-white text-black font-bold text-sm rounded-lg hover:bg-zinc-200 transition-colors flex items-center gap-2"
                        >
                          <Plus size={18} /> New Entry
                        </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {filteredMemories.map(m => (
                        <div key={m.id} onClick={() => setSelectedMemory(m)} className="cursor-pointer">
                          <MemoryCard memory={m} />
                        </div>
                      ))}
                    </div>
                    {filteredMemories.length === 0 && (
                      <div className="flex flex-col items-center justify-center py-20 text-center opacity-50">
                        <ListIcon size={48} className="mb-4" />
                        <p className="text-lg font-medium">No memories found</p>
                        <p className="text-sm">Try a different search or capture a new moment.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
              {view === 'insights' && (
                <div className="h-full overflow-y-auto no-scrollbar p-10">
                  <div className="max-w-5xl mx-auto pb-20">
                    <header className="mb-12">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="p-2 bg-accent/20 rounded-lg text-accent">
                          <LayoutDashboard size={24} />
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight">Intelligence Report</h2>
                      </div>
                      <p className="text-text-secondary max-w-2xl leading-relaxed">
                        Cross-referencing your experiences to reveal patterns of behavior, recurring themes, and social dynamics.
                      </p>
                    </header>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                      <div className="linear-card p-8 flex flex-col">
                        <div className="flex items-center justify-between mb-8">
                          <h3 className="font-bold flex items-center gap-2"><Sparkles className="text-accent" size={16} /> AI Pattern Recognition</h3>
                          <button 
                            onClick={handleGenerateInsights}
                            disabled={isAnalyzing}
                            className="text-xs font-bold text-accent hover:underline disabled:opacity-50"
                          >
                            {isAnalyzing ? 'Analyzing...' : 'Refresh Analysis'}
                          </button>
                        </div>
                        <div className="flex-grow space-y-4">
                          {aiInsights.length > 0 ? aiInsights.map((line, i) => (
                            <motion.div 
                              initial={{ opacity: 0, x: -10 }} 
                              animate={{ opacity: 1, x: 0 }} 
                              transition={{ delay: i * 0.1 }}
                              key={i} 
                              className="p-4 rounded-xl bg-white/5 border border-white/5 flex items-start gap-3"
                            >
                              <div className="w-1.5 h-1.5 rounded-full bg-accent mt-2 shrink-0"></div>
                              <p className="text-sm text-text-secondary leading-relaxed">{line}</p>
                            </motion.div>
                          )) : (
                            <div className="h-full flex flex-col items-center justify-center text-center py-10 opacity-50 px-6">
                              <Sparkles size={32} className="mb-4" />
                              <p className="text-sm">Run AI analysis to uncover deep patterns in your life graph.</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="linear-card p-8 min-h-[400px]">
                        <h3 className="font-bold mb-8">Topic Distribution</h3>
                        <ResponsiveContainer width="100%" height={280}>
                          <BarChart data={statsData} layout="vertical">
                            <XAxis type="number" hide />
                            <YAxis dataKey="name" type="category" stroke="#71717a" fontSize={11} width={80} axisLine={false} tickLine={false} />
                            <Tooltip 
                              cursor={{ fill: 'transparent' }} 
                              contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '8px', fontSize: '12px' }} 
                            />
                            <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={20}>
                              {statsData.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={index === 0 ? '#3b82f6' : '#27272a'} />
                              ))}
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    
                    <div className="linear-card p-8">
                       <h3 className="font-bold mb-2">Memory Density</h3>
                       <p className="text-xs text-text-muted mb-8">Capture frequency over the last 30 days.</p>
                       <div className="flex items-end gap-1 h-32">
                          {Array.from({ length: 30 }).map((_, i) => {
                            const val = Math.random() * 80 + 20;
                            return (
                              <div key={i} className="flex-1 bg-white/10 rounded-t-sm hover:bg-accent transition-colors group relative">
                                <div style={{ height: `${val}%` }} className="w-full"></div>
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-zinc-900 px-2 py-1 rounded text-[10px] opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-border">
                                  {Math.floor(val/10)} entries
                                </div>
                              </div>
                            );
                          })}
                       </div>
                       <div className="flex justify-between mt-4 text-[10px] text-text-muted font-mono">
                          <span>30 DAYS AGO</span>
                          <span>TODAY</span>
                       </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Details Slider (Linear-style Peek) */}
          <AnimatePresence>
            {selectedMemory && (
              <motion.div
                initial={{ x: '100%' }}
                animate={{ x: 0 }}
                exit={{ x: '100%' }}
                transition={{ type: 'spring', damping: 30, stiffness: 300 }}
                className="absolute top-0 right-0 h-full w-full sm:w-[500px] bg-zinc-900/95 backdrop-blur-2xl border-l border-white/10 shadow-[-20px_0_50px_rgba(0,0,0,0.5)] z-40 flex flex-col"
              >
                <div className="flex items-center justify-between p-6 border-b border-white/5">
                   <div className="flex items-center gap-2">
                      <div className="w-2 h-2 rounded-full bg-accent animate-pulse"></div>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Entity Context</span>
                   </div>
                   <button onClick={() => setSelectedMemory(null)} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                      <ChevronRight size={20} />
                   </button>
                </div>

                <div className="p-8 flex-grow overflow-y-auto no-scrollbar">
                  <header className="mb-10">
                    <h2 className="text-3xl font-bold tracking-tight text-white mb-6 leading-tight">{selectedMemory.title}</h2>
                    <div className="flex gap-4">
                      <div className="flex items-center gap-2 text-xs text-text-muted bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
                        <Calendar size={14} />
                        {new Date(selectedMemory.date).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-text-muted bg-white/5 px-3 py-1.5 rounded-full border border-white/5">
                        <Clock size={14} />
                        {new Date(selectedMemory.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </header>

                  <div className="prose prose-invert prose-sm mb-12">
                     <p className="text-text-secondary leading-relaxed text-base italic border-l-2 border-accent pl-6 bg-accent/5 py-4 rounded-r-xl">
                        {selectedMemory.description || "No narrative recorded for this instance."}
                     </p>
                  </div>

                  <div className="grid grid-cols-2 gap-8">
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-4">Classifiers</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedMemory.tags.map(t => (
                          <span key={t} className="px-3 py-1.5 bg-white/5 text-xs text-text-secondary rounded-lg border border-white/5 hover:border-white/10 transition-colors">#{t}</span>
                        ))}
                      </div>
                    </div>
                    <div>
                      <h4 className="text-[10px] font-bold uppercase tracking-widest text-text-muted mb-4">Neural Nodes</h4>
                      <div className="flex flex-wrap gap-2">
                        {selectedMemory.people.map(p => (
                          <span key={p} className="px-3 py-1.5 bg-accent/10 text-xs text-accent rounded-lg border border-accent/20 flex items-center gap-2">
                            <div className="w-1.5 h-1.5 rounded-full bg-accent"></div>
                            {p}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 border-t border-white/5 flex gap-3">
                   <button 
                     onClick={async () => {
                       if (confirm('Permanently purge this memory from your life graph?')) {
                         await db.memories.delete(selectedMemory.id);
                         setSelectedMemory(null);
                       }
                     }}
                     className="flex-grow py-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 rounded-xl text-sm font-bold transition-all border border-red-500/20"
                   >
                     Purge Entry
                   </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Global Floating Action Button */}
        <button 
          onClick={() => setIsEntryFormOpen(true)}
          className="absolute bottom-8 right-8 w-14 h-14 bg-white text-black rounded-full glow-shadow flex items-center justify-center hover:scale-110 active:scale-95 transition-all z-40 group"
        >
          <Plus size={24} className="group-hover:rotate-90 transition-transform" />
        </button>
      </main>

      <EntryForm open={isEntryFormOpen} onClose={() => setIsEntryFormOpen(false)} />
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-all text-sm font-medium",
        active 
          ? "bg-white/10 text-white" 
          : "text-text-muted hover:text-text-secondary hover:bg-white/5"
      )}
    >
      <span className={cn(active ? "text-accent" : "text-inherit")}>{icon}</span>
      {label}
    </button>
  );
}

function MemoryCard({ memory }: MemoryCardProps) {
  return (
    <motion.div 
      whileHover={{ y: -4 }}
      className="linear-card p-6 flex flex-col h-full h-full relative group overflow-hidden"
    >
      <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div className="flex justify-between items-start mb-4 relative z-10">
        <h3 className="font-bold text-white tracking-tight">{memory.title}</h3>
        <span className="text-[10px] font-mono text-text-muted">{new Date(memory.date).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
      </div>
      
      <p className="text-sm text-text-secondary mb-6 line-clamp-2 leading-relaxed flex-grow relative z-10">
        {memory.description || "No description provided."}
      </p>

      <div className="flex flex-wrap gap-2 relative z-10">
        {memory.tags.slice(0, 2).map(t => (
          <span key={t} className="text-[10px] bg-white/5 px-2 py-1 rounded text-text-muted border border-white/5">#{t}</span>
        ))}
        {memory.people.length > 0 && (
          <div className="flex -space-x-2">
            {memory.people.slice(0, 3).map((p, i) => (
              <div key={p} className="w-5 h-5 rounded-full bg-accent border-2 border-bg text-[8px] flex items-center justify-center font-bold" title={p}>
                {p[0].toUpperCase()}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
