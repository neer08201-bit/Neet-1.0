import React, { useState } from 'react';
import { CheckCircle2, HelpCircle, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NavPage } from '../types/neet';

interface PrivacyHelpProps {
  onNavigate: (page: NavPage) => void;
}

export function PrivacyView({ onNavigate }: PrivacyHelpProps) {
  const { mode, firebaseUser, profile, resendVerificationEmail } = useApp();
  const [verifStatus, setVerifStatus] = useState<string | null>(null);

  const handleResend = async () => {
    try {
      await resendVerificationEmail();
      setVerifStatus(`Verification email sent to ${profile.email}.`);
    } catch (err) {
      setVerifStatus(err instanceof Error ? err.message : 'Unable to send verification email.');
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <section className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF4FA] dark:bg-[#17283D] flex items-center justify-center text-[#5276A7] dark:text-[#8FB3DF]">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#23395B] dark:text-white">
              Privacy & Data Security
            </h2>
            <p className="text-xs text-[#788397] dark:text-[#93A4BC]">
              How NEET TRACKER isolates and protects your study workspace
            </p>
          </div>
        </div>

        <div className="space-y-3 text-sm text-[#253247] dark:text-[#D5DFEE]">
          <div className="p-4 rounded-xl bg-[#EEF4FA]/65 dark:bg-[#17283D] border border-[#CFE0F2] dark:border-[#264160] flex items-start gap-3">
            <Lock className="w-4 h-4 text-[#5276A7] dark:text-[#8FB3DF] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#23395B] dark:text-white">Private Per-Student Storage</p>
              <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-0.5">
                Every student profile, syllabus chapter, task, session, revision, mock score, and mistake entry is keyed strictly to your unique Firebase Authentication UID and enforced by Firestore security rules. No student can list or view another student&apos;s documents.
              </p>
            </div>
          </div>

          {mode === 'firebase' && firebaseUser && (
            <div className="p-4 rounded-xl bg-[#E7F3EC]/70 dark:bg-[#152B22] border border-[#C9E4D5] dark:border-[#244A39] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                {firebaseUser.emailVerified ? (
                  <CheckCircle2 className="w-4 h-4 text-[#548B70] shrink-0 mt-0.5" />
                ) : (
                  <Mail className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-xs font-semibold text-[#23395B] dark:text-white">
                    {firebaseUser.emailVerified ? 'Email Verified' : 'Email Verification Recommended'}
                  </p>
                  <p className="text-xs text-[#788397] dark:text-[#93A4BC]">
                    {firebaseUser.emailVerified
                      ? `${profile.email} is verified.`
                      : `Verify ${profile.email} to secure password recovery and account access.`}
                  </p>
                </div>
              </div>
              {!firebaseUser.emailVerified && (
                <button
                  type="button"
                  onClick={handleResend}
                  className="px-3 py-1.5 rounded-lg bg-[#23395B] dark:bg-[#548B70] text-white text-xs font-medium shrink-0"
                >
                  Resend Verification
                </button>
              )}
            </div>
          )}

          {verifStatus && (
            <p className="text-xs text-[#548B70] dark:text-[#7CC09D]">{verifStatus}</p>
          )}
        </div>

        <div className="pt-2">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="text-xs font-semibold text-[#5276A7] dark:text-[#8FB3DF] hover:underline"
          >
            Export or restore a full JSON backup in Account Settings →
          </button>
        </div>
      </section>
    </div>
  );
}

export function HelpSupportView({ onNavigate }: PrivacyHelpProps) {
  const guides = [
    {
      title: '1. Class 11 & 12 Syllabus Checklist',
      detail:
        'Open Syllabus to view Physics, Chemistry, Botany, and Zoology separately. Every chapter tracks Theory, Lecture, NCERT Reading, Practice, PYQs, and Revisions independently.',
      page: 'syllabus' as NavPage,
      cta: 'Go to Syllabus',
    },
    {
      title: '2. Realistic Daily Planning & Backlog',
      detail:
        'Use My Day to schedule tasks with realistic time estimates. Unfinished tasks automatically carry into Backlog so you can redistribute them without overloading future days.',
      page: 'my-day' as NavPage,
      cta: 'Open My Day',
    },
    {
      title: '3. Focus Timer & Automatic Hour Sync',
      detail:
        'Run Pomodoro, Countdown, or Stopwatch sessions tied directly to a chapter. Saving a completed focus session updates your chapter study hours and daily streak automatically.',
      page: 'focus' as NavPage,
      cta: 'Open Focus Timer',
    },
    {
      title: '4. Spaced Repetition & Mistake Notebook',
      detail:
        'Schedule Day 1/3/7/14/30 revision intervals for difficult chapters and record test mistakes by category so weak concepts surface on your dashboard.',
      page: 'revision' as NavPage,
      cta: 'Open Revision Queue',
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      <section className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E7F3EC] dark:bg-[#152B22] flex items-center justify-center text-[#548B70] dark:text-[#7CC09D]">
            <HelpCircle className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#23395B] dark:text-white">
              Help & Study Workflow Guide
            </h2>
            <p className="text-xs text-[#788397] dark:text-[#93A4BC]">
              Quick answers for managing your NEET TRACKER workspace
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {guides.map((g) => (
            <div
              key={g.title}
              className="p-4 rounded-xl bg-[#FAF7F0] dark:bg-[#18273E] border border-[#EAE2D0] dark:border-[#293E5C] flex flex-col justify-between space-y-3"
            >
              <div>
                <h3 className="font-display text-sm font-bold text-[#23395B] dark:text-white">
                  {g.title}
                </h3>
                <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-1 leading-relaxed">
                  {g.detail}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(g.page)}
                className="text-xs font-semibold text-[#5276A7] dark:text-[#8FB3DF] hover:underline text-left"
              >
                {g.cta} →
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
