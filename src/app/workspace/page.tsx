"use client";

import { useState, useRef, type DragEvent } from "react";
import { motion } from "framer-motion";
import {
  UploadCloud,
  ScanLine,
  Check,
  Copy,
  Sparkles,
  Plus,
  FileCode2,
  Cpu,
  SlidersHorizontal,
  ArrowUpRight,
} from "lucide-react";
import { RESUME_PRESETS, type ResumePreset } from "@/data/hiringTrends";
import { SpotlightCard } from "@/components/ui/SpotlightCard";
import { AnimatedCounter } from "@/components/ui/AnimatedCounter";
import { useCareerStore } from "@/store/careerStore";
import { API_URL } from "@/lib/utils";

const TARGET_2030_SKILLS = [
  "PyTorch",
  "Distributed Systems",
  "CUDA",
  "Agentic Workflows",
  "System Design",
  "vLLM / PagedAttention",
  "RLVR / Post-Training",
  "Rust / Go",
  "Kafka / Consensus",
];

function highlightLine(text: string, targets: string[]) {
  const regex = new RegExp(
    `(${targets.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`,
    "gi"
  );
  const parts = text.split(regex);
  return parts.map((part, i) => {
    const isHit = targets.some((t) => t.toLowerCase() === part.toLowerCase());
    if (!isHit) return <span key={i}>{part}</span>;
    return (
      <span
        key={i}
        className="px-1.5 py-0.5 mx-0.5 rounded bg-[#ff007f]/20 border border-[#ff007f]/45 text-white font-semibold shadow-[0_0_12px_rgba(255,0,127,0.25)]"
      >
        {part}
      </span>
    );
  });
}

export default function WorkspacePage() {
  const { user, setResumeText } = useCareerStore();
  const [presetIndex, setPresetIndex] = useState(0);
  const currentPreset: ResumePreset = RESUME_PRESETS[presetIndex];

  const [customJd, setCustomJd] = useState(currentPreset.jdSummary);
  const [injectedKeywords, setInjectedKeywords] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanCycle, setScanCycle] = useState(1);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [apiFeedback, setApiFeedback] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSelectPreset = (idx: number) => {
    setPresetIndex(idx);
    setCustomJd(RESUME_PRESETS[idx].jdSummary);
    setInjectedKeywords([]);
    setUploadedFileName(null);
    setApiFeedback(null);
    triggerLaserRescan();
  };

  const triggerLaserRescan = () => {
    setIsScanning(true);
    setScanCycle((c) => c + 1);
    setTimeout(() => setIsScanning(false), 1200);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    }
  };

  const toggleInjectKeyword = (keyword: string) => {
    setInjectedKeywords((prev) =>
      prev.includes(keyword) ? prev.filter((k) => k !== keyword) : [...prev, keyword]
    );
  };

  const processFile = async (file: File) => {
    setUploadedFileName(file.name);
    setApiFeedback(null);
    triggerLaserRescan();

    // Read plain text preview if TXT, and optionally call backend /analyze if authenticated
    if (file.name.endsWith(".txt")) {
      const txt = await file.text();
      setResumeText(txt);
    }

    if (user?.id) {
      try {
        const formData = new FormData();
        formData.append("resume", file);
        formData.append("userId", user.id);
        const res = await fetch(`${API_URL}/analyze`, {
          method: "POST",
          body: formData,
        });
        if (res.ok) {
          const envelope = await res.json();
          const score = envelope?.data?.score ?? envelope?.score;
          if (typeof score === "number") {
            setApiFeedback(`Live backend ATS scan synced (${score}% raw score)`);
          }
        }
      } catch {
        // Fallback gracefully to semantic workspace preview
      }
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // Dynamic match score calculation based on injected missing keywords & JD length
  const bonusPoints = currentPreset.missingKeywords
    .filter((m) => injectedKeywords.includes(m.keyword))
    .reduce((acc, m) => acc + m.impactDelta, 0);
  const jdAlignmentBonus = customJd.trim().length > 40 ? 0 : -6;
  const computedMatchScore = Math.min(
    99,
    Math.max(60, currentPreset.matchScore + bonusPoints + jdAlignmentBonus)
  );

  // SVG Circular Gauge math
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference * (1 - computedMatchScore / 100);

  return (
    <div className="min-h-screen pt-24 pb-28 lg:pb-16 container mx-auto px-4 sm:px-6">
      {/* Studio Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-widest text-[#ff007f] bg-[#ff007f]/10 border border-[#ff007f]/30 px-3 py-1 rounded-full">
            <Cpu className="w-3.5 h-3.5" />
            AI Workspace · Semantic Resume &amp; JD Studio
          </span>
          <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold text-white tracking-tight font-display">
            Resume Parser &amp; JD Alignment
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Inspect 2026–2030 target engineering signals, close keyword gaps, and copy LaTeX-ready bullets.
          </p>
        </div>

        {/* Sample Profile Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          {RESUME_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(idx)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                presetIndex === idx
                  ? "bg-gradient-to-r from-[#ff007f]/25 to-[#a855f7]/25 border-[#ff007f]/50 text-white shadow-[0_0_20px_rgba(255,0,127,0.25)]"
                  : "bg-[#090A0F]/75 border-white/10 text-[#94A3B8] hover:text-white hover:border-white/25"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* Split-Pane Dark Glass Studio */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── LEFT PANE: Semantic Resume Parser ──────────────────────────── */}
        <SpotlightCard className="lg:col-span-6 p-6">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-lg font-bold text-white font-display flex items-center gap-2">
                <ScanLine className="w-4 h-4 text-[#ff007f]" />
                Semantic Resume Parser
              </h2>
              <p className="text-xs text-[#94A3B8] mt-0.5">
                {uploadedFileName
                  ? `Parsed artifact: ${uploadedFileName}`
                  : `${currentPreset.candidateName} · ${currentPreset.company}`}
              </p>
            </div>
            <button
              type="button"
              onClick={triggerLaserRescan}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#ff007f]/15 border border-[#ff007f]/40 text-[#ff007f] hover:bg-[#ff007f]/25 transition-all cursor-pointer"
            >
              {isScanning ? "Scanning..." : "Re-Scan AST"}
            </button>
          </div>

          {apiFeedback && (
            <div className="mb-4 px-3.5 py-2 rounded-xl bg-[#a855f7]/15 border border-[#a855f7]/35 text-xs text-white font-mono">
              {apiFeedback}
            </div>
          )}

          {/* Drag & Drop Upload Zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`mb-5 rounded-xl border border-dashed p-4 text-center cursor-pointer transition-all ${
              isDragging
                ? "border-[#ff007f] bg-[#ff007f]/10"
                : "border-white/15 bg-white/[0.02] hover:border-[#ff007f]/45 hover:bg-white/[0.04]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) processFile(file);
              }}
            />
            <div className="flex items-center justify-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-[#ff007f]/20 to-[#a855f7]/20 border border-[#ff007f]/30 flex items-center justify-center">
                <UploadCloud className="w-4 h-4 text-[#ff007f]" />
              </div>
              <div className="text-left">
                <p className="text-xs font-semibold text-white">
                  Drop PDF / DOCX / TXT resume or click to inspect
                </p>
                <p className="text-[11px] text-[#94A3B8]">
                  Instant semantic entity &amp; 2026–2030 stack extraction
                </p>
              </div>
            </div>
          </div>

          {/* Resume Document Canvas with Animated Magenta-Violet Laser Scan Beam */}
          <div className="relative rounded-xl bg-[#050508]/90 border border-white/10 p-5 overflow-hidden">
            {/* GPU-accelerated vertical laser scan line */}
            <motion.div
              key={scanCycle}
              aria-hidden="true"
              initial={{ y: "-10%" }}
              animate={{ y: ["0%", "95%", "0%"] }}
              transition={{
                duration: isScanning ? 1.1 : 5.5,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              className="pointer-events-none absolute inset-x-0 top-0 h-16 z-20 will-change-transform"
              style={{
                background:
                  "linear-gradient(180deg, transparent 0%, rgba(255,0,127,0.12) 48%, rgba(255,0,127,0.85) 50%, rgba(168,85,247,0.18) 54%, transparent 100%)",
              }}
            />

            <div className="relative z-10 space-y-4">
              <div className="pb-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-white font-display">
                    {currentPreset.candidateName}
                  </p>
                  <p className="text-xs text-[#94A3B8]">{currentPreset.headline}</p>
                </div>
                <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-full bg-[#a855f7]/15 border border-[#a855f7]/35 text-[#a855f7]">
                  LaTeX AST Verified
                </span>
              </div>

              {currentPreset.resumeLines.map((line, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-white/[0.025] border border-white/[0.06] space-y-1.5"
                >
                  <p className="text-[10px] font-mono tracking-widest uppercase text-[#F59E0B]">
                    {line.section}
                  </p>
                  <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                    {highlightLine(line.text, [...TARGET_2030_SKILLS, ...injectedKeywords])}
                  </p>
                </div>
              ))}

              {/* Injected Keyword Preview Pills */}
              {injectedKeywords.length > 0 && (
                <div className="p-3 rounded-lg bg-[#ff007f]/10 border border-[#ff007f]/35 space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-widest text-[#ff007f]">
                    + Staged Skill Injections
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {injectedKeywords.map((kw) => (
                      <span
                        key={kw}
                        className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#ff007f]/20 text-white border border-[#ff007f]/40"
                      >
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Extracted 2026–2030 Signal Matrix */}
          <div className="mt-5">
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#94A3B8] mb-3">
              Extracted 2026–2030 Target Signals
            </p>
            <div className="flex flex-wrap gap-2">
              {currentPreset.skills.map((skill) => (
                <div
                  key={skill.name}
                  className="px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10 flex items-center gap-2 text-xs"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ff007f]" />
                  <span className="text-white font-medium">{skill.name}</span>
                  <span className="font-mono text-[11px] text-[#a855f7]">{skill.confidence}%</span>
                </div>
              ))}
            </div>
          </div>
        </SpotlightCard>

        {/* ── RIGHT PANE: Job Description Alignment ──────────────────────── */}
        <div className="lg:col-span-6 space-y-6">
          {/* Circular Match Gauge + Target JD Card */}
          <SpotlightCard className="p-6">
            <div className="flex flex-col sm:flex-row items-center gap-6">
              {/* Spring-Animated Circular Match Gauge */}
              <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
                  <defs>
                    <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#ff007f" />
                      <stop offset="55%" stopColor="#EC4899" />
                      <stop offset="100%" stopColor="#a855f7" />
                    </linearGradient>
                  </defs>
                  <circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.08)"
                    strokeWidth="10"
                  />
                  <motion.circle
                    cx="64"
                    cy="64"
                    r={radius}
                    fill="none"
                    stroke="url(#gaugeGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: strokeOffset }}
                    transition={{ type: "spring", stiffness: 75, damping: 16 }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <AnimatedCounter
                    value={computedMatchScore}
                    suffix="%"
                    className="text-3xl font-black font-display text-white"
                  />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#ff007f]">
                    Match Score
                  </span>
                </div>
              </div>

              {/* Target JD Info */}
              <div className="flex-1 w-full">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#F59E0B]">
                    Target Job Description
                  </span>
                  <span className="text-[11px] font-semibold text-[#a855f7]">
                    {currentPreset.company}
                  </span>
                </div>
                <h2 className="text-base font-bold text-white font-display mb-2">
                  {currentPreset.jdTitle}
                </h2>
                <textarea
                  value={customJd}
                  onChange={(e) => setCustomJd(e.target.value)}
                  rows={3}
                  aria-label="Target Job Description"
                  className="w-full rounded-xl bg-[#050508]/85 border border-white/10 focus:border-[#ff007f]/50 focus:outline-none p-3 text-xs text-[#CBD5E1] leading-relaxed resize-none custom-scrollbar"
                />
              </div>
            </div>

            {/* Interactive Keyword Gap Pills */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#ff007f]" />
                  Interactive Keyword Gap Pills
                </span>
                <span className="text-[11px] text-[#94A3B8]">
                  Click to simulate injection into resume
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {currentPreset.missingKeywords.map((gap) => {
                  const active = injectedKeywords.includes(gap.keyword);
                  return (
                    <button
                      key={gap.keyword}
                      type="button"
                      onClick={() => toggleInjectKeyword(gap.keyword)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                        active
                          ? "bg-[#ff007f]/25 border-[#ff007f] text-white shadow-[0_0_16px_rgba(255,0,127,0.3)]"
                          : "bg-white/[0.03] border-white/12 text-[#CBD5E1] hover:border-[#F59E0B]/50 hover:text-white"
                      }`}
                    >
                      {active ? (
                        <Check className="w-3.5 h-3.5 text-[#ff007f]" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-[#F59E0B]" />
                      )}
                      <span>{gap.keyword}</span>
                      <span className="font-mono text-[10px] text-[#F59E0B]">
                        +{gap.impactDelta}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </SpotlightCard>

          {/* Automated LaTeX Resume Bullet Rewrites */}
          <SpotlightCard className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white font-display flex items-center gap-2">
                <FileCode2 className="w-4 h-4 text-[#a855f7]" />
                Automated LaTeX Bullet Rewrites
              </h3>
              <span className="text-[10px] font-mono uppercase tracking-widest text-[#94A3B8]">
                Jake&apos;s Resume / Overleaf Ready
              </span>
            </div>

            <div className="space-y-4">
              {currentPreset.latexRewrites.map((rw, idx) => {
                const id = `rw-${idx}`;
                const copied = copiedId === id;
                return (
                  <div
                    key={id}
                    className="rounded-xl bg-[#050508]/85 border border-white/10 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#94A3B8] line-through truncate">
                        {rw.before}
                      </span>
                      <span className="shrink-0 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#ff007f]/15 text-[#ff007f] border border-[#ff007f]/35">
                        {rw.gain}
                      </span>
                    </div>

                    <pre className="text-[11px] sm:text-xs font-mono text-[#CBD5E1] whitespace-pre-wrap break-words leading-relaxed bg-white/[0.03] rounded-lg p-3 border border-white/[0.06]">
                      {rw.latex}
                    </pre>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleCopy(id, rw.latex)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/5 hover:bg-[#ff007f]/20 border border-white/10 hover:border-[#ff007f]/40 text-white transition-all cursor-pointer"
                      >
                        {copied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#ff007f]" />
                            Copied LaTeX
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#a855f7]" />
                            Copy LaTeX Bullet
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}

              {/* Show generated LaTeX snippet for any toggled gap pills */}
              {currentPreset.missingKeywords
                .filter((m) => injectedKeywords.includes(m.keyword))
                .map((m) => {
                  const id = `gap-${m.keyword}`;
                  const copied = copiedId === id;
                  return (
                    <div
                      key={id}
                      className="rounded-xl bg-[#ff007f]/[0.07] border border-[#ff007f]/35 p-4 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white flex items-center gap-1.5">
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#ff007f]" />
                          Generated Bullet: {m.keyword}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopy(id, m.latexInjection)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff007f] hover:text-white cursor-pointer"
                        >
                          {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          {copied ? "Copied" : "Copy"}
                        </button>
                      </div>
                      <pre className="text-[11px] font-mono text-[#CBD5E1] whitespace-pre-wrap break-words">
                        {m.latexInjection}
                      </pre>
                    </div>
                  );
                })}
            </div>
          </SpotlightCard>

          {/* SDE Criteria Scorecards */}
          <SpotlightCard className="p-6">
            <h3 className="text-base font-bold text-white font-display flex items-center gap-2 mb-4">
              <SlidersHorizontal className="w-4 h-4 text-[#F59E0B]" />
              2026–2030 SDE Criteria Scorecards
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {currentPreset.criteria.map((c) => (
                <div
                  key={c.label}
                  className="p-3.5 rounded-xl bg-white/[0.03] border border-white/10 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">{c.label}</span>
                    <span className="text-xs font-mono font-bold text-[#ff007f]">{c.score}/100</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <motion.div
                      key={`${currentPreset.id}-${c.label}`}
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: c.score / 100 }}
                      transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                      style={{ originX: 0 }}
                      className="h-full rounded-full bg-gradient-to-r from-[#ff007f] to-[#a855f7]"
                    />
                  </div>
                  <p className="text-[11px] text-[#94A3B8]">{c.note}</p>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </div>
      </div>
    </div>
  );
}
