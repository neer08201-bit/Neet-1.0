import React from 'react';
import { Compass, Cloud, Laptop, Sparkles, ShieldCheck, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_NEET_SYLLABUS } from '../data/neetSyllabus';

export function WelcomeScreen() {
  const { signInWithGoogle, enterLocalWorkspace, enterDemoWorkspace, syncError } = useApp();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-center px-4 py-10 sm:px-6">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Academic Positioning */}
        <div className="lg:col-span-7 bg-[#0F2744] text-white rounded-2xl p-7 sm:p-9 flex flex-col justify-between">
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center">
                <Compass className="w-5 h-5 text-emerald-300" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight">NEET Compass</span>
            </div>

            <div className="space-y-3">
              <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight text-balance">
                Structured NEET-UG preparation from first chapter to final revision.
              </h1>
              <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                Track Class 11 & 12 Physics, Chemistry, Botany, and Zoology against the rationalized NEET-UG syllabus, plan realistic days, time every session, schedule spaced revisions, and eliminate repeat mistakes.
              </p>
            </div>
          </div>

          <div className="pt-8 mt-8 border-t border-white/15 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums text-emerald-300">
                {OFFICIAL_NEET_SYLLABUS.length}
              </p>
              <p className="text-slate-300">Official NEET Chapters</p>
            </div>
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums text-emerald-300">4-Stage</p>
              <p className="text-slate-300">Theory, Practice, Revision, Test</p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="font-mono text-lg font-semibold tabular-nums text-emerald-300">Offline + Cloud</p>
              <p className="text-slate-300">Private per-student sync</p>
            </div>
          </div>
        </div>

        {/* Right: Workspace Entry Modes */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 flex flex-col justify-center space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Choose how to start
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Your real preparation data is always kept private and separate from sample demo data.
            </p>
          </div>

          {syncError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300">
              {syncError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={signInWithGoogle}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#0F2744] hover:bg-[#16365D] text-white font-medium text-sm transition-colors"
            >
              <span className="flex items-center gap-3 text-left">
                <Cloud className="w-5 h-5 text-emerald-300 shrink-0" />
                <span>
                  <span className="block font-semibold">Sign in with Google</span>
                  <span className="block text-xs text-slate-300">Private Firestore cloud sync + offline cache</span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={enterLocalWorkspace}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-slate-100 font-medium text-sm transition-colors"
            >
              <span className="flex items-center gap-3 text-left">
                <Laptop className="w-5 h-5 text-[#1E3A5F] dark:text-emerald-400 shrink-0" />
                <span>
                  <span className="block font-semibold">Start Clean Local Workspace</span>
                  <span className="block text-xs text-slate-600 dark:text-slate-400">Fresh syllabus saved offline on this device</span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <button
              type="button"
              onClick={enterDemoWorkspace}
              className="w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200 font-medium text-sm transition-colors"
            >
              <span className="flex items-center gap-3 text-left">
                <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  <span className="block font-semibold">Explore Demo Account</span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">Preview with sample 45-day NEET progress</span>
                </span>
              </span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>You can export a full JSON backup or switch accounts anytime in Settings.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
