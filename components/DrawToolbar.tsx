'use client';

import React, { useEffect } from 'react';
import { useAudioStore } from '../store/use-audio-store';
import { useDrawingStore, PEN_COLORS } from '../store/use-drawing-store';
import { cn } from '../lib/cn';
import { PencilIcon, EraserIcon, UndoIcon, TrashIcon } from './Icons';

const toolButton =
  'w-7 h-7 rounded-full flex items-center justify-center border-0 cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed';

/**
 * Pencil toggle for drawing over the PDF, sitting above the page navigator.
 * Turning it on pauses reading; pressing play turns it off again.
 */
export const DrawToolbar: React.FC = () => {
  const drawMode = useAudioStore((s) => s.drawMode);
  const setDrawMode = useAudioStore((s) => s.setDrawMode);
  const currentPage = useAudioStore((s) => s.currentPage);
  const tool = useDrawingStore((s) => s.tool);
  const color = useDrawingStore((s) => s.color);
  const setTool = useDrawingStore((s) => s.setTool);
  const setColor = useDrawingStore((s) => s.setColor);
  const undo = useDrawingStore((s) => s.undo);
  const clearPage = useDrawingStore((s) => s.clearPage);
  const canUndo = useDrawingStore((s) => s.history.length > 0);
  const pageHasStrokes = useDrawingStore((s) => (s.pages[currentPage]?.length ?? 0) > 0);

  // Esc leaves draw mode; Ctrl/Cmd+Z undoes while drawing.
  useEffect(() => {
    if (!drawMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawMode(false);
      else if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawMode, setDrawMode, undo]);

  return (
    <div
      className="fixed bottom-[8.75rem] sm:bottom-[9.75rem] left-4 z-[900] pointer-events-auto animate-fade-in [&_button]:select-none [&_button]:caret-transparent"
      role="toolbar"
      aria-label="Drawing tools"
    >
      <div
        className={cn(
          'flex items-center gap-1 rounded-full bg-navbar/95 backdrop-blur-md border border-navbar-border shadow-md',
          drawMode ? 'p-1 pr-2' : 'p-1'
        )}
      >
        <button
          type="button"
          onClick={() => setDrawMode(!drawMode)}
          className={cn(
            'w-7 h-7 rounded-full flex items-center justify-center border-0 cursor-pointer transition-colors',
            drawMode
              ? 'bg-primary text-white hover:bg-primary-hover'
              : 'bg-transparent text-muted hover:text-foreground hover:bg-navbar-control'
          )}
          title={drawMode ? 'Stop drawing (Esc)' : 'Draw on the page (pauses reading)'}
          aria-label={drawMode ? 'Stop drawing' : 'Draw on the page'}
          aria-pressed={drawMode}
        >
          <PencilIcon size={14} />
        </button>

        {drawMode && (
          <>
            <div className="flex items-center gap-1 pl-1">
              {PEN_COLORS.map((c) => {
                const active = tool === 'pen' && color === c;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    className={cn(
                      'w-5 h-5 rounded-full border-2 cursor-pointer transition-transform hover:scale-110',
                      active ? 'border-foreground scale-110' : 'border-navbar-border'
                    )}
                    style={{ backgroundColor: c }}
                    title="Pen colour"
                    aria-label={`Pen colour ${c}`}
                    aria-pressed={active}
                  />
                );
              })}
            </div>

            <div className="w-px h-5 bg-navbar-border mx-1" aria-hidden="true" />

            <button
              type="button"
              onClick={() => setTool(tool === 'eraser' ? 'pen' : 'eraser')}
              className={cn(
                toolButton,
                tool === 'eraser'
                  ? 'bg-primary/15 text-primary'
                  : 'bg-transparent text-muted hover:text-foreground hover:bg-navbar-control'
              )}
              title="Eraser: drag over a line to remove it"
              aria-label="Eraser"
              aria-pressed={tool === 'eraser'}
            >
              <EraserIcon size={14} />
            </button>
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              className={cn(toolButton, 'bg-transparent text-muted hover:text-foreground hover:bg-navbar-control')}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <UndoIcon size={14} />
            </button>
            <button
              type="button"
              onClick={() => clearPage(currentPage)}
              disabled={!pageHasStrokes}
              className={cn(toolButton, 'bg-transparent text-muted hover:text-error hover:bg-error/10')}
              title={`Clear drawings on page ${currentPage}`}
              aria-label={`Clear drawings on page ${currentPage}`}
            >
              <TrashIcon size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
