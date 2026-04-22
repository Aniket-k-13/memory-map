import React, { useState } from 'react';
import { X, Tag as TagIcon, Users, Plus, Sparkles } from 'lucide-react';
import { db, type Memory } from '../lib/db';
import { motion, AnimatePresence } from 'motion/react';

interface EntryFormProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function EntryForm({ open, onClose, onSuccess }: EntryFormProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [people, setPeople] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [personInput, setPersonInput] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title) return;

    const newMemory: Memory = {
      id: crypto.randomUUID(),
      title,
      description,
      tags,
      people,
      date: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
      synced: 0,
    };

    if (navigator.geolocation) {
      try {
        const pos = await new Promise<GeolocationPosition>((res, rej) => 
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 3000 })
        );
        newMemory.location = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          name: 'Current Location'
        };
      } catch (err) {}
    }

    await db.memories.add(newMemory);
    
    // Reset
    setTitle('');
    setDescription('');
    setTags([]);
    setPeople([]);
    onClose();
    onSuccess?.();
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="relative w-full max-w-xl bg-zinc-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden shadow-[0_30px_60px_-12px_rgba(0,0,0,0.5)]"
          >
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="text-accent" size={18} />
                <h2 className="text-lg font-bold tracking-tight">Capture Experience</h2>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-white/5 rounded-lg transition-colors text-text-muted hover:text-white">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Entity Title</label>
                <input
                  autoFocus
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="New connection..."
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-1 focus:ring-accent focus:border-accent transition-all text-sm font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Descriptive Context</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the experience..."
                  rows={4}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 outline-none focus:ring-1 focus:ring-accent focus:border-accent transition-all text-sm h-32 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Taxonomy</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {tags.map(t => (
                      <span key={t} className="px-2 py-1 bg-white/5 border border-white/10 rounded text-[10px] flex items-center gap-1.5">
                        #{t} <X size={10} className="cursor-pointer hover:text-red-400" onClick={() => setTags(tags.filter(x => x !== t))} />
                      </span>
                    ))}
                  </div>
                  <div className="relative group">
                    <TagIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      value={tagInput}
                      onChange={e => setTagInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && tagInput.trim()) {
                          e.preventDefault();
                          if (!tags.includes(tagInput.trim())) setTags([...tags, tagInput.trim()]);
                          setTagInput('');
                        }
                      }}
                      placeholder="Add tag..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-accent transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold uppercase tracking-widest text-text-muted">Social Nodes</label>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {people.map(p => (
                      <span key={p} className="px-2 py-1 bg-accent/10 border border-accent/20 text-accent rounded text-[10px] flex items-center gap-1.5">
                        {p} <X size={10} className="cursor-pointer hover:text-red-400" onClick={() => setPeople(people.filter(x => x !== p))} />
                      </span>
                    ))}
                  </div>
                  <div className="relative group">
                    <Users size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                    <input
                      value={personInput}
                      onChange={e => setPersonInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && personInput.trim()) {
                          e.preventDefault();
                          if (!people.includes(personInput.trim())) setPeople([...people, personInput.trim()]);
                          setPersonInput('');
                        }
                      }}
                      placeholder="Add person..."
                      className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs outline-none focus:border-accent transition-all"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  className="w-full bg-white text-black font-bold py-4 rounded-xl hover:bg-zinc-200 transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={18} /> Integrate into Graph
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
