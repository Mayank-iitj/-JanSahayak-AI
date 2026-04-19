"use client";

import { useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Mic, MicOff, Loader2, Upload, Volume2, FileText, Sparkles, CheckCircle2, XCircle } from 'lucide-react';
import { simplifyDocument } from '../../lib/api';
import { saveHistoryEntry } from '../../lib/history';

export default function SimplifierPage() {
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [language, setLanguage] = useState('en');
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const fileInputRef = useRef(null);

  const recognition = useMemo(() => {
    if (typeof window === 'undefined') {
      return null;
    }
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }, []);

  const handleFile = (selectedFile) => {
    if (!selectedFile) {
      return;
    }
    setFile(selectedFile);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      const output = await simplifyDocument({ text, file, language });
      setResult(output);
      setMessage('Document simplified successfully. You can copy, speak, or save the result now.');
      const owner = typeof window !== 'undefined' ? window.localStorage.getItem('jansahayak.user') || 'guest' : 'guest';
      saveHistoryEntry({ type: 'document', created_at: new Date().toISOString(), text, file_name: file?.name || '', result: output }, owner);
    } catch (exception) {
      setMessage(exception.message || 'Unable to simplify document');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeechToText = () => {
    if (!recognition) {
      setMessage('Speech recognition is not supported in this browser.');
      return;
    }

    const SpeechRecognitionClass = recognition;
    const recognizer = new SpeechRecognitionClass();
    recognizer.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    recognizer.interimResults = false;
    recognizer.maxAlternatives = 1;
    recognizer.onstart = () => setListening(true);
    recognizer.onend = () => setListening(false);
    recognizer.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setText((current) => `${current.trim()} ${transcript}`.trim());
    };
    recognizer.start();
  };

  const speakSummary = () => {
    if (!result || typeof window === 'undefined' || !window.speechSynthesis) {
      setMessage('Speech output is not available in this browser.');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(result.summary || result.eli15_summary || '');
    utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  };

  const copySummary = async () => {
    if (!result) {
      return;
    }
    try {
      await navigator.clipboard.writeText([result.eli15_summary, ...(result.bullet_summary || []), ...(result.key_actions || [])].join('\n'));
      setMessage('Summary copied to clipboard.');
    } catch (exception) {
      setMessage(exception.message || 'Unable to copy the summary.');
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <motion.section initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-[2rem] p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.25em] text-cyan-200/70">Document simplifier</p>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">Turn legal or welfare text into plain language.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
              Paste text, drop a PDF, and let JanSahayak AI explain it in simple language with actions, warnings, and a short summary.
            </p>
          </div>

          <div className="flex items-center gap-3 rounded-full border border-white/10 bg-white/5 p-2 text-sm text-slate-300">
            <span className="px-3">Language</span>
            <select
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              className="rounded-full border border-white/10 bg-slate-950/50 px-4 py-2 text-white outline-none"
            >
              <option value="en">English</option>
              <option value="hi">Hindi</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div
              onDragEnter={() => setDragActive(true)}
              onDragLeave={() => setDragActive(false)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={handleDrop}
              className={`rounded-[1.75rem] border border-dashed p-6 transition ${dragActive ? 'border-cyan-400 bg-cyan-400/10' : 'border-white/15 bg-white/5'}`}
            >
              <div className="flex flex-col items-center justify-center gap-4 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-cyan-200">
                  <Upload size={22} />
                </div>
                <div>
                  <div className="text-lg font-medium text-white">Drag and drop a PDF or text file</div>
                  <p className="mt-2 text-sm text-slate-400">Or attach a file and keep the text box for quick edits.</p>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-full border border-white/12 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
                >
                  Choose file
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.txt,.md,.doc,.docx"
                  className="hidden"
                  onChange={(event) => handleFile(event.target.files?.[0])}
                />
                {file ? <div className="text-sm text-emerald-200">Selected: {file.name}</div> : null}
              </div>
            </div>

            <label className="block space-y-2 text-sm text-slate-300">
              <span>Paste text</span>
              <textarea
                value={text}
                onChange={(event) => setText(event.target.value)}
                rows={12}
                className="w-full rounded-[1.75rem] border border-white/10 bg-slate-950/55 px-4 py-4 text-white outline-none transition placeholder:text-slate-500 focus:border-cyan-400/40"
                placeholder="Paste document text here..."
              />
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-3 font-medium text-slate-950 transition hover:scale-[1.01]"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                Simplify document
              </button>
              <button
                type="button"
                onClick={handleSpeechToText}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10"
              >
                {listening ? <MicOff size={18} /> : <Mic size={18} />}
                {listening ? 'Listening...' : 'Voice input'}
              </button>
              <button
                type="button"
                onClick={speakSummary}
                disabled={!result}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Volume2 size={18} />
                Speak result
              </button>
              <button
                type="button"
                onClick={copySummary}
                disabled={!result}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/5 px-5 py-3 font-medium text-white transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Copy size={18} />
                Copy summary
              </button>
            </div>

            {message ? <div className="rounded-2xl border border-emerald-400/20 bg-emerald-400/10 p-4 text-sm text-emerald-100">{message}</div> : null}
          </form>

          <div className="space-y-4">
            <div className="glass-panel rounded-[1.75rem] p-6">
              <div className="flex items-center gap-2 text-sm uppercase tracking-[0.25em] text-cyan-200/70">
                <FileText size={15} />
                Output panel
              </div>
              <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                {result ? result.summary : 'Your simplified explanation will appear here.'}
              </div>

              {result ? (
                <div className="mt-5 space-y-4">
                  <Card title={result.title || 'Summary'} icon={CheckCircle2}>
                    <p className="text-sm leading-6 text-slate-300">{result.eli15_summary}</p>
                  </Card>

                  <Card title="Bullet summary" icon={Sparkles}>
                    <ul className="space-y-2 text-sm leading-6 text-slate-300">
                      {(result.bullet_summary || []).map((bullet) => (
                        <li key={bullet} className="flex gap-2">
                          <span className="mt-2 h-2.5 w-2.5 rounded-full bg-cyan-300" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card title="Key actions" icon={CheckCircle2}>
                    <ul className="space-y-2 text-sm leading-6 text-slate-300">
                      {(result.key_actions || []).map((item) => (
                        <li key={item} className="flex gap-2">
                          <span className="mt-2 h-2.5 w-2.5 rounded-full bg-emerald-300" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>

                  <Card title="Warnings" icon={XCircle}>
                    <ul className="space-y-2 text-sm leading-6 text-slate-300">
                      {(result.warnings || []).map((item) => (
                        <li key={item} className="flex gap-2 text-amber-100">
                          <span className="mt-2 h-2.5 w-2.5 rounded-full bg-amber-300" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </motion.section>
    </div>
  );
}

function Card({ title, icon: Icon, children }) {
  return (
    <div className="rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
      <div className="flex items-center gap-2 text-sm font-medium text-white">
        <Icon size={15} className="text-cyan-200" />
        {title}
      </div>
      <div className="mt-3">{children}</div>
    </div>
  );
}