import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, 
  Play, 
  Pause, 
  Square,
  Mic, 
  User, 
  Repeat,
  Clock
} from 'lucide-react';
import n5Data from '../data/n5Data';
import AudioButton from '../components/AudioButton';
import audioService from '../services/audioService';

const SPEAKER_STYLES = [
  {
    avatar: 'bg-[#222227] text-stone-200 border-white/10',
    name: 'text-stone-200',
    bubble: 'bg-[#17171b] border-white/5',
    align: 'mr-auto'
  },
  {
    avatar: 'bg-[#c53d33]/15 text-[#e57a6f] border-[#c53d33]/30',
    name: 'text-[#e57a6f]',
    bubble: 'bg-[#1b191d] border-white/10',
    align: 'ml-auto'
  },
  {
    avatar: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    name: 'text-amber-300',
    bubble: 'bg-[#19191d] border-white/10',
    align: 'mr-auto'
  }
];

export default function ConvoView() {
  const [selectedConvoId, setSelectedConvoId] = useState(n5Data.conversations[0]?.id || '');
  const [playingIndex, setPlayingIndex] = useState(-1);
  const [playbackPhase, setPlaybackPhase] = useState('idle'); // 'idle' | 'speaking' | 'gap' | 'user_turn'
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [roleplayCharacter, setRoleplayCharacter] = useState(null);
  const [showEnglish, setShowEnglish] = useState(true);
  const [showRomaji, setShowRomaji] = useState(true);
  const [turnPauseSec, setTurnPauseSec] = useState(1.2); // Conversational gap between speakers
  const [isLooping, setIsLooping] = useState(false);

  const playbackTokenRef = useRef(0);
  const turnPauseRef = useRef(turnPauseSec);
  turnPauseRef.current = turnPauseSec;
  const isLoopingRef = useRef(isLooping);
  isLoopingRef.current = isLooping;
  const roleplayRef = useRef(roleplayCharacter);
  roleplayRef.current = roleplayCharacter;
  const lineRefs = useRef([]);

  const convo = n5Data.conversations.find(c => c.id === selectedConvoId) || n5Data.conversations[0];
  const lines = convo?.lines || [];

  // Unique speakers in this dialogue
  const speakers = Array.from(new Set(lines.map(l => l.speaker.replace(/[:：]/g, '').trim()))).filter(Boolean);

  // Auto-scroll active line cleanly into view
  useEffect(() => {
    if (playingIndex >= 0 && lineRefs.current[playingIndex]) {
      try {
        lineRefs.current[playingIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch {}
    }
  }, [playingIndex]);

  // Cancellable sleep helper so Stop responds instantaneously
  const cancellableWait = (ms, token) => {
    return new Promise((resolve) => {
      const start = Date.now();
      const timer = setInterval(() => {
        if (playbackTokenRef.current !== token) {
          clearInterval(timer);
          resolve(false);
        } else if (Date.now() - start >= ms) {
          clearInterval(timer);
          resolve(true);
        }
      }, 50);
    });
  };

  const stopAutoPlay = () => {
    playbackTokenRef.current = 0;
    setIsAutoPlaying(false);
    setPlayingIndex(-1);
    setPlaybackPhase('idle');
    audioService.stop();
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      playbackTokenRef.current = 0;
      audioService.stop();
    };
  }, []);

  const startAutoPlay = async (startFromIdx = 0) => {
    if (lines.length === 0) return;

    // Cancel any previous loop cleanly before starting
    playbackTokenRef.current = 0;
    audioService.stop();

    const token = Date.now();
    playbackTokenRef.current = token;
    setIsAutoPlaying(true);

    const runDialogue = async (startIndex) => {
      for (let i = startIndex; i < lines.length; i++) {
        if (playbackTokenRef.current !== token) return;

        setPlayingIndex(i);
        const line = lines[i];
        const speakerClean = line.speaker.replace(/[:：]/g, '').trim();
        const prevSpeaker = i > 0 ? lines[i - 1].speaker.replace(/[:：]/g, '').trim() : null;
        const activeRole = roleplayRef.current;

        const isUserTurn = Boolean(
          activeRole && speakerClean.toLowerCase().includes(activeRole.toLowerCase())
        );

        // Update lock-screen media info for mobile listeners
        audioService.setMediaSession({
          title: `${speakerClean}: ${line.japanese || line.romaji}`,
          artist: line.english || convo?.title || 'JLPT N5 Conversation',
          album: convo?.title || 'Dialogues',
          onPause: () => stopAutoPlay()
        });

        if (isUserTurn) {
          // User's speaking turn in Roleplay Mode
          setPlaybackPhase('user_turn');
          const waitForUserMs = Math.max(3200, (line.japanese?.length || 10) * 240);
          const ok = await cancellableWait(waitForUserMs, token);
          if (!ok) return;
        } else {
          // AI character speaks: AWAIT full completion before adding conversational pause
          setPlaybackPhase('speaking');
          await audioService.speak(line.japanese || line.romaji);
          if (playbackTokenRef.current !== token) return;
        }

        // Real conversational pause AFTER the line finishes (only between lines, not after final line unless looping)
        const hasNextLine = i + 1 < lines.length;
        if (hasNextLine) {
          setPlaybackPhase('gap');
          const nextSpeaker = lines[i + 1].speaker.replace(/[:：]/g, '').trim();
          const basePauseMs = Math.round(turnPauseRef.current * 1000);
          // Slightly longer natural beat when turn passes to a different speaker
          const pauseMs = nextSpeaker !== speakerClean ? Math.round(basePauseMs * 1.15) : Math.round(basePauseMs * 0.75);
          const ok = await cancellableWait(pauseMs, token);
          if (!ok) return;
        } else if (prevSpeaker !== null && isLoopingRef.current) {
          setPlaybackPhase('gap');
          const ok = await cancellableWait(Math.max(1800, turnPauseRef.current * 1400), token);
          if (!ok) return;
        }
      }

      if (playbackTokenRef.current === token && isLoopingRef.current) {
        await runDialogue(0);
      } else if (playbackTokenRef.current === token) {
        stopAutoPlay();
      }
    };

    await runDialogue(startFromIdx);
  };

  const activeLineSpeaker = playingIndex >= 0 && lines[playingIndex]
    ? lines[playingIndex].speaker.replace(/[:：]/g, '').trim()
    : '';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Header */}
      <div className="bento-box p-6 md:p-8 relative overflow-hidden space-y-5">
        <div className="kamon-watermark">話</div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 relative z-10">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#c53d33]/10 border border-[#c53d33]/30 text-[#e57a6f] text-xs font-medium">
              <MessageSquare size={13} />
              <span>CONVERSATIONS & ROLEPLAY</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold font-mincho text-white tracking-tight">{convo?.title}</h1>
            <p className="text-xs text-stone-300 leading-relaxed max-w-xl">
              Natural turn-by-turn Japanese dialogues with breathing pauses between speakers. Play the whole scene or choose a character for roleplay.
            </p>
          </div>

          {/* Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            {isAutoPlaying ? (
              <button
                onClick={stopAutoPlay}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold border border-white/10 transition-all cursor-pointer"
              >
                <Square size={12} className="fill-white" />
                <span>Stop Dialogue</span>
              </button>
            ) : (
              <button
                onClick={() => startAutoPlay(0)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#c53d33] hover:bg-[#b12f26] text-white text-xs font-bold shadow-md shadow-[#c53d33]/20 transition-all cursor-pointer"
              >
                <Play size={13} className="fill-white" />
                <span>Play Conversation</span>
              </button>
            )}
          </div>
        </div>

        {/* Conversational Controls Bar */}
        <div className="pt-4 border-t border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs relative z-10">
          <div className="flex flex-wrap items-center gap-2">
            {/* Turn Pause Timing Selector */}
            <div className="flex items-center gap-1 bg-[#131316] p-1 rounded-xl border border-white/5">
              <span className="text-stone-400 px-1.5 flex items-center gap-1 text-[11px]">
                <Clock size={11} />
                <span>Turn Pause:</span>
              </span>
              {[
                { val: 0.7, label: 'Quick (0.7s)' },
                { val: 1.2, label: 'Natural (1.2s)' },
                { val: 2.0, label: 'Slow (2.0s)' }
              ].map(opt => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setTurnPauseSec(opt.val)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
                    turnPauseSec === opt.val
                      ? 'bg-[#c53d33] text-white'
                      : 'text-stone-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Loop Toggle */}
            <button
              type="button"
              onClick={() => setIsLooping(prev => !prev)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium border transition-all cursor-pointer ${
                isLooping
                  ? 'bg-[#c53d33]/15 border-[#c53d33]/40 text-[#e57a6f]'
                  : 'bg-[#131316] border-white/5 text-stone-400 hover:text-white'
              }`}
            >
              <Repeat size={12} />
              <span>Loop {isLooping ? 'ON' : 'OFF'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEnglish(prev => !prev)}
              className={`px-3 py-1.5 rounded-xl font-medium border transition-all cursor-pointer ${
                showEnglish
                  ? 'bg-[#1e1e24] border-white/20 text-white'
                  : 'bg-[#131316] border-white/5 text-stone-400 hover:text-white'
              }`}
            >
              English: {showEnglish ? 'Shown' : 'Hidden'}
            </button>

            <button
              onClick={() => setShowRomaji(prev => !prev)}
              className={`px-3 py-1.5 rounded-xl font-medium border transition-all cursor-pointer ${
                showRomaji
                  ? 'bg-[#1e1e24] border-white/20 text-white'
                  : 'bg-[#131316] border-white/5 text-stone-400 hover:text-white'
              }`}
            >
              Romaji: {showRomaji ? 'Shown' : 'Hidden'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Conversational Status Strip (Shown when playing) */}
      {isAutoPlaying && (
        <div className="p-3.5 rounded-xl bg-[#17171b] border border-[#c53d33]/40 flex items-center justify-between gap-3 text-xs animate-fadeIn">
          <div className="flex items-center gap-3">
            {playbackPhase === 'speaking' ? (
              <div className="flex items-center gap-0.5 px-2 py-1 rounded bg-[#c53d33]/20">
                <span className="wave-bar h-2 bg-[#e57a6f]"></span>
                <span className="wave-bar h-3.5 bg-[#e57a6f]"></span>
                <span className="wave-bar h-2 bg-[#e57a6f]"></span>
              </div>
            ) : (
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse ml-1"></span>
            )}
            <span className="font-medium text-white">
              {playbackPhase === 'user_turn'
                ? `Your Turn (${activeLineSpeaker}) — Read aloud!`
                : playbackPhase === 'gap'
                ? 'Natural pause before next speaker...'
                : `${activeLineSpeaker} is speaking...`}
            </span>
          </div>
          <span className="text-stone-400 font-mono">
            Line {playingIndex + 1} / {lines.length}
          </span>
        </div>
      )}

      {/* Scene Selector */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none">
        {n5Data.conversations.map(c => (
          <button
            key={c.id}
            onClick={() => { setSelectedConvoId(c.id); stopAutoPlay(); setRoleplayCharacter(null); }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-all border cursor-pointer ${
              selectedConvoId === c.id
                ? 'bg-[#c53d33] border-[#c53d33] text-white'
                : 'bg-[#17171b] border-white/5 text-stone-400 hover:text-white'
            }`}
          >
            <span>Scene {c.videoNumber}</span>
          </button>
        ))}
      </div>

      {/* Roleplay Character Picker */}
      {speakers.length > 0 && (
        <div className="p-3.5 rounded-xl bg-[#17171b] border border-white/5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-stone-300 font-medium">
            <Mic size={14} className="text-[#e57a6f]" />
            <span>Roleplay Mode:</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setRoleplayCharacter(null)}
              className={`px-2.5 py-1 rounded-lg font-medium border transition-all cursor-pointer ${
                roleplayCharacter === null
                  ? 'bg-[#222227] text-white border-white/20'
                  : 'text-stone-400 border-transparent hover:text-white'
              }`}
            >
              Play All Voices
            </button>

            {speakers.map(spk => (
              <button
                key={spk}
                onClick={() => setRoleplayCharacter(spk)}
                className={`px-2.5 py-1 rounded-lg font-medium border transition-all cursor-pointer ${
                  roleplayCharacter === spk
                    ? 'bg-[#c53d33] text-white border-[#c53d33]'
                    : 'bg-[#131316] text-stone-300 border-white/5 hover:border-white/20'
                }`}
              >
                Play as {spk}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Conversational Chat Bubbles */}
      <div className="space-y-3.5">
        {lines.map((line, idx) => {
          const isActive = playingIndex === idx;
          const speakerClean = line.speaker.replace(/[:：]/g, '').trim();
          const speakerIdx = Math.max(0, speakers.indexOf(speakerClean));
          const style = SPEAKER_STYLES[speakerIdx % SPEAKER_STYLES.length];
          const isUserRole = roleplayCharacter && speakerClean.toLowerCase().includes(roleplayCharacter.toLowerCase());

          return (
            <div
              key={idx}
              ref={el => { lineRefs.current[idx] = el; }}
              className={`max-w-[94%] sm:max-w-[86%] ${style.align} p-4 sm:p-5 rounded-2xl transition-all flex items-start gap-3.5 border ${
                isActive
                  ? 'border-[#c53d33] bg-[#c53d33]/10 shadow-lg shadow-[#c53d33]/10'
                  : style.bubble
              } ${isUserRole ? 'border-l-2 border-l-[#c53d33]' : ''}`}
            >
              {/* Speaker Avatar */}
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0 ${style.avatar}`}>
                {speakerClean ? speakerClean.slice(0, 2) : <User size={14} />}
              </div>

              {/* Speech Bubble Content */}
              <div className="space-y-1 flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`font-bold text-xs ${style.name}`}>{speakerClean}</span>
                  {isUserRole && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-[#c53d33]/20 text-[#e57a6f] border border-[#c53d33]/30">
                      Your Turn
                    </span>
                  )}
                  {isActive && playbackPhase === 'speaking' && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-white/10 text-white animate-pulse">
                      Speaking...
                    </span>
                  )}
                  {isActive && playbackPhase === 'gap' && (
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/15 text-amber-300">
                      Turn pause...
                    </span>
                  )}
                </div>

                <div className="text-base md:text-lg font-bold text-white font-mincho leading-relaxed">
                  {line.japanese || line.romaji}
                </div>

                {showRomaji && line.romaji && (
                  <div className="text-xs text-stone-400 font-sans">
                    {line.romaji}
                  </div>
                )}

                {showEnglish && line.english && (
                  <div className="text-xs text-stone-300 pt-1.5 mt-1.5 border-t border-white/5">
                    {line.english}
                  </div>
                )}
              </div>

              {/* Line Controls: Play single line OR Start conversation from this line */}
              <div className="flex flex-col items-center gap-1.5 shrink-0 self-center">
                <AudioButton text={line.japanese || line.romaji} size="md" />
                <button
                  type="button"
                  onClick={() => startAutoPlay(idx)}
                  className="text-[10px] text-stone-500 hover:text-[#e57a6f] transition-colors cursor-pointer whitespace-nowrap"
                  title="Play conversation starting from this line"
                >
                  From here
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
