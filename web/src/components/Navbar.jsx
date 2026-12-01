import React from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  Headphones, 
  MessageSquare, 
  Sparkles, 
  FileText, 
  Grid, 
  Flame, 
  Gauge, 
  Home,
  Zap
} from 'lucide-react';
import audioService from '../services/audioService';

export default function Navbar({ activeTab, setActiveTab, streak = 0, currentRate, setCurrentRate }) {
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'vocab-learn', label: 'Learn', icon: BookOpen },
    { id: 'verbs', label: 'Verbs', icon: Zap, badge: 'New' },
    { id: 'vocab-quiz', label: 'Practice', icon: HelpCircle, badge: 'Core' },
    { id: 'grammar', label: 'Grammar', icon: FileText },
    { id: 'listening', label: 'Listening', icon: Headphones },
    { id: 'conversations', label: 'Convo', icon: MessageSquare },
    { id: 'kanji', label: 'Kanji 110', icon: Sparkles },
    { id: 'kana', label: 'Kana', icon: Grid },
    { id: 'exam', label: 'Exam', icon: Gauge }
  ];

  const handleSpeedChange = (rate) => {
    setCurrentRate(rate);
    audioService.setRate(rate);
  };

  return (
    <header className="sticky top-0 z-50 bg-[#121214]/95 backdrop-blur-md border-b border-white/5 px-4 sm:px-6 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col xl:flex-row items-center justify-between gap-3">
        {/* Brand with Simple Japanese Hanko Seal */}
        <div className="flex items-center justify-between w-full xl:w-auto">
          <div 
            onClick={() => setActiveTab('dashboard')} 
            className="flex items-center gap-3 cursor-pointer group select-none"
          >
            {/* Simple Hanko Seal Stamp 「五」 (N5) */}
            <div className="w-8 h-8 rounded-lg bg-[#c53d33] flex items-center justify-center shadow-sm group-hover:bg-[#b12f26] transition-colors shrink-0">
              <span className="font-mincho font-bold text-white text-base leading-none">五</span>
            </div>
            
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-base tracking-tight text-white group-hover:text-stone-200 transition-colors">
                  JLPT N5
                </span>
                <span className="text-[10px] font-jp text-[#e57a6f] px-1.5 py-0.2 rounded border border-[#c53d33]/40 bg-[#c53d33]/10">
                  にほんご
                </span>
              </div>
              <p className="text-[11px] text-stone-400">Beginner Study Guide</p>
            </div>
          </div>

          {/* Mobile Streak */}
          <div className="flex items-center gap-2 xl:hidden">
            <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 border border-white/5 text-amber-400 text-xs font-semibold">
              <Flame size={12} className="text-amber-500 fill-amber-500" />
              <span>{streak}d streak</span>
            </div>
          </div>
        </div>

        {/* Clean English Navigation Tabs */}
        <nav className="flex items-center gap-1 overflow-x-auto w-full xl:w-auto pb-1 xl:pb-0 scrollbar-none">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`nav-tab ${isActive ? 'active' : ''}`}
              >
                <Icon size={14} className={isActive ? 'text-[#e57a6f]' : 'text-stone-400'} />
                <span className="font-medium">{tab.label}</span>
                {tab.badge && (
                  <span className={`text-[9px] px-1.5 py-0.2 rounded font-medium ${
                    isActive 
                      ? 'bg-[#c53d33] text-white' 
                      : 'bg-white/5 text-stone-400'
                  }`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Global Controls: Speed & Streak (Desktop) */}
        <div className="hidden xl:flex items-center gap-2.5 shrink-0">
          <div className="flex items-center gap-1 bg-[#18181c] p-1 rounded-xl border border-white/5 text-xs">
            <span className="text-stone-400 px-1.5 text-[11px] font-medium">Speed:</span>
            {[
              { val: 0.75, label: '0.75x' },
              { val: 1.0, label: '1.0x' },
              { val: 1.25, label: '1.25x' },
              { val: 1.5, label: '1.5x' },
              { val: 2.0, label: '2.0x' }
            ].map(s => (
              <button
                key={s.val}
                onClick={() => handleSpeedChange(s.val)}
                className={`px-1.5 py-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                  Math.abs(currentRate - s.val) < 0.05
                    ? 'bg-[#c53d33] text-white shadow-sm'
                    : 'text-stone-400 hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#18181c] border border-white/5 text-stone-300 text-xs font-medium">
            <Flame size={13} className="text-amber-500 fill-amber-500" />
            <span className="text-stone-300">{streak}d streak</span>
          </div>
        </div>
      </div>
    </header>
  );
}
