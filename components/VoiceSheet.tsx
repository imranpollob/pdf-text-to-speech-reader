'use client';

import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useAudioStore } from '../store/use-audio-store';
import { cn } from '../lib/cn';
import { useAnchorPosition } from '../lib/use-anchor-position';
import {
  VoiceIcon,
  HeadphonesIcon,
  BotIcon,
  SearchIcon,
  CheckIcon,
  CloseIcon,
  SparklesIcon,
} from './Icons';

interface VoiceSheetProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const REPO_URL = 'https://github.com/imranpollob/pdf-text-to-speech-reader';
const UV_INSTALL_URL = 'https://docs.astral.sh/uv/getting-started/installation/';

type LocalVoiceStatus = 'checking' | 'offline' | 'no-model' | 'ready';

/** A shell command with a copy button. */
const CommandBox: React.FC<{ command: string }> = ({ command }) => {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be unavailable; the text is still selectable.
    }
  };

  return (
    <div className="flex items-stretch gap-1.5">
      <code className="flex-1 min-w-0 text-xs bg-background px-2.5 py-1.5 rounded border border-border font-mono text-primary select-all break-all">
        {command}
      </code>
      <button
        type="button"
        onClick={copy}
        className="shrink-0 px-2 text-[11px] font-semibold rounded border border-border bg-background text-muted hover:text-foreground hover:border-primary transition-colors cursor-pointer"
        aria-label={`Copy command: ${command}`}
      >
        {copied ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
};

/** Setup guide shown on the "Local voice model" tab when no server answers. */
const LocalVoiceGuide: React.FC<{
  status: 'offline' | 'no-model';
  serverUrl: string;
  onCheckAgain: () => void;
}> = ({ status, serverUrl, onCheckAgain }) => (
  <div className="p-3 bg-surface-hover border border-border rounded-xl flex flex-col gap-3 text-left">
    {status === 'offline' ? (
      <>
        <div>
          <div className="text-sm font-semibold text-foreground">
            High-quality voices that run on your computer
          </div>
          <p className="text-xs text-muted leading-relaxed mt-1">
            Kokoro is a free neural voice model. It runs on your own machine, so there&rsquo;s no
            account and your text never leaves your computer. One-time setup, about 5 minutes:
          </p>
        </div>

        <ol className="flex flex-col gap-3 m-0 p-0 list-none text-xs text-foreground">
          <li className="flex flex-col gap-1.5">
            <span className="font-semibold">
              1. Install <span className="font-mono">uv</span> (a small tool that runs the server)
            </span>
            <a
              href={UV_INSTALL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline underline-offset-2"
            >
              Open the uv install page
            </a>
          </li>
          <li className="flex flex-col gap-1.5">
            <span className="font-semibold">2. Download the voice server</span>
            <CommandBox command={`git clone ${REPO_URL}`} />
            <CommandBox command="cd pdf-text-to-speech-reader/server" />
          </li>
          <li className="flex flex-col gap-1.5">
            <span className="font-semibold">3. Start it</span>
            <CommandBox command="uv run python main.py" />
            <span className="text-muted leading-relaxed">
              The first start downloads the voice model (about 335 MB). Wait until the terminal
              says &ldquo;Kokoro model loaded&rdquo;, then check again.
            </span>
          </li>
        </ol>
      </>
    ) : (
      <div>
        <div className="text-sm font-semibold text-foreground">
          The voice server is running, but its model isn&rsquo;t loaded
        </div>
        <p className="text-xs text-muted leading-relaxed mt-1">
          The first start downloads the model (about 335 MB) and can take a few minutes. Watch the
          terminal where the server is running: once it says &ldquo;Kokoro model loaded&rdquo;,
          check again. If it printed an error instead, fix that and restart the server.
        </p>
      </div>
    )}

    <div className="flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={onCheckAgain}
        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-primary text-white border-0 cursor-pointer hover:opacity-90 transition-opacity"
      >
        Check again
      </button>
      <span className="text-[11px] text-muted truncate">Looking for {serverUrl}</span>
    </div>

    <p className="text-[11px] text-muted m-0">
      Optional. Browser voices work without any setup.
    </p>
  </div>
);

export const VoiceSheet: React.FC<VoiceSheetProps> = ({ isOpen, onClose, triggerRef }) => {
  const ttsEngine = useAudioStore((s) => s.ttsEngine);
  const setTtsEngine = useAudioStore((s) => s.setTtsEngine);
  const selectedVoice = useAudioStore((s) => s.selectedVoice);
  const setSelectedVoice = useAudioStore((s) => s.setSelectedVoice);
  const kokoroVoice = useAudioStore((s) => s.kokoroVoice);
  const setKokoroVoice = useAudioStore((s) => s.setKokoroVoice);
  const kokoroServerUrl = useAudioStore((s) => s.kokoroServerUrl);

  const [activeTab, setActiveTab] = useState<'browser' | 'kokoro'>(ttsEngine);
  const [searchQuery, setSearchQuery] = useState('');
  const [browserVoices, setBrowserVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [kokoroVoices, setKokoroVoices] = useState<string[]>([]);
  const [localStatus, setLocalStatus] = useState<LocalVoiceStatus>('checking');
  const [localCheck, setLocalCheck] = useState(0);
  const sheetRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const anchor = useAnchorPosition(triggerRef, isOpen);

  // Sync tab with engine when opened
  useEffect(() => {
    if (isOpen) {
      queueMicrotask(() => {
        setActiveTab(ttsEngine);
        setSearchQuery('');
        searchInputRef.current?.focus();
      });
    }
  }, [isOpen, ttsEngine]);

  // Load browser voices
  useEffect(() => {
    const loadVoices = () => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      const vs = window.speechSynthesis.getVoices();
      setBrowserVoices(vs);
      if (!selectedVoice && vs.length > 0) {
        const en = vs.find((v) => v.lang.startsWith('en')) || vs[0];
        if (en) setSelectedVoice(en.voiceURI);
      }
    };
    loadVoices();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.onvoiceschanged = null;
      }
    };
  }, [selectedVoice, setSelectedVoice]);

  // Ask the local voice server for its voices when the sheet opens (or on "Check again").
  // 503 means the server is up but has no model loaded yet; a network error means it isn't running.
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    queueMicrotask(() => {
      if (active) setLocalStatus('checking');
    });

    fetch(`${kokoroServerUrl}/voices`)
      .then(async (r) => {
        if (!active) return;
        if (!r.ok) {
          setKokoroVoices([]);
          setLocalStatus(r.status === 503 ? 'no-model' : 'offline');
          return;
        }
        const data = await r.json();
        const voices: string[] = data.voices ?? [];
        setKokoroVoices(voices);
        setLocalStatus(voices.length > 0 ? 'ready' : 'no-model');
      })
      .catch(() => {
        if (!active) return;
        setKokoroVoices([]);
        setLocalStatus('offline');
      });

    return () => {
      active = false;
    };
  }, [isOpen, kokoroServerUrl, localCheck]);

  // Close on outside click
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (
        sheetRef.current &&
        !sheetRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        onClose();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen, onClose, triggerRef]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const filteredBrowser = browserVoices.filter(
    (v) =>
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.lang.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredKokoro = kokoroVoices.filter((v) =>
    v.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Portalled to <body>: the player bar's backdrop blur would otherwise trap `position: fixed`.
  return createPortal(
    <>
      {/* Dimmed backdrop: mobile only; on desktop the popover leaves the page readable */}
      <div
        className="fixed inset-0 bg-black/45 z-[1100] backdrop-blur-xs animate-fade-in-fast md:hidden"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet Container: Centered bottom drawer on mobile, floating popover on desktop */}
      <div
        ref={sheetRef}
        className={cn(
          'z-[1200] bg-surface border border-border shadow-2xl flex flex-col',
          'max-md:fixed max-md:bottom-0 max-md:left-0 max-md:right-0 max-md:max-h-[85vh] max-md:rounded-t-3xl max-md:p-5 max-md:safe-bottom max-md:animate-slide-up',
          'md:fixed md:left-[var(--pop-left)] md:bottom-[var(--pop-bottom)] md:w-[380px] md:max-h-[min(520px,calc(100vh-var(--pop-bottom)-12px))] md:rounded-2xl md:p-4 md:animate-fade-in-fast'
        )}
        style={
          {
            // Left-align with the voice button, kept inside the viewport.
            '--pop-left': `${anchor ? Math.max(12, Math.min(anchor.left, window.innerWidth - 380 - 12)) : 12}px`,
            '--pop-bottom': `${anchor?.bottom ?? 80}px`,
          } as React.CSSProperties
        }
        role="dialog"
        aria-modal="true"
        aria-label="Select voice"
      >
        {/* Header with drag indicator & close button */}
        <div className="flex items-center justify-between pb-3 border-b border-border/60">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-primary-subtle text-primary flex items-center justify-center">
              <HeadphonesIcon size={18} />
            </div>
            <div>
              <h3 className="font-heading font-bold text-foreground text-base leading-tight">
                Speech Voice
              </h3>
              <p className="text-xs text-muted">Browser voices or a local voice model</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-muted hover:text-foreground hover:bg-border/40 transition-colors cursor-pointer border-0 bg-transparent"
            aria-label="Close voice menu"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex gap-1.5 p-1 rounded-xl bg-navbar-control border border-navbar-control-border my-3">
          <button
            type="button"
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-all duration-150',
              activeTab === 'browser'
                ? 'bg-surface text-primary shadow-xs font-bold'
                : 'bg-transparent text-muted hover:text-foreground'
            )}
            onClick={() => {
              setActiveTab('browser');
              setSearchQuery('');
            }}
          >
            <VoiceIcon size={14} />
            <span>Browser Voices ({browserVoices.length})</span>
          </button>

          <button
            type="button"
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold border-0 cursor-pointer transition-all duration-150',
              activeTab === 'kokoro'
                ? 'bg-surface text-primary shadow-xs font-bold'
                : 'bg-transparent text-muted hover:text-foreground'
            )}
            onClick={() => {
              setActiveTab('kokoro');
              setSearchQuery('');
            }}
          >
            <BotIcon size={14} />
            <span>Local voice model</span>
          </button>
        </div>

        {/* Search input */}
        <div className="relative mb-2.5">
          <SearchIcon
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none"
          />
          <input
            ref={searchInputRef}
            type="text"
            className="w-full pl-9 pr-8 py-2 text-sm rounded-lg border border-border bg-background text-foreground outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder={
              activeTab === 'browser' ? 'Search by name or language…' : 'Search local voices…'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground bg-transparent border-0 cursor-pointer p-0.5"
            >
              <CloseIcon size={14} />
            </button>
          )}
        </div>

        {/* Voice list */}
        <div className="flex-1 overflow-y-auto max-h-[300px] flex flex-col gap-1 pr-1 [scrollbar-width:thin]">
          {activeTab === 'browser' ? (
            filteredBrowser.length > 0 ? (
              filteredBrowser.map((v) => {
                const isSelected = ttsEngine === 'browser' && selectedVoice === v.voiceURI;
                return (
                  <button
                    key={v.voiceURI}
                    type="button"
                    className={cn(
                      'flex items-center justify-between p-2.5 rounded-xl text-left border cursor-pointer transition-all duration-150',
                      isSelected
                        ? 'bg-primary/10 border-primary text-primary font-semibold shadow-xs'
                        : 'bg-transparent border-transparent hover:bg-surface-hover hover:border-border text-foreground'
                    )}
                    onClick={() => {
                      setSelectedVoice(v.voiceURI);
                      setTtsEngine('browser');
                      onClose();
                    }}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <span className="text-sm truncate font-medium">{v.name}</span>
                      <span className="text-xs text-muted truncate">{v.lang}</span>
                    </div>
                    {isSelected && (
                      <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                        <CheckIcon size={14} />
                      </span>
                    )}
                  </button>
                );
              })
            ) : (
              <div className="py-8 text-center text-muted text-sm flex flex-col items-center gap-1">
                <span>No voices found matching &ldquo;{searchQuery}&rdquo;</span>
              </div>
            )
          ) : (
            // Local voice model tab
            localStatus === 'checking' ? (
              <div className="py-10 flex flex-col items-center justify-center text-muted gap-2">
                <div className="w-7 h-7 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                <span className="text-xs">Looking for your local voice server…</span>
              </div>
            ) : localStatus === 'offline' || localStatus === 'no-model' ? (
              <LocalVoiceGuide
                status={localStatus}
                serverUrl={kokoroServerUrl}
                onCheckAgain={() => setLocalCheck((n) => n + 1)}
              />
            ) : filteredKokoro.length > 0 ? (
              filteredKokoro.map((v) => {
                const isSelected = ttsEngine === 'kokoro' && kokoroVoice === v;
                return (
                  <button
                    key={v}
                    type="button"
                    className={cn(
                      'flex items-center justify-between p-2.5 rounded-xl text-left border cursor-pointer transition-all duration-150',
                      isSelected
                        ? 'bg-primary/10 border-primary text-primary font-semibold shadow-xs'
                        : 'bg-transparent border-transparent hover:bg-surface-hover hover:border-border text-foreground'
                    )}
                    onClick={() => {
                      setKokoroVoice(v);
                      setTtsEngine('kokoro');
                      onClose();
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0 pr-2">
                      <SparklesIcon size={14} className="text-primary shrink-0" />
                      <span className="text-sm truncate font-medium">{v}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-primary-subtle text-primary font-medium">
                        neural
                      </span>
                      {isSelected && (
                        <span className="w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center shrink-0">
                          <CheckIcon size={14} />
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            ) : (
              <div className="py-8 text-center text-muted text-sm">
                No Kokoro voice matches &ldquo;{searchQuery}&rdquo;
              </div>
            )
          )}
        </div>
      </div>
    </>,
    document.body
  );
};
