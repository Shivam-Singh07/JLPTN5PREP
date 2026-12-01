import React, { useState } from 'react';
import { 
  BookOpen, 
  HelpCircle, 
  Headphones, 
  MessageSquare, 
  FileText, 
  Grid, 
  ArrowRight, 
  Trophy, 
  Flame, 
  Play,
  GraduationCap,
  Shuffle,
  Zap
} from 'lucide-react';
import n5Data from '../data/n5Data';
import n5Verbs from '../data/n5Verbs';
import { storageService } from '../services/storageService';
import audioService from '../services/audioService';

export default function Dashboard({ setActiveTab, onStartPractice, onOpenVerbs }) {
  const masteredList = storageService.getMasteredVocab();
  const quizHistory = storageService.getQuizHistory();
  const streak = storageService.getStreak();

  const totalVocab = n5Data.allVocab.length;
  const totalVerbs = n5Verbs.length;
  const totalKanji = n5Data.kanji110.length;
  const totalGrammar = n5Data.grammar.reduce((acc, g) => acc + g.points.length, 0);

  const bestScore = quizHistory.length > 0 
    ? Math.max(...quizHistory.map(q => Math.round((q.score / q.total) * 100))) 
    : 0;

  const [activeKana, setActiveKana] = useState(null);
  const [miniFlipped, setMiniFlipped] = useState(false);

  const handlePlayKana = (e, char) => {
    e.stopPropagation();
    setActiveKana(char);
    audioService.speak(char);
    setTimeout(() => setActiveKana(null), 800);
  };

  return (
    <div className="space-y-10 animate-fadeIn pb-14">
      {/* ================= 1. HERO BANNER ================= */}
      <div className="bento-box p-6 sm:p-8 md:p-10 border-white/10 relative overflow-hidden">
        {/* Subtle decorative watermark */}
        <div className="absolute right-6 -bottom-8 text-[140px] font-mincho text-white/[0.02] pointer-events-none select-none font-bold">
          五
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          {/* Left Column: Platform Overview & Fast Launcher */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="hanko-badge text-xs">
                にほんご • JLPT N5
              </span>
              <span className="text-[11px] text-stone-400 tracking-wider uppercase">
                Beginner Japanese Curriculum
              </span>
            </div>

            <div>
              <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-mincho text-white tracking-tight leading-tight">
                JLPT N5 Preparation System
              </h1>
              <p className="text-xs sm:text-sm text-stone-300 mt-1">
                24 Lessons • Verbs Studio • Grammar • Listening • Conversations • Mock Exams
              </p>
            </div>

            <p className="text-stone-300 text-xs sm:text-sm leading-relaxed max-w-2xl font-normal">
              A calm, distraction-free study space built for beginners: <strong className="text-white font-medium">24 Lessons</strong> of vocabulary with native audio, dedicated <strong className="text-white font-medium">Verb Conjugation Studio</strong>, clear grammar guides, blind listening labs, and official-style mock exams.
            </p>

            {/* Fast Action Launcher */}
            <div className="pt-2 flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => onStartPractice({ category: 'vocab', chapter: 'all', mode: 'jp_to_en', count: 20 })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white font-medium text-xs shadow-md shadow-[#c53d33]/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Play size={13} className="fill-white" />
                <span>Start Vocab Quiz</span>
              </button>

              <button
                onClick={() => onOpenVerbs && onOpenVerbs('learn')}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1d1d22] hover:bg-[#25252b] text-stone-200 border border-white/10 font-medium text-xs hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Zap size={13} className="text-[#e57a6f]" />
                <span>Verbs Studio</span>
              </button>

              <button
                onClick={() => onStartPractice({ category: 'kanji', chapter: 'all' })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1d1d22] hover:bg-[#25252b] text-stone-200 border border-white/10 font-medium text-xs hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="font-mincho text-stone-300 font-bold">漢</span>
                <span>Kanji Quiz (110)</span>
              </button>

              <button
                onClick={() => onStartPractice({ category: 'kana', script: 'hiragana' })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1d1d22] hover:bg-[#25252b] text-stone-200 border border-white/10 font-medium text-xs hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span className="font-mincho text-stone-300 font-bold">あ</span>
                <span>Kana Drill</span>
              </button>

              <button
                onClick={() => setActiveTab('exam')}
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#1d1d22] hover:bg-[#25252b] text-stone-200 border border-white/10 font-medium text-xs hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <Trophy size={13} className="text-[#e57a6f]" />
                <span>Mock Exam</span>
              </button>
            </div>
          </div>

          {/* Right Column: Study Progress Card */}
          <div className="bg-[#141418] border border-white/10 rounded-2xl p-5 space-y-3.5 shadow-lg relative">
            <div className="flex items-center justify-between border-b border-white/5 pb-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-stone-200">
                <Flame size={15} className="text-[#c53d33]" />
                <span>Daily Progress</span>
              </div>
              <span className="hanko-badge text-[10px]">
                {streak > 0 ? 'Active' : 'Ready'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-[#18181d] border border-white/5 space-y-0.5">
                <span className="text-[10px] text-stone-400">Study Streak</span>
                <div className="text-lg font-bold text-white flex items-baseline gap-1">
                  <span>{streak}</span>
                  <span className="text-[11px] text-stone-400 font-normal">days</span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-[#18181d] border border-white/5 space-y-0.5">
                <span className="text-[10px] text-stone-400">Mastered</span>
                <div className="text-lg font-bold text-white flex items-baseline gap-1">
                  <span>{masteredList.length}</span>
                  <span className="text-[11px] text-stone-400 font-normal">items</span>
                </div>
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between text-[11px] text-stone-400">
              <span>N5 Pass Status (60%):</span>
              <span className={bestScore >= 60 ? 'text-[#86efac] font-bold' : 'text-stone-300 font-medium'}>
                {bestScore >= 60 ? 'Passing Level ✓' : 'In Progress'}
              </span>
            </div>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-5 mt-8 pt-6 border-t border-white/5">
          <div className="stat-seal-block">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mincho text-white">{totalVocab}+</span>
              <span className="text-[11px] text-[#e57a6f] font-medium">Words</span>
            </div>
            <div className="text-[11px] text-stone-300 mt-1 font-medium">Vocabulary Bank</div>
            <div className="text-[10px] text-stone-400 mt-0.5">24 Lessons + {totalVerbs} Verbs</div>
          </div>

          <div className="stat-seal-block">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mincho text-white">{totalGrammar}+</span>
              <span className="text-[11px] text-[#e57a6f] font-medium">Rules</span>
            </div>
            <div className="text-[11px] text-stone-300 mt-1 font-medium">Grammar Patterns</div>
            <div className="text-[10px] text-stone-400 mt-0.5">Formulas & Examples</div>
          </div>

          <div className="stat-seal-block">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mincho text-white">{totalKanji}</span>
              <span className="text-[11px] text-[#e57a6f] font-medium">Kanji</span>
            </div>
            <div className="text-[11px] text-stone-300 mt-1 font-medium">Essential N5 Kanji</div>
            <div className="text-[10px] text-stone-400 mt-0.5">Readings & Compounds</div>
          </div>

          <div className="stat-seal-block">
            <div className="flex items-baseline gap-1.5">
              <span className="text-xl sm:text-2xl font-bold font-mincho text-white">{bestScore}%</span>
              <span className="text-[11px] text-stone-400 font-normal">Best</span>
            </div>
            <div className="text-[11px] text-stone-300 mt-1 font-medium">Top Quiz Score</div>
            <div className="text-[10px] text-stone-400 mt-0.5">Official Pass Line: 60%</div>
          </div>
        </div>
      </div>

      {/* ================= 2. FEATURED VERBS STUDIO BANNER ================= */}
      <div className="bento-box p-6 sm:p-7 relative overflow-hidden">
        <div className="kamon-watermark">う</div>
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="hanko-badge text-[10px]">NEW SECTION</span>
              <span className="text-[11px] text-stone-400">どうし • Verb Conjugations</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-mincho text-white flex items-center gap-2">
              <Zap size={18} className="text-[#e57a6f]" />
              <span>Verbs Studio — Learn & Practice</span>
            </h2>
            <p className="text-xs sm:text-sm text-stone-300 leading-relaxed">
              Dedicated space for <strong className="text-white">{totalVerbs} essential N5 verbs</strong> grouped into Group 1 (u-verbs), Group 2 (ru-verbs), and Group 3 (Irregular). Study <span className="text-white font-medium">-masu, dictionary, -te, -nai & -ta</span> forms with audio, then test yourself in 6 quiz modes.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                onClick={() => onOpenVerbs && onOpenVerbs('learn')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#222227] hover:bg-[#2a2a32] text-white border border-white/10 text-xs font-medium transition-all cursor-pointer"
              >
                <BookOpen size={13} className="text-[#e57a6f]" />
                <span>Learn Verbs</span>
              </button>
              <button
                onClick={() => onOpenVerbs && onOpenVerbs('practice')}
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white text-xs font-medium shadow-sm transition-all cursor-pointer"
              >
                <Play size={12} className="fill-white" />
                <span>Practice Verb Quiz</span>
              </button>
            </div>
          </div>

          {/* Mini Interactive Conjugation Preview */}
          <div className="bg-[#141418] border border-white/10 rounded-2xl p-4 lg:w-80 shrink-0 space-y-2.5">
            <div className="flex items-center justify-between text-[11px] text-stone-400">
              <span>Sample Verb Card</span>
              <span className="text-emerald-300 font-medium">Group 2 (ru-verb)</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-xl font-bold font-mincho text-white">たべます</span>
              <span className="text-xs text-stone-300">to eat</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
              <div className="p-1.5 rounded-lg bg-[#19191f] border border-white/5">
                <div className="text-[9px] text-stone-500">Dict</div>
                <div className="font-bold text-stone-200 font-jp">たべる</div>
              </div>
              <div className="p-1.5 rounded-lg bg-[#19191f] border border-white/5">
                <div className="text-[9px] text-stone-500">-te</div>
                <div className="font-bold text-[#e57a6f] font-jp">たべて</div>
              </div>
              <div className="p-1.5 rounded-lg bg-[#19191f] border border-white/5">
                <div className="text-[9px] text-stone-500">-nai</div>
                <div className="font-bold text-stone-200 font-jp">たべない</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= 3. STUDY MODULES (SYMMETRIC 3X3 GRID) ================= */}
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="hanko-badge text-xs">MODULES</span>
            <h2 className="text-xl font-bold font-mincho text-white tracking-wide">
              Study Modules & Simulation Drills
            </h2>
          </div>
          <span className="text-xs text-stone-400">9 Core Sections</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">

          {/* CARD 1: FULL JLPT N5 MOCK EXAM */}
          <div 
            onClick={() => setActiveTab('exam')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">試</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">MOCK EXAM</span>
                <span className="text-[11px] font-mono text-[#e57a6f] font-bold">Pass: 60%</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <Trophy size={16} className="text-[#e57a6f]" />
                  <span>Full N5 Mock Exam</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Timed simulation with randomized draws from 130+ textbook exam questions.
                </p>
              </div>

              <div className="h-[80px] p-2.5 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-center text-center space-y-1">
                <div className="flex items-center justify-center gap-2 text-xs">
                  <span className="font-mono text-stone-300 font-bold">25 Mins</span>
                  <span className="text-stone-600">•</span>
                  <span className="text-stone-300 font-bold">30 Questions</span>
                </div>
                <div className="text-[10px] text-stone-400 flex items-center justify-center gap-1.5 pt-0.5">
                  <Shuffle size={11} className="text-[#e57a6f]" />
                  <span>100% Dynamic Shuffle</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Start Mock Exam</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 2: VOCABULARY STUDIO */}
          <div 
            onClick={() => setActiveTab('vocab-learn')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">単</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">FLASHCARDS</span>
                <span className="text-[11px] text-stone-400">Lessons 1–24</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <BookOpen size={16} className="text-stone-300" />
                  <span>Vocabulary Studio</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  3D flashcards with native Tokyo audio, Romaji toggle, and Listen & Learn autoplay.
                </p>
              </div>

              <div 
                onClick={(e) => {
                  e.stopPropagation();
                  setMiniFlipped(!miniFlipped);
                }}
                className="h-[80px] p-2 rounded-xl bg-[#141418] border border-white/10 hover:border-[#c53d33]/40 transition-all text-center flex flex-col justify-center cursor-pointer relative"
                title="Click to flip preview"
              >
                <div className="w-2.5 h-2.5 rounded-full bg-[#121214] border border-white/20 mx-auto -mt-1 shadow-inner absolute top-2 left-1/2 -translate-x-1/2"></div>
                {!miniFlipped ? (
                  <div className="pt-2">
                    <div className="text-base font-bold font-mincho text-white leading-tight">たべます</div>
                    <div className="text-[10px] text-stone-400">tabemasu • tap to flip</div>
                  </div>
                ) : (
                  <div className="pt-2">
                    <div className="text-xs font-bold text-[#86efac]">to eat</div>
                    <div className="text-[10px] text-stone-400 font-jp">あさごはんを たべます</div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Open Flashcards</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 3: KANJI 110 DICTIONARY */}
          <div 
            onClick={() => setActiveTab('kanji')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">日</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">KANJI</span>
                <span className="text-[11px] text-stone-400">110 Characters</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <span className="w-5 h-5 rounded bg-white/5 text-[#e57a6f] flex items-center justify-center font-mincho font-bold text-xs">漢</span>
                  <span>Kanji 110 Reference</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Learn stroke counts, On'yomi, Kun'yomi, and common beginner kanji words.
                </p>
              </div>

              <div className="h-[80px] grid grid-cols-5 gap-1.5 text-center items-center">
                {[
                  { k: '日', r: 'hi' },
                  { k: '本', r: 'hon' },
                  { k: '語', r: 'go' },
                  { k: '水', r: 'mizu' },
                  { k: '金', r: 'kane' }
                ].map((item, idx) => (
                  <div 
                    key={idx}
                    className="p-1 rounded-lg bg-[#141418] border border-white/5 hover:border-[#c53d33]/50 transition-colors"
                  >
                    <div className="text-base font-bold font-mincho text-white">{item.k}</div>
                    <div className="text-[9px] text-stone-400 font-mono truncate">{item.r}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Explore Kanji</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 4: KANA AUDIO SOUNDBOARD */}
          <div 
            onClick={() => setActiveTab('kana')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">あ</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">SOUNDBOARD</span>
                <span className="text-[11px] text-stone-400">Hiragana & Katakana</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <Grid size={16} className="text-stone-300" />
                  <span>Kana Audio Soundboard</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Interactive 50-sound chart with instant native Tokyo pronunciation.
                </p>
              </div>

              <div className="h-[80px] p-2 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-center space-y-1">
                <div className="text-[9px] text-stone-400 text-center">
                  Tap a letter to hear native audio:
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {['あ', 'い', 'う', 'え', 'お'].map((char) => (
                    <button
                      key={char}
                      type="button"
                      onClick={(e) => handlePlayKana(e, char)}
                      className={`py-1 rounded-md text-xs font-bold font-mincho border transition-all cursor-pointer ${
                        activeKana === char
                          ? 'bg-[#c53d33] border-[#c53d33] text-white scale-105'
                          : 'bg-[#1a1a1f] hover:bg-[#23232a] border-white/5 text-stone-200'
                      }`}
                    >
                      {char}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Open Soundboard</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 5: KANA PRACTICE DRILL */}
          <div 
            onClick={() => onStartPractice({ category: 'kana', script: 'hiragana' })}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">か</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">KANA QUIZ</span>
                <span className="text-[11px] text-stone-400">Fast Recognition</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <GraduationCap size={16} className="text-stone-300" />
                  <span>Kana Practice Drill</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Quick drills pairing Hiragana, Katakana, and Romaji with audio.
                </p>
              </div>

              <div className="h-[80px] p-2 rounded-xl bg-[#141418] border border-white/10 flex items-center justify-around text-xs">
                <div className="text-center">
                  <span className="text-base font-bold font-mincho text-white">あ</span>
                  <div className="text-[9px] text-stone-400">Hiragana</div>
                </div>
                <span className="text-stone-500">⇄</span>
                <div className="text-center">
                  <span className="text-base font-bold font-mincho text-[#e57a6f]">ア</span>
                  <div className="text-[9px] text-stone-400">Katakana</div>
                </div>
                <span className="text-stone-500">⇄</span>
                <div className="text-center">
                  <span className="text-xs font-mono font-bold text-stone-200">"a"</span>
                  <div className="text-[9px] text-stone-400">Romaji</div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Start Kana Drill</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 6: LISTENING LAB */}
          <div 
            onClick={() => setActiveTab('listening')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">音</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">LISTENING</span>
                <span className="text-[11px] text-stone-400">Native Audio</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <Headphones size={16} className="text-stone-300" />
                  <span>Listening Lab</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Ear-training drills with hidden text mode and tap-to-reveal English meanings.
                </p>
              </div>

              <div className="h-[80px] p-3 rounded-xl bg-[#141418] border border-white/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-0.5 px-2 py-1.5 rounded bg-[#c53d33]/15">
                    <span className="wave-bar h-2.5 bg-[#c53d33]"></span>
                    <span className="wave-bar h-4 bg-[#c53d33]"></span>
                    <span className="wave-bar h-2.5 bg-[#c53d33]"></span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">Tokyo Audio Lab</div>
                    <div className="text-[10px] text-stone-400">Listen first, reveal after</div>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-1 rounded bg-white/5 text-stone-300 border border-white/5 font-mono">
                  Blind
                </span>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Start Listening</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 7: CONVERSATIONS & ROLEPLAY */}
          <div 
            onClick={() => setActiveTab('conversations')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">話</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">DIALOGUES</span>
                <span className="text-[11px] text-stone-400">21 Scenes</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <MessageSquare size={16} className="text-stone-300" />
                  <span>Situational Dialogues</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Everyday Japanese conversations with line-by-line roleplay speaking practice.
                </p>
              </div>

              <div className="h-[80px] p-2.5 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-center space-y-1 text-xs">
                <div className="flex items-center gap-2">
                  <span className="text-[9px] px-1 py-0.2 rounded bg-[#c53d33]/20 text-[#e57a6f] font-bold">A</span>
                  <span className="text-stone-200 font-jp text-[11px] truncate">すみません、えきは どこですか？</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[9px] px-1 py-0.2 rounded bg-white/10 text-stone-300 font-bold">B</span>
                  <span className="text-stone-400 font-jp text-[11px] truncate">あそこですよ。</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Practice Dialogues</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 8: GRAMMAR HANDBOOK */}
          <div 
            onClick={() => setActiveTab('grammar')}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">文</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">GRAMMAR</span>
                <span className="text-[11px] text-stone-400">All 24 Lessons</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <FileText size={16} className="text-stone-300" />
                  <span>Grammar Handbook</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Clear sentence formulas, particle rules, and spoken example sentences.
                </p>
              </div>

              <div className="h-[80px] p-2.5 rounded-xl bg-[#141418] border border-white/10 flex flex-col justify-center space-y-1">
                <div className="text-[11px] font-bold text-stone-200 text-center">
                  [ Noun 1 ] は [ Noun 2 ] です
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1 pt-0.5">
                  {['は', 'が', 'を', 'に', 'で', 'へ', 'と'].map(p => (
                    <span key={p} className="px-1.5 py-0.2 rounded bg-white/5 text-[10px] text-stone-300 font-jp">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>View Grammar Patterns</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

          {/* CARD 9: VOCAB PRACTICE QUIZ */}
          <div 
            onClick={() => onStartPractice({ category: 'vocab', chapter: 'all' })}
            className="bento-box p-6 cursor-pointer group flex flex-col justify-between h-full"
          >
            <div className="kamon-watermark">ご</div>

            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="hanko-badge text-[10px]">VOCAB QUIZ</span>
                <span className="text-[11px] text-stone-400">Multiple Choice</span>
              </div>

              <div>
                <h3 className="font-bold font-mincho text-white text-base group-hover:text-[#e57a6f] transition-colors flex items-center gap-2">
                  <HelpCircle size={16} className="text-[#e57a6f]" />
                  <span>Vocab Practice Quiz</span>
                </h3>
                <p className="text-xs text-stone-400 mt-1 leading-relaxed line-clamp-2">
                  Lesson-by-lesson or mixed 4-option quizzes with instant feedback.
                </p>
              </div>

              <div className="h-[80px] grid grid-cols-2 gap-1.5 text-[11px] items-center">
                <div className="p-1 rounded-lg bg-[#141418] border border-white/5 text-stone-300 flex items-center gap-1.5">
                  <span className="text-[9px] text-stone-400 font-bold">A</span>
                  <span className="truncate font-jp">たべます</span>
                </div>
                <div className="p-1 rounded-lg bg-[#141418] border border-white/5 text-stone-300 flex items-center gap-1.5">
                  <span className="text-[9px] text-stone-400 font-bold">B</span>
                  <span className="truncate font-jp">のみます</span>
                </div>
                <div className="p-1 rounded-lg bg-[#141418] border border-white/5 text-stone-300 flex items-center gap-1.5">
                  <span className="text-[9px] text-stone-400 font-bold">C</span>
                  <span className="truncate font-jp">いきます</span>
                </div>
                <div className="p-1 rounded-lg bg-[#141418] border border-white/5 text-stone-300 flex items-center gap-1.5">
                  <span className="text-[9px] text-stone-400 font-bold">D</span>
                  <span className="truncate font-jp">みます</span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs font-medium text-stone-300 group-hover:text-[#e57a6f] transition-colors">
              <span>Start Vocab Quiz</span>
              <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
