import React from 'react';
import {
  BookOpen,
  Calendar,
  Clock,
  Edit3,
  Flame,
  GraduationCap,
  Mail,
  Phone,
  Target,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  calculateStudyStreak,
  calculateSyllabusProgress,
  daysBetween,
  toLocalDateStr,
} from '../utils/calculations';

interface ProfileViewProps {
  onEditProfile: () => void;
}

export function ProfileView({ onEditProfile }: ProfileViewProps) {
  const { profile, chapters, sessions, mode } = useApp();
  const todayStr = toLocalDateStr();

  const totalStudyHours = Number(
    (sessions.reduce((acc, s) => acc + s.durationSeconds, 0) / 3600).toFixed(1)
  );
  const syllabus = calculateSyllabusProgress(chapters);
  const streak = calculateStudyStreak(sessions, todayStr);
  const prepDays = Math.max(1, daysBetween(profile.prepStartDate, todayStr) + 1);

  const initials = (profile.displayName || profile.fullName || 'NA')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="max-w-4xl space-y-6">
      {/* Header Summary Card */}
      <section className="bg-gradient-to-br from-[#23395B] to-[#365583] text-white rounded-2xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm">
        <div className="flex items-center gap-5 min-w-0">
          <div className="w-20 h-20 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center overflow-hidden shrink-0 font-display text-2xl font-bold">
            {profile.photoURL ? (
              <img src={profile.photoURL} alt={profile.fullName} className="w-full h-full object-cover" />
            ) : (
              initials || <UserIcon className="w-8 h-8" />
            )}
          </div>

          <div className="min-w-0 space-y-1">
            <p className="text-xs font-medium text-[#A8DEC2]">
              {profile.prepClass} · Target NEET {profile.targetYear}
            </p>
            <h2 className="font-display text-2xl font-bold truncate">
              {profile.fullName || profile.displayName}
            </h2>
            <p className="text-xs sm:text-sm text-[#D4E0F0] flex items-center gap-1.5 truncate">
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{profile.email}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onEditProfile}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#23395B] hover:bg-[#EEF4FA] font-semibold text-sm transition-colors shrink-0 min-h-[42px]"
        >
          <Edit3 className="w-4 h-4" />
          Edit Profile
        </button>
      </section>

      {/* Core Preparation Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#EEF4FA] dark:bg-[#17283D] border border-[#CFE0F2] dark:border-[#264160] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#5276A7] dark:text-[#8FB3DF]">
            <Clock className="w-4 h-4" />
            Total Study Hours
          </div>
          <p className="text-3xl font-mono font-bold tabular-nums text-[#23395B] dark:text-white mt-2">
            {totalStudyHours}h
          </p>
          <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-1 tabular-nums">
            {sessions.length} logged focus sessions
          </p>
        </div>

        <div className="bg-[#E7F3EC] dark:bg-[#152B22] border border-[#C9E4D5] dark:border-[#244A39] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#548B70] dark:text-[#7CC09D]">
            <BookOpen className="w-4 h-4" />
            Completed Chapters
          </div>
          <p className="text-3xl font-mono font-bold tabular-nums text-[#23395B] dark:text-white mt-2">
            {syllabus.completedCount}
            <span className="text-base font-normal text-[#788397] dark:text-[#93A4BC]">
              /{syllabus.totalCount}
            </span>
          </p>
          <p className="text-xs text-[#548B70] dark:text-[#8FC7AB] mt-1 tabular-nums">
            {syllabus.completionPct}% overall syllabus completion
          </p>
        </div>

        <div className="bg-[#FAF7F0] dark:bg-[#221F19] border border-[#EAE2D0] dark:border-[#3D3629] rounded-2xl p-5">
          <div className="flex items-center gap-2 text-xs font-medium text-[#8C6D3F] dark:text-[#DFC18F]">
            <Flame className="w-4 h-4" />
            Current Study Streak
          </div>
          <p className="text-3xl font-mono font-bold tabular-nums text-[#23395B] dark:text-white mt-2">
            {streak} days
          </p>
          <p className="text-xs text-[#788397] dark:text-[#93A4BC] mt-1 tabular-nums">
            Preparation Day {prepDays}
          </p>
        </div>
      </section>

      {/* Detailed Student & Preparation Details */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#23395B] dark:text-white">
            Personal Details
          </h3>
          <dl className="divide-y divide-[#EEF3F9] dark:divide-[#20324D] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Full Name</dt>
              <dd className="font-medium text-[#253247] dark:text-white text-right">
                {profile.fullName}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Display Name</dt>
              <dd className="font-medium text-[#253247] dark:text-white text-right">
                {profile.displayName}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Email</dt>
              <dd className="font-medium text-[#253247] dark:text-white text-right truncate">
                {profile.email}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Age</dt>
              <dd className="font-mono text-[#253247] dark:text-white">
                {profile.age ?? 'Not set'}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC] flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5" />
                Phone
              </dt>
              <dd className="font-mono text-[#253247] dark:text-white">
                {profile.phone || 'Not set'}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Account Storage</dt>
              <dd className="font-medium text-[#548B70] dark:text-[#7CC09D]">
                {mode === 'firebase' ? 'Firebase Cloud Sync' : mode === 'demo' ? 'Demo Workspace' : 'Local Device'}
              </dd>
            </div>
          </dl>
        </div>

        <div className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl p-5 sm:p-6 space-y-4">
          <h3 className="font-display text-base font-bold text-[#23395B] dark:text-white">
            NEET Preparation Plan
          </h3>
          <dl className="divide-y divide-[#EEF3F9] dark:divide-[#20324D] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC] flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4" />
                Preparation Category
              </dt>
              <dd className="font-semibold text-[#23395B] dark:text-white">{profile.prepClass}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC] flex items-center gap-1.5">
                <Target className="w-4 h-4" />
                Target NEET Year
              </dt>
              <dd className="font-mono font-semibold text-[#23395B] dark:text-white">
                {profile.targetYear}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC] flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                Preparation Start Date
              </dt>
              <dd className="font-mono text-[#253247] dark:text-white">{profile.prepStartDate}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Daily Target</dt>
              <dd className="font-mono text-[#253247] dark:text-white tabular-nums">
                {profile.dailyStudyGoalHours}h / day
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Weekly Target</dt>
              <dd className="font-mono text-[#253247] dark:text-white tabular-nums">
                {profile.weeklyStudyGoalHours}h / week
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#788397] dark:text-[#93A4BC]">Preferred Focus Session</dt>
              <dd className="font-mono text-[#253247] dark:text-white tabular-nums">
                {profile.preferredSessionMinutes} min
                {profile.dailyAvailableHours ? ` · ${profile.dailyAvailableHours}h avail/day` : ''}
              </dd>
            </div>
          </dl>
        </div>
      </section>
    </div>
  );
}
