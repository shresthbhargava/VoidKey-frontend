import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  ArrowRight,
  GitBranch,
  Cpu,
  ShieldCheck,
  Search,
  Lock,
  Code,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();

  // Interactive Live Form Sandbox state (Fillout-inspired hero sandbox)
  const [reportType, setReportType] = useState<'whistleblower' | 'security' | 'general'>('whistleblower');
  const [anonymityEnabled, setAnonymityEnabled] = useState(true);
  const [showAstJson, setShowAstJson] = useState(false);

  return (
    <div className="w-full text-[#0A0A0A] bg-[#FAFAFA]">
      {/* 1. HERO SECTION WITH IMMERSIVE AI CHROMATIC BACKGROUND */}
      <section className="relative overflow-hidden pt-20 pb-20 lg:pt-28 lg:pb-28 px-6 bg-[#0A0A0A] text-white">
        {/* Colorful AI Generated Background Image */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img
            src="/colorful-bg.jpg"
            alt="VoidKey Chromatic Intelligence Background"
            className="w-full h-full object-cover opacity-60 scale-105"
          />
          {/* Subtle vignette/fade at bottom into the content */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-[#0A0A0A]" />
        </div>

        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-7">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 shadow-lg text-xs font-medium text-white">
            <Sparkles size={13} className="text-white" />
            <span>Forms that check their own answers</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-[1.06] drop-shadow-sm">
            Forms with real conditional logic.
            <br />
            <span className="text-neutral-300 font-normal">Built to protect sensitive submissions.</span>
          </h1>

          <p className="text-lg sm:text-xl text-neutral-300 max-w-2xl mx-auto leading-relaxed font-normal drop-shadow-xs">
            Build dynamic branching questionnaires with in-memory duplicate detection, spam classification,
            and genuine anonymous reporting for sensitive disclosures.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to={isAuthenticated ? '/dashboard' : '/auth?mode=signup'}
              className="inline-flex items-center gap-2 px-8 py-4 bg-white hover:bg-neutral-100 text-neutral-950 text-sm font-semibold rounded-full shadow-xl transition-all"
            >
              <span>{isAuthenticated ? 'Go to my forms' : 'Get started free'}</span>
              <ArrowRight size={16} />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 px-8 py-4 bg-black/40 hover:bg-black/60 text-white border border-white/30 text-sm font-medium rounded-full backdrop-blur-md shadow-lg transition-all"
            >
              Explore features
            </a>
          </div>

          {/* 2. SHORT TRUST & CREDIBILITY LINE */}
          <div className="pt-8 border-t border-white/20 max-w-lg mx-auto">
            <p className="text-xs text-neutral-300 font-medium tracking-wide">
              Built for teams who need forms that actually protect the people filling them out.
            </p>
          </div>
        </div>

        {/* INTERACTIVE LIVE PREVIEW CARD (Floating on the Chromatic Canvas) */}
        <div className="relative z-10 max-w-3xl mx-auto mt-14">
          <div className="bg-white text-neutral-900 rounded-3xl border border-white/30 shadow-2xl p-6 sm:p-10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-4">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-neutral-900" />
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  Live Runtime Sandbox
                </span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-neutral-500 font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-neutral-900 animate-pulse" />
                <span>AST Resolution: Active (0.1ms)</span>
              </div>
            </div>

            {/* Simulated Live Question 1 */}
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-neutral-900">
                1. Select disclosure category:
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setReportType('whistleblower')}
                  className={`px-4 py-2.5 rounded-full text-xs font-medium transition-all text-center border ${
                    reportType === 'whistleblower'
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A] shadow-xs'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  Whistleblower Report
                </button>
                <button
                  type="button"
                  onClick={() => setReportType('security')}
                  className={`px-4 py-2.5 rounded-full text-xs font-medium transition-all text-center border ${
                    reportType === 'security'
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A] shadow-xs'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  Security Incident
                </button>
                <button
                  type="button"
                  onClick={() => setReportType('general')}
                  className={`px-4 py-2.5 rounded-full text-xs font-medium transition-all text-center border ${
                    reportType === 'general'
                      ? 'bg-[#0A0A0A] text-white border-[#0A0A0A] shadow-xs'
                      : 'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100'
                  }`}
                >
                  General Inquiry
                </button>
              </div>
            </div>

            {/* Branching Question 2 (Dynamic AST conditional) */}
            {reportType !== 'general' && (
              <div className="p-5 bg-neutral-50/90 rounded-2xl border border-neutral-200 space-y-3 transition-all">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-neutral-900">
                    2. Enforce k-Anonymity & Metadata Stripping?
                  </span>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded-full bg-white border border-neutral-200 text-neutral-700">
                    Triggered by Rule #{reportType === 'whistleblower' ? '101' : '102'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAnonymityEnabled(true)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      anonymityEnabled
                        ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                        : 'bg-white text-neutral-700 border-neutral-200'
                    }`}
                  >
                    Yes (Discard IP & Fingerprint)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnonymityEnabled(false)}
                    className={`px-4 py-1.5 rounded-full text-xs font-medium border transition-all ${
                      !anonymityEnabled
                        ? 'bg-[#0A0A0A] text-white border-[#0A0A0A]'
                        : 'bg-white text-neutral-700 border-neutral-200'
                    }`}
                  >
                    No (Standard)
                  </button>
                </div>
              </div>
            )}

            {/* Anonymity Protocol active feedback */}
            {reportType !== 'general' && anonymityEnabled && (
              <div className="p-4 bg-white rounded-2xl border border-neutral-200 flex items-start gap-3 text-xs text-neutral-600">
                <ShieldCheck size={18} className="text-neutral-950 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                  <div className="font-semibold text-neutral-900">k-Anonymity Protocol Active</div>
                  <div>Client IP, User-Agent headers, and precise temporal markers will be stripped before writing to database.</div>
                </div>
              </div>
            )}

            {/* Toggle AST JSON Inspector */}
            <div className="pt-2 border-t border-neutral-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setShowAstJson(!showAstJson)}
                className="text-xs font-medium text-neutral-600 hover:text-neutral-950 flex items-center gap-1.5"
              >
                <Code size={13} />
                <span>{showAstJson ? 'Hide Logic Tree JSON' : 'Inspect Evaluated AST JSON'}</span>
              </button>
              <span className="text-[11px] text-neutral-400 font-mono">Deterministic Java Runtime</span>
            </div>

            {showAstJson && (
              <pre className="p-4 bg-neutral-950 text-neutral-100 rounded-2xl font-mono text-[11px] overflow-x-auto border border-neutral-800">
                {JSON.stringify(
                  {
                    type: 'GROUP',
                    combinator: 'ALL',
                    children: [
                      {
                        type: 'RULE',
                        questionId: 1,
                        operator: 'NOT_EQUALS',
                        expectedValue: 'general',
                      },
                      {
                        type: 'RULE',
                        questionId: 2,
                        operator: 'IS_TRUE',
                        expectedValue: String(anonymityEnabled),
                      },
                    ],
                  },
                  null,
                  2
                )}
              </pre>
            )}
          </div>
        </div>
      </section>

      {/* 3. FEATURES SECTION — 4 Clear Pillars (Grid & High-Impact Cards) */}
      <section id="features" className="py-24 px-6 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <div className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Core Architecture
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900">
            Everything you need. Nothing you don't.
          </h2>
          <p className="text-sm text-neutral-500">
            Engineered from first principles with zero external AI telemetry and zero data leakage.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Feature 1: Conditional Logic Builder */}
          <div className="p-8 sm:p-10 bg-white rounded-3xl border border-neutral-200/80 shadow-xs space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-950">
              <GitBranch size={22} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-neutral-900">
                Recursive Conditional Logic Engine
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed font-normal">
                Construct branching questions using a true Abstract Syntax Tree (AST). Combine rules with
                <strong className="text-neutral-900 font-semibold"> ALL (conjunction)</strong> and
                <strong className="text-neutral-900 font-semibold"> ANY (disjunction)</strong> combinator groups. Questions show or hide instantaneously in real-time without brittle flat rules breaking when questions are reordered.
              </p>
            </div>
            <div className="pt-2 flex items-center gap-4 text-xs font-mono text-neutral-400 border-t border-neutral-100">
              <span>• Linear O(N) evaluation</span>
              <span>• Type-checked predicates</span>
            </div>
          </div>

          {/* Feature 2: In-Memory AI Agent */}
          <div className="p-8 sm:p-10 bg-white rounded-3xl border border-neutral-200/80 shadow-xs space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-950">
              <Cpu size={22} />
            </div>
            <div className="space-y-2">
              <h3 className="text-xl font-bold text-neutral-900">
                Duplicate and spam checker
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed font-normal">
                Spots answers that repeat another one, even when worded a little differently, and flags junk
                or spam. Confirm or dismiss each flag and it learns what you care about. Runs on your own server,
                with no outside AI service and no per-use fees.
              </p>
            </div>
            <div className="pt-2 flex items-center gap-4 text-xs font-mono text-neutral-400 border-t border-neutral-100">
              <span>• TF-IDF & Cosine deduplication</span>
              <span>• In-process Naive Bayes</span>
            </div>
          </div>

          {/* Feature 3: Anonymous Reporting Mode */}
          <div className="p-8 sm:p-10 bg-white rounded-3xl border border-neutral-200/80 shadow-xs space-y-5 md:col-span-2">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-neutral-950 flex items-center justify-center text-white shrink-0">
                <ShieldCheck size={22} />
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-100 text-xs font-semibold text-neutral-800 self-start">
                <Lock size={12} />
                <span>Standout Security Guarantee</span>
              </span>
            </div>

            <div className="space-y-3 max-w-3xl">
              <h3 className="text-2xl font-bold text-neutral-900">
                Genuine Anonymous Reporting with k-Anonymity
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed font-normal">
                Designed specifically for sensitive use cases: workplace misconduct reports, whistleblower disclosures,
                civic grievance portals, and NGO human rights fieldwork. When anonymous mode is active, VoidKey strips
                all IP headers, client fingerprints, and precise timestamp clustering before persisting answers.
              </p>
              <p className="text-sm text-neutral-600 leading-relaxed font-normal">
                Responses are stored in discrete answer documents separated from respondent identifiers, preventing
                re-identification through side-channel telemetry or database correlation attacks.
              </p>
            </div>

            <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-neutral-100 text-xs text-neutral-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-neutral-900" />
                <span>Header & IP Discard</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-neutral-900" />
                <span>Temporal Clustering Defense</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 size={15} className="text-neutral-900" />
                <span>Isolated Answer Schema</span>
              </div>
            </div>
          </div>

          {/* Feature 4: Full-Text Response Search */}
          <div className="p-8 sm:p-10 bg-white rounded-3xl border border-neutral-200/80 shadow-xs space-y-5 md:col-span-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="w-12 h-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-950 shrink-0">
                <Search size={22} />
              </div>
              <span className="text-xs font-mono text-neutral-400">
                GET /api/forms/:id/responses/search?q=
              </span>
            </div>

            <div className="space-y-2 max-w-3xl">
              <h3 className="text-xl font-bold text-neutral-900">
                Full-Text Search Across Unstructured Answers
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed font-normal">
                Instantly search keywords, recurring phrases, and specific terms across submitted freeform text answers.
                No need to export CSVs or load data into spreadsheets just to find relevant answers or cross-reference reports.
              </p>
            </div>

            <div className="pt-2 flex items-center gap-4 text-xs font-mono text-neutral-400 border-t border-neutral-100">
              <span>• Real-time query execution</span>
              <span>• Direct question label mapping</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
