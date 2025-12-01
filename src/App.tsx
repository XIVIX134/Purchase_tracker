import React, { useState, useEffect } from 'react';
import { 
  Plus, Trash2, Check, ShoppingBag, 
  X, TrendingUp, Moon, Sun, Zap, Link as LinkIcon, Edit2, Smile
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import confetti from 'canvas-confetti';
import EmojiPicker, { type EmojiClickData } from 'emoji-picker-react';
import { search as searchEmoji } from 'node-emoji';

// --- Convex Imports ---
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
// FIX 1: Added 'type' keyword here
import type { Id } from "../convex/_generated/dataModel";

// --- Types ---
interface PurchasingItem {
  _id: Id<"items">; 
  text: string;
  emoji?: string;
  quantity: number;
  price: number;
  link: string;
  completed: boolean;
  createdAt: number;
}

const CUSTOM_EMOJI_MAP: Record<string, string> = {
  'laptop': '💻',
  'hoodie': '🧥',
  'wifi': '🛜',
  'car': '🚗',
  'gym': '🏋️',
  'workout': '💪',
};

// --- Components ---
const StatCard = ({ label, value, icon: Icon, type, delay, isDark }: { 
  label: string; value: string; icon: LucideIcon; type: 'planned' | 'spent'; delay: number; isDark: boolean 
}) => {
  const styles = type === 'planned' 
    ? { gradient: 'bg-linear-to-br from-blue-500 to-cyan-400', shadow: 'shadow-blue-500/30' }
    : { gradient: 'bg-linear-to-br from-pink-500 to-rose-400', shadow: 'shadow-pink-500/30' };

  return (
    <div 
      className={`
        relative overflow-hidden p-4 md:p-6 rounded-4xl border transition-all duration-300 hover:scale-[1.02] animate-entry
        ${isDark ? 'bg-white/5 border-white/10' : 'bg-white/60 border-white/50 shadow-xl shadow-indigo-100/50'}
        glass-panel
      `}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className={`absolute -right-8 -top-8 w-32 h-32 rounded-full blur-3xl opacity-20 ${type === 'planned' ? 'bg-blue-500' : 'bg-pink-500'}`} />
      <div className="flex flex-col h-full justify-between relative z-10">
        <div className="flex justify-between items-start mb-4">
          <div className={`w-10 h-10 md:w-12 md:h-12 rounded-2xl flex items-center justify-center text-white shadow-lg ${styles.gradient} ${styles.shadow}`}>
            <Icon size={24} strokeWidth={3} className="w-5 h-5 md:w-6 md:h-6" />
          </div>
        </div>
        <div>
          <div className={`text-2xl md:text-3xl font-bold tracking-tight mb-1 ${isDark ? 'text-white' : 'text-slate-800'}`}>{value}</div>
          <div className={`text-xs font-bold uppercase tracking-widest opacity-60 ${isDark ? 'text-white' : 'text-slate-600'}`}>{label}</div>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---
function App() {
  const items = useQuery(api.main.getItems) || [];
  const budget = useQuery(api.main.getBudget) ?? 0;

  const addItemMutation = useMutation(api.main.addItem);
  const toggleCompleteMutation = useMutation(api.main.toggleComplete);
  const deleteItemMutation = useMutation(api.main.deleteItem);
  const updateItemMutation = useMutation(api.main.updateItem);
  const clearCompletedMutation = useMutation(api.main.clearCompleted);
  const updateBudgetMutation = useMutation(api.main.updateBudget);

  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [editingItem, setEditingItem] = useState<PurchasingItem | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [isManualEmoji, setIsManualEmoji] = useState(false);

  const [newItem, setNewItem] = useState('');
  const [emoji, setEmoji] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState('');
  const [link, setLink] = useState('');
  const [localBudget, setLocalBudget] = useState<string>('0');

  useEffect(() => {
    setLocalBudget(budget.toString());
  }, [budget]);

  useEffect(() => {
    if (isManualEmoji) return;
    
    const lowerItem = newItem.toLowerCase().trim();
    if (!lowerItem) {
      setEmoji('');
      return;
    }

    // Helper to find best match
    const findBestMatch = (term: string): string | null => {
        // 1. Custom Map
        if (CUSTOM_EMOJI_MAP[term]) return CUSTOM_EMOJI_MAP[term];

        // 2. Node Emoji Search
        const results = searchEmoji(term);
        if (results.length === 0) return null;

        // 3. Strict Filtering
        // Exact match
        const exact = results.find(r => r.name === term);
        if (exact) return exact.emoji;

        // Starts with term (e.g. "pine" -> "pineapple")
        const prefix = results.find(r => r.name.startsWith(term));
        if (prefix) return prefix.emoji;

        // Word boundary match (e.g. "apple" -> "green_apple")
        // We look for `_term` or `_term_` or `term_` (covered by prefix)
        const wordMatch = results.find(r => r.name.includes(`_${term}`));
        if (wordMatch) return wordMatch.emoji;

        return null;
    };

    // Try whole string
    let match = findBestMatch(lowerItem);
    
    // Try last word
    if (!match) {
        const words = lowerItem.split(/\s+/);
        if (words.length > 1) {
            const lastWord = words[words.length - 1];
            match = findBestMatch(lastWord);
            
            // Try singular last word
            if (!match && lastWord.endsWith('s')) {
                match = findBestMatch(lastWord.slice(0, -1));
            }
        } else {
            // Try singular whole word
            if (lowerItem.endsWith('s')) {
                match = findBestMatch(lowerItem.slice(0, -1));
            }
        }
    }

    if (match) {
        setEmoji(match);
    } else {
        setEmoji('');
    }
  }, [newItem, isManualEmoji]);

  useEffect(() => {
    const savedTheme = localStorage.getItem('purchasing_list_theme');
    if (savedTheme === 'dark') setIsDark(true);
  }, []);

  useEffect(() => {
    localStorage.setItem('purchasing_list_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    
    let formattedLink = link.trim();
    if (formattedLink && !/^https?:\/\//i.test(formattedLink)) formattedLink = 'https://' + formattedLink;

    if (editingItem) {
      updateItemMutation({
        id: editingItem._id,
        text: newItem.trim(),
        quantity: quantity,
        price: parseFloat(price) || 0,
        link: formattedLink,
        emoji: emoji || undefined,
      });
      setEditingItem(null);
    } else {
      addItemMutation({
        text: newItem.trim(),
        quantity: quantity,
        price: parseFloat(price) || 0,
        link: formattedLink,
        emoji: emoji || undefined,
      });
    }

    setNewItem(''); setQuantity(1); setPrice(''); setLink(''); setEmoji(''); setIsFormOpen(false); setIsManualEmoji(false);
  };

  const handleEditClick = (item: PurchasingItem) => {
    setEditingItem(item);
    setNewItem(item.text);
    setQuantity(item.quantity);
    setPrice(item.price.toString());
    setLink(item.link);
    setEmoji(item.emoji || '');
    setIsFormOpen(true);
    setIsManualEmoji(true);
  };

  const handleToggleComplete = (id: Id<"items">, completed: boolean) => {
    toggleCompleteMutation({ id });
    if (!completed) {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#3b82f6', '#10b981', '#f43f5e']
      });
    }
  };

  const handleBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalBudget(e.target.value);
  };

  const handleBudgetBlur = () => {
    const v = parseFloat(localBudget);
    updateBudgetMutation({ amount: isNaN(v) ? 0 : v });
  };

  const filteredItems = items
    .filter((item: PurchasingItem) => filter === 'all' ? true : filter === 'active' ? !item.completed : item.completed)
    .sort((a: PurchasingItem, b: PurchasingItem) => {
       if (a.completed === b.completed) return 0;
       return a.completed ? 1 : -1;
    });
  
  const totalCost = items.reduce((sum: number, i: PurchasingItem) => sum + (i.price || 0) * (i.quantity || 1), 0);
  const activeCost = items.filter((i: PurchasingItem) => !i.completed).reduce((sum: number, i: PurchasingItem) => sum + (i.price || 0) * (i.quantity || 1), 0);
  const spentCost = totalCost - activeCost;
  const isOverBudget = (budget - totalCost) < 0;

  return (
    <div className={`min-h-screen font-sans transition-colors duration-500 relative 
      ${isDark ? 'bg-[#050505] text-white' : 'bg-[#F4F6F9] text-slate-900'}`}
    >
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className={`absolute top-[-10%] left-[-10%] w-[300px] md:w-[600px] h-[300px] md:h-[600px] rounded-full blur-[100px] opacity-40 animate-blob ${isDark ? 'bg-indigo-900' : 'bg-blue-200'}`} />
        <div className={`absolute bottom-[-10%] right-[-10%] w-[250px] md:w-[500px] h-[250px] md:h-[500px] rounded-full blur-[100px] opacity-40 animate-blob ${isDark ? 'bg-fuchsia-900' : 'bg-pink-200'}`} style={{ animationDelay: '-5s' }} />
      </div>

      {isFormOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setIsFormOpen(false)}
        />
      )}

      <main className="max-w-2xl mx-auto px-4 md:px-6 pt-8 md:pt-16 pb-32 md:pb-40 relative z-10">
        <div className="flex justify-between items-end mb-10 animate-entry">
          <div>
            <h1 className="text-3xl md:text-4xl font-black tracking-tight mb-2">
              Shopping<span className={`opacity-20 font-light ${isDark ? 'text-white' : 'text-slate-900'}`}>List</span>
            </h1>
          </div>
          <button 
            onClick={() => setIsDark(!isDark)}
            className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all hover:scale-110 active:scale-90 ${isDark ? 'bg-white/10 border-white/20 text-yellow-300' : 'bg-white border-slate-200 text-slate-600 shadow-lg shadow-black/5'}`}
          >
            {isDark ? <Sun size={20} fill="currentColor" /> : <Moon size={20} fill="currentColor" />}
          </button>
        </div>

        <div className={`relative overflow-hidden rounded-4xl p-6 md:p-8 mb-6 animate-entry glass-panel border ${isDark ? 'bg-white/5 border-white/10' : 'bg-white/60 border-white/60 shadow-xl shadow-blue-100/50'}`} style={{ animationDelay: '100ms' }}>
          <div className="flex flex-col gap-6 relative z-10">
            <div className="flex justify-between items-start">
              <div>
                <label className={`text-xs font-bold uppercase tracking-widest mb-1 block opacity-50 ${isDark ? 'text-white' : 'text-slate-900'}`}>Budget</label>
                <div className="flex items-center gap-1">
                  <span className="text-2xl md:text-3xl font-light opacity-30">EGP</span>
                  <input
                    type="number"
                    value={localBudget}
                    onChange={handleBudgetChange}
                    onBlur={handleBudgetBlur}
                    placeholder="0"
                    className={`text-4xl md:text-5xl font-bold bg-transparent outline-none w-full placeholder:opacity-10 ${isDark ? 'text-white' : 'text-slate-900'}`}
                  />
                </div>
              </div>
              <div className={`px-3 py-1.5 rounded-full font-bold flex items-center gap-2 text-xs border ${isOverBudget ? 'bg-red-500/10 text-red-500 border-red-500/20' : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'}`}>
                {isOverBudget ? <TrendingUp size={14} /> : <Zap size={14} />}
                {isOverBudget ? `EGP ${Math.abs(budget - totalCost).toLocaleString()} Over` : `EGP ${(budget - totalCost).toLocaleString()} Left`}
              </div>
            </div>
            <div className={`h-2 w-full rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-black/5'}`}>
              <div className="h-full flex relative">
                <div className="h-full bg-linear-to-r from-blue-500 to-pink-500 transition-all duration-1000 ease-out" style={{ width: `${Math.min((spentCost / (budget || 1)) * 100, 100)}%` }} />
                <div className={`h-full opacity-30 bg-indigo-400 transition-all duration-1000 ease-out`} style={{ width: `${Math.min((activeCost / (budget || 1)) * 100, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-8">
           <StatCard isDark={isDark} label="Planned" value={`EGP ${activeCost.toLocaleString()}`} icon={ShoppingBag} type="planned" delay={200} />
           <StatCard isDark={isDark} label="Spent" value={`EGP ${spentCost.toLocaleString()}`} icon={Check} type="spent" delay={300} />
        </div>

        <div className="flex justify-center mb-6 animate-entry" style={{ animationDelay: '400ms' }}>
           <div className={`p-1 rounded-full flex gap-1 border glass-panel ${isDark ? 'bg-white/5 border-white/10' : 'bg-white/50 border-white/40'}`}>
             {(['all', 'active', 'completed'] as const).map(f => (
               <button key={f} onClick={() => setFilter(f)} className={`px-4 md:px-6 py-2 rounded-full text-xs font-bold transition-all duration-300 capitalize ${filter === f ? 'bg-white text-black shadow-md scale-100' : `hover:bg-white/10 ${isDark ? 'text-white/50' : 'text-black/50'} scale-95`}`}>{f}</button>
             ))}
           </div>
        </div>

        <div className="space-y-3">
          {filteredItems.map((item: PurchasingItem, index: number) => (
            <div key={item._id} className={`group relative flex items-center gap-3 md:gap-4 p-3 md:p-4 rounded-4xl border transition-all duration-300 animate-entry hover:scale-[1.01] ${item.completed ? `opacity-50 grayscale ${isDark ? 'bg-white/5 border-white/5' : 'bg-white/40 border-white/30'}` : `${isDark ? 'bg-white/10 border-white/10 hover:border-white/20' : 'bg-white/80 border-white/60 hover:border-blue-200'} shadow-sm`} glass-panel`} style={{ animationDelay: `${450 + (index * 50)}ms` }}>
              <button onClick={() => handleToggleComplete(item._id, item.completed)} className={`shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-all duration-300 active:scale-90 ${item.completed ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/30' : `${isDark ? 'bg-white/10 text-white/10 hover:bg-white/20' : 'bg-black/5 text-black/10 hover:bg-black/10'}`}`}><Check size={18} strokeWidth={4} /></button>
              <div 
                className="flex-1 min-w-0 cursor-pointer" 
                onClick={() => {
                  if (item.link) {
                    window.open(item.link, '_blank', 'noopener,noreferrer');
                  } else {
                    handleEditClick(item);
                  }
                }}
              >
                 <div className="flex items-center gap-2 mb-0.5">
                   {item.emoji && <span className="text-xl">{item.emoji}</span>}
                   <div className={`text-base md:text-lg font-bold transition-all ${item.completed ? 'line-through decoration-2 opacity-70' : ''}`}>{item.text}</div>
                 </div>
                 <div className="flex items-center gap-2 opacity-60 text-xs font-medium">
                   {item.quantity > 1 && (<span className={`px-1.5 py-0.5 rounded-md ${isDark ? 'bg-white/20' : 'bg-black/10'}`}>x{item.quantity}</span>)}
                   {(item.price > 0) && (<span>EGP {item.price.toLocaleString()}</span>)}
                   {item.link && (<span className="flex items-center gap-1"><LinkIcon size={10} /> Link</span>)}
                 </div>
              </div>
              {item.price > 0 && !item.completed && (<div className={`font-mono font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>EGP {(item.price * item.quantity).toLocaleString()}</div>)}
              <div className="flex gap-1">
                <button onClick={() => handleEditClick(item)} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-2 text-blue-400 hover:text-blue-500 transition-all"><Edit2 size={16} /></button>
                <button onClick={() => deleteItemMutation({ id: item._id })} className="opacity-100 md:opacity-0 md:group-hover:opacity-100 p-2 text-red-400 hover:text-red-500 transition-all"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
          {items.some((i: PurchasingItem) => i.completed) && (
             <div className="flex justify-center pt-8 opacity-50 hover:opacity-100 transition-opacity"><button onClick={() => clearCompletedMutation()} className="flex items-center gap-2 text-xs font-bold text-red-500 uppercase tracking-widest"><Trash2 size={14} /> Clear Completed</button></div>
          )}
        </div>
      </main>

      <div className={`fixed bottom-0 left-0 right-0 z-50 flex justify-center px-3 pb-6 md:p-4 md:pb-8 transition-all duration-500`}>
           <div className={`w-full max-w-xl transition-all duration-500 ${isFormOpen ? 'scale-100' : 'scale-95'}`}>
              {!isFormOpen ? (
                 <button onClick={() => { setIsFormOpen(true); setEditingItem(null); setNewItem(''); setQuantity(1); setPrice(''); setLink(''); setIsManualEmoji(false); }} className="w-full h-14 rounded-full bg-black text-white font-bold text-lg shadow-2xl shadow-black/20 flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-95 transition-all"><Plus size={20} /> Add Item</button>
              ) : (
                <form onSubmit={handleAddItem} className={`p-3 md:p-2 rounded-4xl border shadow-2xl animate-entry glass-panel ${isDark ? 'bg-[#151515]/90 border-white/10' : 'bg-white/80 border-white/40'}`}>
                  <div className="flex flex-col gap-3 md:gap-2 p-1">
                     <div className="flex gap-2">
                       <div className="relative flex-1">
                         <button 
                           type="button" 
                           onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                           className={`absolute left-1 top-1 bottom-1 w-10 md:w-12 rounded-full flex items-center justify-center text-xl transition-colors z-10 ${isDark ? 'bg-white/10 text-white' : 'bg-white text-black shadow-sm'}`}
                         >
                           {emoji || <Smile size={20} className="opacity-50" />}
                         </button>
                         <input autoFocus value={newItem} onChange={(e) => setNewItem(e.target.value)} placeholder="Item name..." className={`w-full h-12 pl-12 md:pl-14 pr-4 rounded-3xl font-bold outline-none text-base transition-colors ${isDark ? 'bg-white/10 text-white placeholder:text-white/30' : 'bg-white text-black placeholder:text-black/30 shadow-sm'}`} />
                         
                         {showEmojiPicker && (
                           <div className="absolute bottom-full left-0 mb-2 z-50">
                             <div className="fixed inset-0 z-40" onClick={() => setShowEmojiPicker(false)} />
                             <div className="relative z-50">
                               <EmojiPicker 
                                 onEmojiClick={(emojiData: EmojiClickData) => {
                                   setEmoji(emojiData.emoji);
                                   setShowEmojiPicker(false);
                                   setIsManualEmoji(true);
                                 }}
                                 theme={isDark ? 'dark' as any : 'light' as any}
                                 width={300}
                                 height={350}
                               />
                             </div>
                           </div>
                         )}
                       </div>
                       <button type="button" onClick={() => { setIsFormOpen(false); setEditingItem(null); setNewItem(''); setQuantity(1); setPrice(''); setLink(''); setEmoji(''); setShowEmojiPicker(false); setIsManualEmoji(false); }} className={`w-12 h-12 shrink-0 rounded-full flex items-center justify-center ${isDark ? 'bg-white/10 text-white' : 'bg-slate-100 text-slate-500'}`}><X size={20} /></button>
                     </div>

                     <div className="relative">
                        <div className={`absolute left-4 top-1/2 -translate-y-1/2 opacity-50 ${isDark ? 'text-white' : 'text-black'}`}><LinkIcon size={16} /></div>
                        <input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Paste link..." className={`w-full h-12 pl-10 pr-4 rounded-3xl font-medium outline-none text-base transition-colors ${isDark ? 'bg-white/5 text-white' : 'bg-slate-50 text-black'}`} />
                     </div>
                     <div className="flex flex-col md:flex-row gap-2">
                       <div className="flex gap-2 flex-1">
                         <input type="number" min="1" value={quantity} onChange={(e) => setQuantity(parseInt(e.target.value) || 1)} className={`w-16 md:w-24 h-12 text-center rounded-2xl font-bold outline-none ${isDark ? 'bg-white/5 text-white' : 'bg-slate-50 text-black'}`} />
                         <input type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Price" className={`flex-1 min-w-0 h-12 px-4 rounded-2xl font-medium outline-none ${isDark ? 'bg-white/5 text-white' : 'bg-slate-50 text-black'}`} />
                       </div>
                       <button type="submit" disabled={!newItem.trim()} className="h-12 w-full md:w-auto px-8 rounded-2xl font-bold bg-blue-500 text-white shadow-lg shadow-blue-500/30 disabled:opacity-50">{editingItem ? 'Update' : 'Add'}</button>
                     </div>
                  </div>
                </form>
              )}
           </div>
        </div>
    </div>
  );
}

export default App;