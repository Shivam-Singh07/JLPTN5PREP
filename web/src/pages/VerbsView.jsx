import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Zap,
  BookOpen,
  Play,
  Pause,
  Square,
  SkipForward,
  SkipBack,
  Repeat,
  Headphones,
  Layers,
  List,
  Search,
  Check,
  X,
  Shuffle,
  ChevronLeft,
  ChevronRight,
  Sliders,
  Clock,
  RotateCcw,
  ArrowRight,
  Info,
  Volume2
} from 'lucide-react';
import confetti from 'canvas-confetti';
import n5Verbs, { VERB_GROUPS } from '../data/n5Verbs';
import { generateVerbQuiz } from '../services/quizEngine';
import { storageService } from '../services/storageService';
import audioService from '../services/audioService';
import AudioButton from '../components/AudioButton';

const GROUP_BADGE_STYLES = {
  group1: 'bg-[#c53d33]/10 text-[#e57a6f] border-[#c53d33]/30',
  group2: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  group3: 'bg-amber-500/10 text-amber-300 border-amber-500/30'
};

export default function VerbsView({ initialView = 'learn', currentRate, setCurrentRate }) {
  const [activeView, setActiveView] = useState(initialView); // 'learn' | 'practice'

  useEffect(() => {
    setActiveView(initialView);
  }, [initialView]);

  // ================= LEARN MODE STATE =================
  const [groupFilter, setGroupFilter] = useState('all'); // 'all' | 'group1' | 'group2' | 'group3'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [learnSubView, setLearnSubView] = useState('flashcard'); // 'flashcard' | 'list'
  const [searchQuery, setSearchQuery] = useState('');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [showRomaji, setShowRomaji] = useState(true);
  const [showGuide, setShowGuide] = useState(false);
  const [masteredList, setMasteredList] = useState(storageService.getMasteredVocab());

  // ================= LISTEN & LEARN AUDIO PLAYER STATE =================
  const [isAudioModeOpen, setIsAudioModeOpen] = useState(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [isAudioPaused, setIsAudioPaused] = useState(false);
  const [currentAudioIndex, setCurrentAudioIndex] = useState(0);
  const [audioPhase, setAudioPhase] = useState('idle');
  const [recallDelaySec, setRecallDelaySec] = useState(1.5);
  const [audioSpeed, setAudioSpeed] = useState(currentRate || 1.0);
  const [practiceDirection, setPracticeDirection] = useState('jp_to_en');
  const [isLooping, setIsLooping] = useState(false);

  const practiceDirectionRef = useRef(practiceDirection);
  practiceDirectionRef.current = practiceDirection;
  const audioSpeedRef = useRef(audioSpeed);
  audioSpeedRef.current = audioSpeed;
  const recallDelaySecRef = useRef(recallDelaySec);
  recallDelaySecRef.current = recallDelaySec;
  const isLoopingRef = useRef(isLooping);
  isLoopingRef.current = isLooping;
  const playbackTokenRef = useRef(0);

  useEffect(() => {
    if (currentRate) {
      setAudioSpeed(currentRate);
      audioSpeedRef.current = currentRate;
    }
  }, [currentRate]);

  // Categories extracted cleanly from dataset
  const categories = useMemo(() => {
    return Array.from(new Set(n5Verbs.map(v => v.category)));
  }, []);

  // Filtered verbs for Learn mode
  const filteredVerbs = useMemo(() => {
    return n5Verbs.filter(v => {
      if (groupFilter !== 'all' && v.group !== groupFilter) return false;
      if (categoryFilter !== 'all' && v.category !== categoryFilter) return false;
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        v.masu.includes(q) ||
        v.dict.includes(q) ||
        v.te.includes(q) ||
        v.kanji.includes(q) ||
        v.romaji.toLowerCase().includes(q) ||
        v.english.toLowerCase().includes(q)
      );
    });
  }, [groupFilter, categoryFilter, searchQuery]);

  // Clamp cardIndex safely
  useEffect(() => {
    if (cardIndex >= filteredVerbs.length) {
      setCardIndex(0);
    }
  }, [filteredVerbs.length, cardIndex]);

  const currentVerb = filteredVerbs[cardIndex] || filteredVerbs[0] || null;
  const currentAudioVerb = filteredVerbs[currentAudioIndex] || filteredVerbs[0] || null;

  const toggleMastered = (id) => {
    const updated = storageService.toggleMastered(id);
    setMasteredList([...updated]);
  };

  // ================= AUTOPLAY AUDIO LOOP =================
  const startListenLearn = (startIndex = currentAudioIndex) => {
    if (filteredVerbs.length === 0) return;
    setIsAudioModeOpen(true);
    setIsAudioPlaying(true);
    setIsAudioPaused(false);
    setCurrentAudioIndex(startIndex);

    const token = Date.now();
    playbackTokenRef.current = token;
    runAudioLoop(startIndex, token);
  };

  const runAudioLoop = async (index, token) => {
    if (index >= filteredVerbs.length) {
      if (isLoopingRef.current && filteredVerbs.length > 0) {
        setCurrentAudioIndex(0);
        runAudioLoop(0, token);
        return;
      } else {
        stopListenLearn();
        return;
      }
    }

    if (playbackTokenRef.current !== token) return;
    setCurrentAudioIndex(index);
    const verb = filteredVerbs[index];
    if (!verb) return;

    const dir = practiceDirectionRef.current;
    const speed = audioSpeedRef.current;
    const recallGap = recallDelaySecRef.current;

    audioService.setMediaSession({
      title: dir === 'en_to_jp' ? verb.english : `${verb.masu} (${verb.romaji})`,
      artist: dir === 'en_to_jp' ? `${verb.masu} (${verb.romaji})` : verb.english,
      album: 'Verbs Studio • JLPT N5',
      onPlay: () => resumeListenLearn(),
      onPause: () => pauseListenLearn(),
      onNext: () => skipAudioNext(),
      onPrev: () => skipAudioPrev()
    });

    try {
      if (dir === 'en_to_jp') {
        setAudioPhase('english');
        await audioService.speakEnglish(verb.english, speed);
        if (playbackTokenRef.current !== token) return;

        setAudioPhase('delay');
        await audioService.playSilence(recallGap);
        if (playbackTokenRef.current !== token) return;

        setAudioPhase('japanese');
        await audioService.speak(verb.masu, speed);
        if (playbackTokenRef.current !== token) return;
      } else {
        setAudioPhase('japanese');
        await audioService.speak(verb.masu, speed);
        if (playbackTokenRef.current !== token) return;

        setAudioPhase('delay');
        await audioService.playSilence(recallGap);
        if (playbackTokenRef.current !== token) return;

        setAudioPhase('english');
        await audioService.speakEnglish(verb.english, speed);
        if (playbackTokenRef.current !== token) return;
      }

      setAudioPhase('between');
      await audioService.playSilence(1.0);
      if (playbackTokenRef.current !== token) return;

      runAudioLoop(index + 1, token);
    } catch {
      if (playbackTokenRef.current === token) {
        setTimeout(() => runAudioLoop(index + 1, token), 500);
      }
    }
  };

  const pauseListenLearn = () => {
    playbackTokenRef.current = 0;
    audioService.stop();
    setIsAudioPlaying(false);
    setIsAudioPaused(true);
    setAudioPhase('idle');
  };

  const resumeListenLearn = () => startListenLearn(currentAudioIndex);

  const stopListenLearn = () => {
    playbackTokenRef.current = 0;
    audioService.stop();
    setIsAudioPlaying(false);
    setIsAudioPaused(false);
    setAudioPhase('idle');
  };

  const skipAudioNext = () => {
    playbackTokenRef.current = 0;
    audioService.stop();
    const nextIdx = currentAudioIndex + 1 < filteredVerbs.length ? currentAudioIndex + 1 : 0;
    startListenLearn(nextIdx);
  };

  const skipAudioPrev = () => {
    playbackTokenRef.current = 0;
    audioService.stop();
    const prevIdx = currentAudioIndex > 0 ? currentAudioIndex - 1 : filteredVerbs.length - 1;
    startListenLearn(prevIdx);
  };

  useEffect(() => {
    return () => {
      playbackTokenRef.current = 0;
      audioService.stop();
    };
  }, []);

  // ================= PRACTICE QUIZ STATE =================
  const [quizScope, setQuizScope] = useState('all'); // 'all' | 'group1' | 'group2' | 'group3'
  const [quizCategory, setQuizCategory] = useState('all');
  const [quizMode, setQuizMode] = useState('jp_to_en'); // 'jp_to_en' | 'en_to_jp' | 'audio' | 'te_form' | 'dict_form' | 'group'
  const [questionCount, setQuestionCount] = useState(15);
  const [quizState, setQuizState] = useState('setup'); // 'setup' | 'active' | 'result'
  const [questions, setQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [userAnswers, setUserAnswers] = useState([]);
  const [startTime, setStartTime] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [reviewFilter, setReviewFilter] = useState('all');

  const quizPool = useMemo(() => {
    return n5Verbs.filter(v => {
      if (quizScope !== 'all' && v.group !== quizScope) return false;
      if (quizCategory !== 'all' && v.category !== quizCategory) return false;
      return true;
    });
  }, [quizScope, quizCategory]);

  const startQuiz = (customPool = null) => {
    const poolToUse = customPool || quizPool;
    if (poolToUse.length === 0) return;

    const effCount = questionCount === 'all' ? poolToUse.length : Math.min(Number(questionCount), poolToUse.length);
    const generated = generateVerbQuiz(poolToUse, n5Verbs, effCount, quizMode);

    setQuestions(generated);
    setCurrentQIndex(0);
    setSelectedOption(null);
    setIsAnswered(false);
    setUserAnswers([]);
    setStartTime(Date.now());
    setElapsedSeconds(0);
    setReviewFilter('all');
    setQuizState('active');

    if (quizMode === 'audio' && generated[0]) {
      setTimeout(() => audioService.speak(generated[0].audioText), 300);
    }
  };

  useEffect(() => {
    let timer = null;
    if (activeView === 'practice' && quizState === 'active' && startTime) {
      timer = setInterval(() => {
        setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [activeView, quizState, startTime]);

  const handleSelectOption = (optionIdx) => {
    if (isAnswered) return;
    const currentQ = questions[currentQIndex];
    const isCorrect = optionIdx === currentQ.correctIndex;

    setSelectedOption(optionIdx);
    setIsAnswered(true);
    audioService.playFeedback(isCorrect);
    audioService.speak(currentQ.item.masu);

    setUserAnswers(prev => [
      ...prev,
      {
        question: currentQ,
        selectedIndex: optionIdx,
        selectedAnswer: currentQ.options[optionIdx],
        isCorrect
      }
    ]);
  };

  const handleNextQuestion = () => {
    if (currentQIndex + 1 < questions.length) {
      const nextIdx = currentQIndex + 1;
      setCurrentQIndex(nextIdx);
      setSelectedOption(null);
      setIsAnswered(false);

      if (quizMode === 'audio' && questions[nextIdx]) {
        setTimeout(() => audioService.speak(questions[nextIdx].audioText), 200);
      }
    } else {
      const score = userAnswers.filter(a => a.isCorrect).length;
      const total = questions.length;
      const percent = Math.round((score / total) * 100);

      storageService.saveQuizResult({
        scope: `Verbs (${quizScope})`,
        mode: quizMode,
        score,
        total,
        percent,
        duration: elapsedSeconds
      });

      if (percent >= 70) {
        confetti({ particleCount: 75, spread: 70, origin: { y: 0.6 } });
      }
      setQuizState('result');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (activeView !== 'practice' || quizState !== 'active') return;
      if (!isAnswered) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          const idx = parseInt(e.key, 10) - 1;
          if (questions[currentQIndex]?.options[idx] !== undefined) {
            handleSelectOption(idx);
          }
        }
      } else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeView, quizState, isAnswered, currentQIndex, questions]);

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* ================= HEADER & MODE SWITCHER ================= */}
      <div className="bento-box p-6 md:p-8 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="kamon-watermark">う</div>
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded bg-[#c53d33]/10 border border-[#c53d33]/30 text-[#e57a6f] text-xs font-medium">
            <Zap size={13} />
            <span>N5 VERBS STUDIO</span>
            <span className="font-jp text-[11px] opacity-80">• どうし</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-mincho text-white tracking-tight">
            JLPT N5 Verbs — Learn & Practice
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 leading-relaxed max-w-xl">
            Master {n5Verbs.length} core N5 verbs with <strong className="text-white font-medium">-masu</strong>,{' '}
            <strong className="text-white font-medium">Dictionary</strong>,{' '}
            <strong className="text-white font-medium">-te</strong>, and{' '}
            <strong className="text-white font-medium">-nai</strong> forms, native audio, and conjugation drills.
          </p>
        </div>

        {/* Mode Switcher: Learn vs Practice */}
        <div className="flex items-center bg-[#131316] p-1.5 rounded-xl border border-white/10 text-xs relative z-10 shrink-0">
          <button
            onClick={() => {
              setActiveView('learn');
            }}
            className={`px-4 py-2 rounded-lg font-medium transition-all flex items-center gap-1.5 cursor-pointer ${
              activeView === 'learn'
                ? 'bg-[#222227] text-white shadow-sm'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <BookOpen size={14} />
            <span>Learn ({filteredVerbs.length})</span>
          </button>
          <button
            onClick={() => {
              stopListenLearn();
              setActiveView('practice');
            }}
            className={`px-4 py-2 rounded-lg font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeView === 'practice'
                ? 'bg-[#c53d33] text-white shadow-md shadow-[#c53d33]/20'
                : 'text-stone-400 hover:text-white'
            }`}
          >
            <Play size={13} className="fill-current" />
            <span>Practice Quiz</span>
          </button>
        </div>
      </div>

      {/* =========================================================================
          VIEW 1: LEARN VERBS (FLASHCARDS + CONJUGATION TABLE + LISTEN & LEARN)
          ========================================================================= */}
      {activeView === 'learn' && (
        <div className="space-y-5">
          {/* Toolbar: Filters, Guide Toggle & Audio Autoplay */}
          <div className="p-5 rounded-2xl bg-[#17171b] border border-white/5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Group Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'all', label: `All Verbs (${n5Verbs.length})` },
                  { id: 'group1', label: 'Group 1 (u-verbs)' },
                  { id: 'group2', label: 'Group 2 (ru-verbs)' },
                  { id: 'group3', label: 'Group 3 (Irregular)' }
                ].map(g => (
                  <button
                    key={g.id}
                    onClick={() => {
                      stopListenLearn();
                      setGroupFilter(g.id);
                      setCardIndex(0);
                    }}
                    className={`px-3 py-1.5 rounded-xl font-medium border transition-all cursor-pointer ${
                      groupFilter === g.id
                        ? 'bg-[#c53d33] border-[#c53d33] text-white'
                        : 'bg-[#131316] border-white/5 text-stone-400 hover:text-white hover:border-white/15'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              {/* Action Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowGuide(!showGuide)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    showGuide
                      ? 'bg-[#222227] border-white/20 text-white'
                      : 'bg-[#131316] border-white/5 text-stone-400 hover:text-white'
                  }`}
                >
                  <Info size={13} />
                  <span>Verb Groups Guide</span>
                </button>

                <button
                  onClick={() => {
                    if (isAudioPlaying) pauseListenLearn();
                    else if (isAudioPaused) resumeListenLearn();
                    else startListenLearn(cardIndex || 0);
                  }}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                    isAudioPlaying
                      ? 'bg-amber-600 text-white border-amber-500 animate-pulse'
                      : 'bg-[#222227] hover:bg-[#2c2c34] text-stone-200 border-white/10'
                  }`}
                >
                  <Headphones size={14} className={isAudioPlaying ? 'text-white' : 'text-[#e57a6f]'} />
                  <span>{isAudioPlaying ? 'Pause Audio' : 'Autoplay'}</span>
                </button>

                {/* Cards vs List Switcher */}
                <div className="flex items-center bg-[#131316] p-1 rounded-xl border border-white/5 text-xs">
                  <button
                    onClick={() => setLearnSubView('flashcard')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-all ${
                      learnSubView === 'flashcard' ? 'bg-[#222227] text-white' : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    <Layers size={13} />
                    <span>Cards</span>
                  </button>
                  <button
                    onClick={() => setLearnSubView('list')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium transition-all ${
                      learnSubView === 'list' ? 'bg-[#222227] text-white' : 'text-stone-400 hover:text-white'
                    }`}
                  >
                    <List size={13} />
                    <span>List</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Category Filter Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-2 border-t border-white/5 text-xs">
              <span className="text-stone-500 text-[11px] font-medium mr-1 shrink-0">Topic:</span>
              <button
                onClick={() => { setCategoryFilter('all'); setCardIndex(0); }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap border transition-all ${
                  categoryFilter === 'all'
                    ? 'bg-[#222227] text-white border-white/20'
                    : 'bg-[#131316] text-stone-400 border-white/5 hover:text-white'
                }`}
              >
                All Topics
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => { setCategoryFilter(cat); setCardIndex(0); }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap border transition-all ${
                    categoryFilter === cat
                      ? 'bg-[#222227] text-white border-white/20'
                      : 'bg-[#131316] text-stone-400 border-white/5 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Beginner Verb Groups Guide (Collapsible) */}
          {showGuide && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 animate-fadeIn">
              {Object.values(VERB_GROUPS).map(g => (
                <div key={g.id} className="p-4 rounded-2xl bg-[#17171b] border border-white/10 space-y-1.5">
                  <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${GROUP_BADGE_STYLES[g.id]}`}>
                    {g.name}
                  </span>
                  <p className="text-xs text-stone-300 leading-relaxed">{g.rule}</p>
                </div>
              ))}
            </div>
          )}

          {/* Autoplay Controller Panel */}
          {isAudioModeOpen && currentAudioVerb && (
            <div className="p-5 rounded-2xl bg-[#17171b] border border-white/10 space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 shrink-0 rounded-lg flex items-center justify-center font-bold ${
                    isAudioPlaying ? 'bg-[#c53d33] text-white animate-pulse' : 'bg-[#222227] text-stone-400'
                  }`}>
                    <Headphones size={15} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold text-sm text-white truncate">Verbs Audio Player</div>
                    <div className="text-xs text-stone-400">
                      Verb {currentAudioIndex + 1} of {filteredVerbs.length} • {Math.round(((currentAudioIndex + 1) / filteredVerbs.length) * 100)}%
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-40 sm:w-44 text-center shrink-0">
                    <span className={`inline-block w-full text-[10px] font-medium px-2 py-1 rounded border text-center truncate ${
                      audioPhase === 'japanese' ? 'bg-[#c53d33]/15 text-[#e57a6f] border-[#c53d33]/30 animate-pulse' :
                      audioPhase === 'delay' ? 'bg-amber-500/10 text-amber-300 border-amber-500/20' :
                      audioPhase === 'english' ? 'bg-white/10 text-white border-white/20 animate-pulse' :
                      'bg-[#222227] text-stone-400 border-white/5'
                    }`}>
                      {audioPhase === 'japanese' ? 'Playing Japanese' :
                       audioPhase === 'delay' ? `Recall Pause (${recallDelaySec}s)` :
                       audioPhase === 'english' ? 'Playing English' :
                       isAudioPaused ? 'Paused' : 'Ready'}
                    </span>
                  </div>
                  <button
                    onClick={stopListenLearn}
                    className="p-1 rounded-lg text-stone-500 hover:text-white hover:bg-white/5"
                    title="Close"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Player Settings */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 text-xs bg-[#131316] p-2.5 rounded-xl border border-white/5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-[#1c1c20] p-1 rounded-lg border border-white/5">
                    <span className="text-stone-400 text-[11px] px-1">Order:</span>
                    <button
                      onClick={() => {
                        practiceDirectionRef.current = 'jp_to_en';
                        setPracticeDirection('jp_to_en');
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        practiceDirection === 'jp_to_en' ? 'bg-[#c53d33] text-white' : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      JP ➔ EN
                    </button>
                    <button
                      onClick={() => {
                        practiceDirectionRef.current = 'en_to_jp';
                        setPracticeDirection('en_to_jp');
                      }}
                      className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                        practiceDirection === 'en_to_jp' ? 'bg-[#c53d33] text-white' : 'text-stone-400 hover:text-white'
                      }`}
                    >
                      EN ➔ JP
                    </button>
                  </div>

                  <div className="flex items-center gap-1 bg-[#1c1c20] p-1 rounded-lg border border-white/5">
                    <span className="text-stone-400 text-[11px] px-1">Speed:</span>
                    {[0.75, 1.0, 1.25, 1.5, 2.0].map(val => (
                      <button
                        key={val}
                        onClick={() => {
                          audioSpeedRef.current = val;
                          setAudioSpeed(val);
                          audioService.setRate(val);
                          if (setCurrentRate) setCurrentRate(val);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          Math.abs(audioSpeed - val) < 0.05 ? 'bg-[#c53d33] text-white' : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        {val}x
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-1 bg-[#1c1c20] px-2 py-1 rounded-lg border border-white/5">
                    <span className="text-stone-400 text-[11px]">Wait:</span>
                    {[1.0, 1.5, 2.5].map(sec => (
                      <button
                        key={sec}
                        onClick={() => {
                          recallDelaySecRef.current = sec;
                          setRecallDelaySec(sec);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                          recallDelaySec === sec ? 'bg-[#c53d33] text-white' : 'text-stone-400 hover:text-white'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => setIsLooping(p => !p)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium border text-xs ${
                    isLooping ? 'bg-[#c53d33]/20 text-[#e57a6f] border-[#c53d33]/40' : 'bg-[#1c1c20] text-stone-400 border-white/5 hover:text-white'
                  }`}
                >
                  <Repeat size={12} />
                  <span>Loop {isLooping ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              {/* Active Playing Verb */}
              <div className="p-4 rounded-xl bg-[#131316] border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded border ${GROUP_BADGE_STYLES[currentAudioVerb.group]}`}>
                      {VERB_GROUPS[currentAudioVerb.group]?.shortName}
                    </span>
                    <span className="text-xs text-stone-400">{currentAudioVerb.romaji}</span>
                  </div>
                  <div className={`text-2xl sm:text-3xl font-bold font-mincho transition-colors ${
                    audioPhase === 'japanese' ? 'text-[#e57a6f]' : 'text-white'
                  }`}>
                    {currentAudioVerb.masu}
                  </div>
                  <div className={`text-base font-medium transition-colors ${
                    audioPhase === 'english' ? 'text-white' : 'text-stone-300'
                  }`}>
                    {currentAudioVerb.english}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start md:self-center">
                  <button
                    onClick={skipAudioPrev}
                    className="w-9 h-9 rounded-xl bg-[#1c1c20] hover:bg-[#26262c] text-stone-300 flex items-center justify-center border border-white/5"
                    title="Previous"
                  >
                    <SkipBack size={15} />
                  </button>
                  <button
                    onClick={() => {
                      if (isAudioPlaying) pauseListenLearn();
                      else if (isAudioPaused) resumeListenLearn();
                      else startListenLearn(currentAudioIndex);
                    }}
                    className="w-10 h-10 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white flex items-center justify-center"
                    title={isAudioPlaying ? 'Pause' : 'Play'}
                  >
                    {isAudioPlaying ? <Pause size={17} /> : <Play size={17} className="fill-white ml-0.5" />}
                  </button>
                  <button
                    onClick={skipAudioNext}
                    className="w-9 h-9 rounded-xl bg-[#1c1c20] hover:bg-[#26262c] text-stone-300 flex items-center justify-center border border-white/5"
                    title="Next"
                  >
                    <SkipForward size={15} />
                  </button>
                  <button
                    onClick={stopListenLearn}
                    className="w-9 h-9 rounded-xl bg-[#1c1c20] hover:bg-[#c53d33]/20 text-stone-400 hover:text-[#e57a6f] flex items-center justify-center border border-white/5 ml-1"
                    title="Stop"
                  >
                    <Square size={13} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* SUB-VIEW A: FLASHCARD */}
          {learnSubView === 'flashcard' && currentVerb && (
            <div className="space-y-5">
              <div className="flex items-center justify-between text-xs text-stone-400 px-1">
                <span>Card {cardIndex + 1} of {filteredVerbs.length}</span>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={showRomaji}
                      onChange={(e) => setShowRomaji(e.target.checked)}
                      className="rounded border-stone-700 bg-stone-900 text-[#c53d33] focus:ring-[#c53d33]"
                    />
                    <span>Show Romaji</span>
                  </label>
                  <button
                    onClick={() => toggleMastered(currentVerb.id)}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium border transition-all ${
                      masteredList.includes(currentVerb.id)
                        ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/5 text-stone-400 border-white/10 hover:text-white'
                    }`}
                  >
                    <Check size={12} />
                    <span>{masteredList.includes(currentVerb.id) ? 'Mastered' : 'Mark Mastered'}</span>
                  </button>
                </div>
              </div>

              {/* 3D Flip Verb Card */}
              <div
                onClick={() => setIsFlipped(!isFlipped)}
                className="w-full h-96 card-perspective cursor-pointer select-none group"
              >
                <div className={`flashcard-inner ${isFlipped ? 'flipped' : ''}`}>
                  {/* Front */}
                  <div className="flashcard-front bg-gradient-to-b from-[#19191e] to-[#141417] border border-white/10 group-hover:border-white/20 rounded-3xl relative shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
                    <div className="w-full flex items-center justify-between">
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded border ${GROUP_BADGE_STYLES[currentVerb.group]}`}>
                        {VERB_GROUPS[currentVerb.group]?.name}
                      </span>
                      <div onClick={(e) => e.stopPropagation()}>
                        <AudioButton text={currentVerb.masu} size="md" />
                      </div>
                    </div>

                    <div className="text-center my-auto space-y-2">
                      <div className="text-4xl sm:text-5xl md:text-6xl font-bold text-white font-mincho tracking-wider">
                        {currentVerb.masu}
                      </div>
                      {currentVerb.kanji !== currentVerb.masu && (
                        <div className="text-sm text-stone-400 font-jp">
                          Kanji: <span className="text-stone-200 font-medium">{currentVerb.kanji}</span>
                        </div>
                      )}
                      {showRomaji && (
                        <div className="text-sm md:text-base text-stone-400 font-sans">
                          {currentVerb.romaji}
                        </div>
                      )}
                      <div className="pt-2 flex items-center justify-center gap-2 text-[11px]">
                        <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-stone-400 border border-white/5">
                          {currentVerb.category}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-stone-400 border border-white/5">
                          Lesson {currentVerb.chapter}
                        </span>
                      </div>
                    </div>

                    <div className="w-full text-center text-[11px] text-stone-500">
                      Click card to flip & see all conjugations
                    </div>
                  </div>

                  {/* Back */}
                  <div className="flashcard-back bg-gradient-to-b from-[#1c1c22] to-[#16161a] border border-white/10 group-hover:border-white/20 rounded-3xl relative shadow-2xl p-5 sm:p-8 flex flex-col justify-between">
                    <div className="w-full flex items-center justify-between">
                      <span className="hanko-badge text-[10px]">CONJUGATIONS & MEANING</span>
                      <div onClick={(e) => e.stopPropagation()}>
                        <AudioButton text={currentVerb.masu} size="md" />
                      </div>
                    </div>

                    <div className="space-y-4 my-auto w-full max-w-xl mx-auto">
                      <div className="text-2xl sm:text-3xl font-bold text-white">
                        {currentVerb.english}
                      </div>

                      {/* 4 Key Verb Forms */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-left" onClick={(e) => e.stopPropagation()}>
                        {[
                          { label: 'Dictionary', jp: currentVerb.dict },
                          { label: '-te form', jp: currentVerb.te },
                          { label: '-nai (Neg)', jp: currentVerb.nai },
                          { label: '-ta (Past)', jp: currentVerb.ta }
                        ].map(f => (
                          <button
                            key={f.label}
                            type="button"
                            onClick={() => audioService.speak(f.jp)}
                            className="p-2.5 rounded-xl bg-[#121215] border border-white/10 hover:border-[#c53d33]/50 transition-all text-left group/btn cursor-pointer"
                            title="Click to listen"
                          >
                            <div className="flex items-center justify-between text-[10px] text-stone-400">
                              <span>{f.label}</span>
                              <Volume2 size={10} className="text-stone-500 group-hover/btn:text-[#e57a6f]" />
                            </div>
                            <div className="text-sm font-bold text-white font-jp mt-0.5 truncate">
                              {f.jp}
                            </div>
                          </button>
                        ))}
                      </div>

                      {/* Example Sentence */}
                      {currentVerb.example && (
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            audioService.speak(currentVerb.example.jp);
                          }}
                          className="p-3 rounded-xl bg-[#121215] border border-white/5 hover:border-white/20 text-left cursor-pointer transition-all"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs sm:text-sm font-bold text-white font-jp">
                              {currentVerb.example.jp}
                            </span>
                            <Volume2 size={13} className="text-[#e57a6f] shrink-0" />
                          </div>
                          <div className="text-[11px] text-stone-400 mt-0.5">{currentVerb.example.romaji}</div>
                          <div className="text-xs text-stone-300 mt-0.5">{currentVerb.example.en}</div>
                        </div>
                      )}
                    </div>

                    <div className="w-full text-center text-[11px] text-stone-500">
                      Click card to flip back
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Navigation Footer */}
              <div className="flex items-center justify-between gap-4">
                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex(cardIndex > 0 ? cardIndex - 1 : filteredVerbs.length - 1);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1c1c20] hover:bg-[#26262c] text-stone-200 font-medium text-xs border border-white/5"
                >
                  <ChevronLeft size={15} />
                  <span>Prev</span>
                </button>

                <button
                  onClick={() => {
                    setCardIndex(Math.floor(Math.random() * filteredVerbs.length));
                    setIsFlipped(false);
                  }}
                  className="px-3.5 py-2.5 rounded-xl bg-[#1c1c20] hover:bg-[#26262c] text-stone-300 hover:text-white border border-white/5 text-xs font-medium flex items-center gap-1.5"
                >
                  <Shuffle size={13} />
                  <span>Shuffle</span>
                </button>

                <button
                  onClick={() => {
                    setIsFlipped(false);
                    setCardIndex(cardIndex + 1 < filteredVerbs.length ? cardIndex + 1 : 0);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1c1c20] hover:bg-[#26262c] text-stone-200 font-medium text-xs border border-white/5"
                >
                  <span>Next</span>
                  <ChevronRight size={15} />
                </button>
              </div>
            </div>
          )}

          {/* SUB-VIEW B: SEARCHABLE VERBS LIST & CONJUGATION TABLE */}
          {learnSubView === 'list' && (
            <div className="space-y-4">
              <div className="relative">
                <Search size={15} className="absolute left-3.5 top-3.5 text-stone-500" />
                <input
                  type="text"
                  placeholder="Search verbs in Japanese, Romaji, or English (e.g. eat, tabemasu, いく)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 bg-[#17171b] border border-white/10 rounded-xl text-xs text-white placeholder-stone-500 focus:outline-none focus:border-[#c53d33]"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredVerbs.map((verb) => (
                  <div
                    key={verb.id}
                    className="p-4 rounded-2xl bg-[#17171b] border border-white/5 hover:border-white/15 transition-all space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-lg font-bold text-white font-mincho">{verb.masu}</span>
                          {verb.kanji !== verb.masu && (
                            <span className="text-xs text-stone-400 font-jp">({verb.kanji})</span>
                          )}
                          <span className={`text-[10px] px-2 py-0.5 rounded border font-medium ${GROUP_BADGE_STYLES[verb.group]}`}>
                            {VERB_GROUPS[verb.group]?.shortName}
                          </span>
                        </div>
                        <div className="text-xs text-stone-400 mt-0.5">{verb.romaji}</div>
                        <div className="text-sm font-semibold text-stone-100 mt-1">{verb.english}</div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => toggleMastered(verb.id)}
                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                            masteredList.includes(verb.id)
                              ? 'text-emerald-400 bg-emerald-500/10'
                              : 'text-stone-600 hover:text-stone-400'
                          }`}
                          title={masteredList.includes(verb.id) ? 'Mastered' : 'Mark Mastered'}
                        >
                          <Check size={13} />
                        </button>
                        <AudioButton text={verb.masu} size="sm" />
                      </div>
                    </div>

                    {/* Conjugation Row */}
                    <div className="grid grid-cols-4 gap-1.5 text-[11px]">
                      {[
                        { label: 'Dict', val: verb.dict },
                        { label: '-te', val: verb.te },
                        { label: '-nai', val: verb.nai },
                        { label: '-ta', val: verb.ta }
                      ].map(c => (
                        <button
                          key={c.label}
                          type="button"
                          onClick={() => audioService.speak(c.val)}
                          className="p-1.5 rounded-lg bg-[#131316] border border-white/5 hover:border-[#c53d33]/40 text-left transition-all cursor-pointer"
                          title="Tap to hear pronunciation"
                        >
                          <div className="text-[9px] text-stone-500">{c.label}</div>
                          <div className="font-bold text-stone-200 font-jp truncate">{c.val}</div>
                        </button>
                      ))}
                    </div>

                    {verb.example && (
                      <div
                        onClick={() => audioService.speak(verb.example.jp)}
                        className="pt-2 border-t border-white/5 text-xs flex items-center justify-between gap-2 cursor-pointer group/ex"
                      >
                        <div className="min-w-0">
                          <div className="text-stone-300 font-jp truncate group-hover/ex:text-white">{verb.example.jp}</div>
                          <div className="text-[11px] text-stone-500 truncate">{verb.example.en}</div>
                        </div>
                        <Volume2 size={12} className="text-stone-500 group-hover/ex:text-[#e57a6f] shrink-0" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 2: PRACTICE VERBS QUIZ
          ========================================================================= */}
      {activeView === 'practice' && quizState === 'setup' && (
        <div className="bento-box p-6 md:p-8 space-y-6 relative">
          <div className="kamon-watermark">問</div>

          {/* Step 1: Select Scope */}
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <label className="text-xs font-medium text-stone-200 flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-[#c53d33] text-white flex items-center justify-center text-[11px] font-bold">1</span>
                <span>Select Verb Group & Topic</span>
              </label>
              <span className="text-[11px] px-2.5 py-0.5 rounded border bg-[#c53d33]/10 border-[#c53d33]/30 text-[#e57a6f]">
                {quizPool.length} Verbs Selected
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { id: 'all', label: 'All N5 Verbs', count: n5Verbs.length },
                { id: 'group1', label: 'Group 1 (u-verbs)', count: n5Verbs.filter(v => v.group === 'group1').length },
                { id: 'group2', label: 'Group 2 (ru-verbs)', count: n5Verbs.filter(v => v.group === 'group2').length },
                { id: 'group3', label: 'Group 3 (Irregular)', count: n5Verbs.filter(v => v.group === 'group3').length }
              ].map(g => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setQuizScope(g.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    quizScope === g.id
                      ? 'bg-[#222227] border-[#c53d33] text-white'
                      : 'bg-[#131316] border-white/5 text-stone-300 hover:border-white/15'
                  }`}
                >
                  <div className={`text-xs font-bold ${quizScope === g.id ? 'text-[#e57a6f]' : 'text-stone-200'}`}>
                    {g.label}
                  </div>
                  <div className="text-[11px] text-stone-400 mt-0.5">{g.count} verbs</div>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-[11px] text-stone-400 mr-1">Topic:</span>
              <button
                type="button"
                onClick={() => setQuizCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                  quizCategory === 'all' ? 'bg-[#c53d33] border-[#c53d33] text-white' : 'bg-[#131316] border-white/5 text-stone-400'
                }`}
              >
                All Topics
              </button>
              {categories.map(cat => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setQuizCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                    quizCategory === cat ? 'bg-[#c53d33] border-[#c53d33] text-white' : 'bg-[#131316] border-white/5 text-stone-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Step 2: Select Quiz Mode */}
          <div className="space-y-3 pt-4 border-t border-white/5">
            <label className="text-xs font-medium text-stone-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-[#c53d33] text-white flex items-center justify-center text-[11px] font-bold">2</span>
              <span>Select Practice Mode</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                { id: 'jp_to_en', label: 'Japanese ➔ English', desc: 'See a Japanese verb and choose its English meaning.' },
                { id: 'en_to_jp', label: 'English ➔ Japanese', desc: 'Read the English meaning and pick the Japanese verb.' },
                { id: 'audio', label: 'Audio Listening', desc: 'Hear a spoken verb and choose the correct meaning.' },
                { id: 'te_form', label: '-te Form Conjugation', desc: 'Practice converting -masu verbs into -te form.' },
                { id: 'dict_form', label: 'Dictionary Form Drill', desc: 'Convert polite -masu verbs to plain dictionary form.' },
                { id: 'group', label: 'Verb Group Quiz', desc: 'Identify Group 1 (u), Group 2 (ru), or Group 3 verbs.' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setQuizMode(m.id)}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    quizMode === m.id
                      ? 'bg-[#222227] border-[#c53d33] text-white'
                      : 'bg-[#131316] border-white/5 text-stone-300 hover:border-white/15'
                  }`}
                >
                  <div className={`font-bold text-xs ${quizMode === m.id ? 'text-[#e57a6f]' : 'text-stone-200'}`}>{m.label}</div>
                  <p className="text-[11px] text-stone-400 mt-1 leading-relaxed">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Step 3: Question Count */}
          <div className="space-y-3 pt-4 border-t border-white/5">
            <label className="text-xs font-medium text-stone-200 flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-[#c53d33] text-white flex items-center justify-center text-[11px] font-bold">3</span>
              <span>Question Count</span>
            </label>

            <div className="flex flex-wrap gap-2">
              {[10, 15, 25, 'all'].map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setQuestionCount(c)}
                  className={`px-3.5 py-1.5 rounded-lg border font-medium text-xs transition-all ${
                    questionCount === c
                      ? 'bg-[#c53d33] border-[#c53d33] text-white'
                      : 'bg-[#131316] border-white/5 text-stone-400 hover:text-white'
                  }`}
                >
                  {c === 'all' ? `All (${quizPool.length})` : `${c} Questions`}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => startQuiz()}
            disabled={quizPool.length === 0}
            className={`w-full py-3.5 rounded-xl font-medium text-sm transition-all flex items-center justify-center gap-2 shadow-sm ${
              quizPool.length > 0
                ? 'bg-[#c53d33] hover:bg-[#b12f26] text-white cursor-pointer'
                : 'bg-[#1c1c20] text-stone-500 border border-white/5 cursor-not-allowed opacity-60'
            }`}
          >
            <Play size={15} className="fill-white" />
            <span>
              Start Verb Practice ({questionCount === 'all' ? quizPool.length : Math.min(questionCount, quizPool.length)} Questions)
            </span>
          </button>
        </div>
      )}

      {/* ACTIVE VERB QUIZ */}
      {activeView === 'practice' && quizState === 'active' && questions[currentQIndex] && (
        <div className="max-w-3xl mx-auto space-y-6">
          {(() => {
            const currentQ = questions[currentQIndex];
            const progress = Math.round(((currentQIndex + 1) / questions.length) * 100);
            const labels = ['A', 'B', 'C', 'D'];

            return (
              <>
                <div className="flex items-center justify-between text-xs text-stone-400 px-1">
                  <div className="flex items-center gap-3">
                    <span className="px-2.5 py-0.5 rounded border border-[#c53d33]/30 bg-[#c53d33]/10 text-[#e57a6f] font-medium">
                      {VERB_GROUPS[currentQ.item.group]?.shortName} • {currentQ.item.category}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={12} />
                      <span>{formatTime(elapsedSeconds)}</span>
                    </span>
                  </div>
                  <div>
                    <span className="text-white font-medium">Question {currentQIndex + 1}</span> / {questions.length}
                  </div>
                </div>

                <div className="w-full h-1 rounded-full bg-[#17171b] overflow-hidden">
                  <div className="h-full bg-[#c53d33] transition-all duration-300" style={{ width: `${progress}%` }}></div>
                </div>

                {/* Prompt Card */}
                <div className="bento-box p-8 md:p-10 text-center space-y-3 relative overflow-hidden">
                  <div className="text-xs font-medium text-[#e57a6f]">{currentQ.subPrompt}</div>
                  <div className="flex items-center justify-center gap-4 py-2">
                    {quizMode === 'audio' ? (
                      <div className="space-y-2">
                        <AudioButton text={currentQ.audioText} size="lg" className="mx-auto" />
                        <div className="text-stone-400 text-xs">Click speaker to play verb</div>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1">
                        <div className="text-3xl md:text-5xl font-bold text-white font-mincho">
                          {currentQ.prompt}
                        </div>
                        {quizMode !== 'en_to_jp' && (
                          <div className="text-xs text-stone-400">{currentQ.item.romaji}</div>
                        )}
                      </div>
                    )}
                    {quizMode !== 'audio' && (
                      <AudioButton text={currentQ.audioText} size="md" />
                    )}
                  </div>
                </div>

                {/* Answer Options */}
                <div className={`grid grid-cols-1 ${currentQ.options.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-3`}>
                  {currentQ.options.map((opt, idx) => {
                    let stateClass = '';
                    if (isAnswered) {
                      if (idx === currentQ.correctIndex) stateClass = 'correct';
                      else if (idx === selectedOption) stateClass = 'wrong';
                    }

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={isAnswered}
                        onClick={() => handleSelectOption(idx)}
                        className={`quiz-option ${stateClass}`}
                      >
                        <span className="option-badge">{labels[idx]}</span>
                        <span className="flex-1 font-jp leading-snug">{opt}</span>
                        {isAnswered && idx === currentQ.correctIndex && <Check size={16} className="text-emerald-400 shrink-0" />}
                        {isAnswered && idx === selectedOption && idx !== currentQ.correctIndex && <X size={16} className="text-red-400 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                {/* Conjugation Quick Recap After Answering */}
                {isAnswered && (
                  <div className="space-y-3 animate-fadeIn">
                    <div className="p-3.5 rounded-xl bg-[#17171b] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="text-stone-300">
                        <strong className="text-white font-jp">{currentQ.item.masu}</strong> ({currentQ.item.english})
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-400 font-jp">
                        <span className="px-2 py-0.5 rounded bg-white/5">Dict: {currentQ.item.dict}</span>
                        <span className="px-2 py-0.5 rounded bg-white/5">-te: {currentQ.item.te}</span>
                        <span className="px-2 py-0.5 rounded bg-white/5">-nai: {currentQ.item.nai}</span>
                      </div>
                    </div>

                    <button
                      onClick={handleNextQuestion}
                      className="w-full py-3.5 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white font-medium text-sm transition-all flex items-center justify-center gap-2 shadow-sm"
                    >
                      <span>{currentQIndex + 1 === questions.length ? 'View Results' : 'Next Question'}</span>
                      <ArrowRight size={16} />
                      <span className="text-xs opacity-75 font-mono ml-1">(Enter)</span>
                    </button>
                  </div>
                )}
              </>
            );
          })()}
        </div>
      )}

      {/* VERB QUIZ RESULTS SCREEN */}
      {activeView === 'practice' && quizState === 'result' && (() => {
        const score = userAnswers.filter(a => a.isCorrect).length;
        const total = questions.length;
        const percent = total > 0 ? Math.round((score / total) * 100) : 0;
        const mistakes = userAnswers.filter(a => !a.isCorrect);
        const filteredReviews = reviewFilter === 'mistakes' ? mistakes : userAnswers;

        return (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="p-8 md:p-10 rounded-2xl bg-[#17171b] border border-white/5 text-center space-y-5">
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded border text-xs font-medium ${
                percent >= 70
                  ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-400'
                  : 'border-white/10 bg-white/5 text-stone-300'
              }`}>
                {percent >= 90 ? 'Excellent! N5 Ready' : percent >= 70 ? 'Great Job! Passed' : 'Keep Practicing!'}
              </div>

              <h2 className="text-2xl font-bold text-white">Verb Practice Completed</h2>

              <div className="flex items-center justify-center">
                <div className="w-32 h-32 rounded-full bg-[#131316] border border-white/10 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold text-white font-mincho">{percent}%</span>
                  <span className="text-xs text-stone-400 mt-0.5">{score} / {total} Correct</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-stone-400">
                <div>Time: <strong className="text-white">{formatTime(elapsedSeconds)}</strong></div>
                <div>Mode: <strong className="text-white">{quizMode}</strong></div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                {mistakes.length > 0 && (
                  <button
                    onClick={() => startQuiz(mistakes.map(m => m.question.item))}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#222227] hover:bg-[#2a2a32] text-stone-200 border border-white/10 font-medium text-xs"
                  >
                    <RotateCcw size={14} />
                    <span>Retry {mistakes.length} Mistakes</span>
                  </button>
                )}

                <button
                  onClick={() => startQuiz()}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white font-medium text-xs"
                >
                  <RotateCcw size={14} />
                  <span>Try Again</span>
                </button>

                <button
                  onClick={() => setQuizState('setup')}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1c1c20] hover:bg-[#26262c] text-stone-300 border border-white/5 font-medium text-xs"
                >
                  <Sliders size={14} />
                  <span>Change Settings</span>
                </button>
              </div>
            </div>

            {/* Review Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-base">
                  Question Review ({userAnswers.length})
                </h3>
                {mistakes.length > 0 && (
                  <div className="flex items-center gap-1 bg-[#17171b] p-1 rounded-lg border border-white/5 text-xs">
                    <button
                      onClick={() => setReviewFilter('all')}
                      className={`px-2.5 py-1 rounded font-medium ${reviewFilter === 'all' ? 'bg-[#222227] text-white' : 'text-stone-400'}`}
                    >
                      All ({userAnswers.length})
                    </button>
                    <button
                      onClick={() => setReviewFilter('mistakes')}
                      className={`px-2.5 py-1 rounded font-medium ${reviewFilter === 'mistakes' ? 'bg-[#c53d33]/20 text-[#e57a6f]' : 'text-stone-400'}`}
                    >
                      Mistakes ({mistakes.length})
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                {filteredReviews.map((item, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-xl border flex items-center justify-between gap-4 ${
                      item.isCorrect ? 'bg-[#17171b] border-white/5' : 'bg-[#17171b] border-[#c53d33]/30'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                        item.isCorrect ? 'bg-emerald-500/10 text-emerald-400' : 'bg-[#c53d33]/15 text-[#e57a6f]'
                      }`}>
                        {item.isCorrect ? <Check size={14} /> : <X size={14} />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white font-mincho text-base">{item.question.item.masu}</span>
                          <span className="text-xs text-stone-400">({item.question.item.romaji})</span>
                        </div>
                        <div className="text-xs mt-0.5">
                          <span className="text-stone-400">Answer: </span>
                          <span className="text-stone-200 font-medium">{item.question.correctAnswer}</span>
                          {!item.isCorrect && (
                            <span className="ml-3 text-[#e57a6f] line-through opacity-80">
                              You chose: {item.selectedAnswer}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <AudioButton text={item.question.item.masu} size="sm" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
