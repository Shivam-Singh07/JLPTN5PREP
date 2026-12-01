import React, { useState, useRef, useEffect } from 'react';
import { 
  Headphones, 
  Eye, 
  EyeOff, 
  Play, 
  Square
} from 'lucide-react';
import n5Data from '../data/n5Data';
import AudioButton from '../components/AudioButton';
import audioService from '../services/audioService';

export default function ListeningView() {
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [revealedIds, setRevealedIds] = useState(new Set());
  const [showAllText, setShowAllText] = useState(false);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const playTokenRef = useRef(0);

  const currentListening = n5Data.listening.find(l => l.chapter === selectedChapter) || n5Data.listening[0];
  const exercises = currentListening?.exercises || [];

  const stopPlayAll = () => {
    playTokenRef.current = 0;
    setIsPlayingAll(false);
    setActiveIndex(-1);
    audioService.stop();
  };

  useEffect(() => {
    return () => {
      playTokenRef.current = 0;
      audioService.stop();
    };
  }, []);

  const toggleReveal = (id) => {
    setRevealedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const playEntireChapter = async () => {
    if (exercises.length === 0) return;
    playTokenRef.current = 0;
    audioService.stop();

    const token = Date.now();
    playTokenRef.current = token;
    setIsPlayingAll(true);

    for (let i = 0; i < exercises.length; i++) {
      if (playTokenRef.current !== token) return;
      setActiveIndex(i);
      const ex = exercises[i];
      await audioService.speak(ex.japanese || ex.romaji);
      if (playTokenRef.current !== token) return;

      if (i + 1 < exercises.length) {
        await audioService.playSilence(1.5);
        if (playTokenRef.current !== token) return;
      }
    }

    if (playTokenRef.current === token) {
      stopPlayAll();
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="bento-box p-6 md:p-8 relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="kamon-watermark">音</div>
        <div className="space-y-2 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#c53d33]/10 border border-[#c53d33]/30 text-[#e57a6f] text-xs font-medium">
            <Headphones size={13} />
            <span>LISTENING LAB</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-mincho text-white tracking-tight">
            Lesson {selectedChapter}: {currentListening?.title || `Lesson ${selectedChapter} Listening Practice`}
          </h1>
          <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
            Listen to the native audio first, then click Reveal to see the Japanese text and English translation.
          </p>
        </div>

        {/* Global listening controls */}
        <div className="flex items-center gap-2.5 relative z-10 shrink-0">
          <button
            onClick={() => setShowAllText(!showAllText)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#1d1d22] hover:bg-[#25252b] text-stone-300 text-xs font-medium border border-white/10 transition-all cursor-pointer"
          >
            {showAllText ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showAllText ? 'Hide All' : 'Reveal All'}</span>
          </button>

          {isPlayingAll ? (
            <button
              onClick={stopPlayAll}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold border border-white/10 transition-all cursor-pointer"
            >
              <Square size={12} className="fill-white" />
              <span>Stop</span>
            </button>
          ) : (
            <button
              onClick={playEntireChapter}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white text-xs font-bold shadow-md shadow-[#c53d33]/20 transition-all cursor-pointer"
            >
              <Play size={13} className="fill-white" />
              <span>Play All</span>
            </button>
          )}
        </div>
      </div>

      {/* Chapter Slider */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin">
        {Array.from({ length: 24 }, (_, i) => i + 1).map(ch => (
          <button
            key={ch}
            onClick={() => { stopPlayAll(); setSelectedChapter(ch); setRevealedIds(new Set()); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border cursor-pointer ${
              selectedChapter === ch
                ? 'bg-[#c53d33] border-[#c53d33] text-white shadow-sm'
                : 'bg-[#17171b] border-white/5 text-stone-400 hover:text-white hover:border-white/20'
            }`}
          >
            <span>Lesson {ch}</span>
          </button>
        ))}
      </div>

      {/* Exercise Sentences List */}
      <div className="space-y-3.5">
        {exercises.length === 0 ? (
          <div className="bento-box p-8 text-center text-stone-400 text-sm">
            No listening exercises found for this lesson.
          </div>
        ) : (
          exercises.map((ex, idx) => {
            const isRevealed = showAllText || revealedIds.has(ex.id);
            const isActiveEx = activeIndex === idx;
            return (
              <div
                key={ex.id || idx}
                className={`bento-box p-5 md:p-6 space-y-3 relative ${isActiveEx ? 'border-[#c53d33]/60' : ''}`}
              >
                <div className="flex items-center justify-between gap-4 border-b border-white/5 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-lg bg-[#c53d33]/15 text-[#e57a6f] border border-[#c53d33]/25 font-bold text-xs flex items-center justify-center shrink-0">
                      {ex.number || idx + 1}
                    </span>
                    <span className="text-xs font-bold text-stone-300">
                      Sentence {ex.number || idx + 1}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleReveal(ex.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#18181d] hover:bg-[#23232a] text-stone-300 text-xs font-medium flex items-center gap-1.5 transition-all border border-white/5 cursor-pointer"
                    >
                      {isRevealed ? <EyeOff size={13} /> : <Eye size={13} />}
                      <span>{isRevealed ? 'Hide' : 'Reveal'}</span>
                    </button>

                    <AudioButton text={ex.japanese || ex.romaji} size="md" />
                  </div>
                </div>

                {/* Sentence Script & English Meaning */}
                <div 
                  className={`p-4 rounded-xl border transition-all ${
                    !isRevealed 
                      ? 'bg-[#131316] border-white/5 cursor-pointer hover:border-white/15' 
                      : 'bg-[#131316] border-white/10'
                  }`}
                  onClick={() => !isRevealed && toggleReveal(ex.id)}
                >
                  {!isRevealed ? (
                    <div className="py-1.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-stone-400 select-none">
                      <div className="flex items-center gap-2 text-xs">
                        <EyeOff size={14} className="text-stone-500 shrink-0" />
                        <span>Text & English meaning are hidden. Listen first, then click to reveal.</span>
                      </div>
                      <span className="text-[11px] font-bold text-[#e57a6f] shrink-0">
                        Tap to Reveal
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-2 animate-fadeIn">
                      {/* Japanese Script */}
                      <div className="text-base md:text-lg font-bold text-white font-mincho leading-relaxed">
                        {ex.japanese || ex.romaji}
                      </div>

                      {/* Romaji */}
                      {ex.romaji && (
                        <div className="text-xs text-stone-400 font-sans">
                          {ex.romaji}
                        </div>
                      )}

                      {/* English Meaning */}
                      {ex.english && (
                        <div className="text-xs text-stone-300 mt-2 pt-2 border-t border-white/5 flex items-start gap-2">
                          <span className="text-[10px] font-medium text-stone-400 px-1.5 py-0.5 rounded bg-white/5 border border-white/5 shrink-0">
                            English
                          </span>
                          <span className="leading-relaxed">{ex.english}</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
