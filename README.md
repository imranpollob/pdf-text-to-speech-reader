# ReadAloud

ReadAloud is a free PDF & text to speech reader. Upload PDF, DOCX, TXT, or Markdown files, or paste text, then listen with synchronized sentence and word highlighting.

## ✨ Features

- **📖 Document Reading** — upload PDFs, Markdown, TXT, or DOCX files; PDFs open fitted to the window width and include zoom controls
- **📝 Text Mode** — paste plain text or upload text documents and read them aloud
- **🤖 Local voice model (Kokoro)** — high-quality neural TTS that runs on your own computer via a small Python server (50 voices)
- **🔊 Browser TTS** — zero-setup fallback using the Web Speech API
- **🎯 Interactive Highlighting** — click any sentence to jump to it; dragging to select text doesn't start playback. In PDFs, sentences are highlighted as one continuous shape per line, and captions, headings and footnotes are kept apart from the body text
- **🔤 Word-by-word Highlighting (PDFs)** — the word being spoken is highlighted inside the sentence. With browser voices it follows the engine's word events (voices that send none keep the sentence highlight only); with the local voice model it is an estimate from playback progress, usually within about a word. DOCX, Markdown and TXT currently highlight whole sentences only
- **💾 Smart Caching** — IndexedDB stores generated audio for instant replay
- **⚡ Prefetching** — next 2 sentences fetched in the background for seamless playback
- **🎨 Dark/Light Theme** with smooth transitions
- **📱 Mobile Responsive** — works on phones and tablets

## 🚀 Quick Start

### 1. Frontend

```bash
git clone <repository-url>
cd pdf-text-to-speech-reader
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The app works immediately with browser TTS — no server needed.

### 2. Local voice model (Kokoro, optional, recommended)

High-quality neural voices that run on your own computer: no account, and your text never leaves your machine. Requires [uv](https://docs.astral.sh/uv/getting-started/installation/) (it sets up Python and the dependencies for you).

```bash
cd server
uv run python main.py
```

The first start downloads the voice model (~335 MB, one time) into `server/`; wait for "Kokoro model loaded" in the terminal. The server runs at `http://localhost:8880`. In the app, open the voice popover, switch to the **Local voice model** tab, and pick a voice. The tab shows the same setup steps and a **Check again** button if the server isn't running yet.

The first sentence can take a few seconds to start while the voice is generated on your CPU; the next sentences are prepared in the background.

#### Troubleshooting

- **Windows says "An Application Control policy has blocked this file."** `uv` downloads its own Python, and some Windows setups (for example Smart App Control) block it. Run the server with a Python you already have installed (3.10 or newer) instead:

  ```bash
  uv run --python "C:/path/to/python.exe" python main.py
  ```

- **The tab says the server is running but its model isn't loaded.** Look at the terminal for the reason. If a download was interrupted, delete `server/kokoro-v1.0.onnx` and `server/voices-v1.0.bin` (if present) and start the server again to re-download.
- **No internet on the first start.** Download `kokoro-v1.0.onnx` and `voices-v1.0.bin` from the [kokoro-tts v1.0.0 release](https://github.com/nazdridoy/kokoro-tts/releases/tag/v1.0.0) and put them in `server/`.

## 📖 Usage

1. **Upload a document** — drag and drop a PDF, Markdown, TXT, or DOCX file onto the upload area
2. **Paste text** — enter your text and open it in the reader
3. Click any sentence to start playback from that point
4. Use the audio bar: ▶ Play/Pause, ◀ Previous, ▶ Next sentence
5. Open the 💬 voice popover to switch between Browser voices and the Local voice model

## 🏗️ Tech Stack

| Layer       | Technology                        |
| ----------- | --------------------------------- |
| Framework   | Next.js 16 (Turbopack), React 19  |
| Styling     | Tailwind CSS v4                   |
| State       | Zustand 5                         |
| PDF         | PDF.js 5                          |
| Markdown    | markdown-it                        |
| DOCX        | Mammoth.js                         |
| Caching     | IndexedDB (idb-keyval)            |
| Local TTS   | kokoro-onnx 0.5, FastAPI, uvicorn |
| Browser TTS | Web Speech API                    |
| Language    | TypeScript / Python 3.10+         |

## 🛠️ Project Structure

```
├── app/              # Next.js app router (layout, page, globals.css)
├── components/       # UI & audio components (Header, PlayerBar, VoiceSheet, SpeedMenu, PageNavigator, PdfViewer, TextViewer, FormattedDocumentViewer, AudioEngine, Icons)
├── store/            # Zustand store (audio state, TTS logic, prefetch, spoken word)
├── lib/              # Text and highlight logic
│   ├── text-normalizer.ts   # PDF + plain text → sentence segments
│   ├── block-breaks.ts      # detects caption/heading/footnote blocks from line geometry
│   ├── line-rects.ts        # merges word boxes into per-line highlight shapes
│   ├── segment-overlay.ts   # draws sentence and word highlights over the PDF page
│   ├── word-map.ts          # maps a spoken word back to the page text
│   └── word-timing.ts       # estimates the spoken word from audio progress
├── tests/            # Unit tests (npm test)
├── types/            # Shared TypeScript types
└── server/           # Python FastAPI Kokoro TTS backend
    ├── main.py
    ├── download.py   # first-run model download
    └── pyproject.toml
```

## 🧪 Development

```bash
npm test      # unit tests for text normalization, highlighting and word mapping
npm run lint
```

