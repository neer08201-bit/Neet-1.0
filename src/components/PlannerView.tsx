import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { addDays, toLocalDateStr } from '../utils/calculations';
import { getSubjectTheme } from '../utils/subjectTheme';

export function PlannerView() {
  const { tasks, revisions, tests, rescheduleTask } = useApp();
  const todayStr = toLocalDateStr();
  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [monthCursor, setMonthCursor] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  // Week view days starting Monday of selectedDate's week
  const weekDays = useMemo(() => {
    const dt = new Date(`${selectedDate}T00:00:00`);
    const day = dt.getDay();
    const diffToMon = day === 0 ? -6 : 1 - day;
    const monday = addDays(selectedDate, diffToMon);
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, [selectedDate]);

  // Month grid cells
  const monthCells = useMemo(() => {
    const year = monthCursor.getFullYear();
    const month = monthCursor.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ date: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < firstDay; i++) cells.push({ date: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ date, dayNum: d });
    }
    return cells;
  }, [monthCursor]);

  const selectedDayTasks = tasks.filter((t) => t.date === selectedDate && !t.isBacklog);
  const selectedDayRevs = revisions.filter((r) => r.scheduledDate === selectedDate);
  const selectedDayTests = tests.filter((t) => t.date === selectedDate);
  const backlogTasks = tasks.filter((t) => !t.completed && t.isBacklog);

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
            Study Planner & Calendar
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Weekly schedule, monthly preparation overview, revisions, tests, and task rescheduling
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF4FA] dark:bg-[#1B2C44] rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('week')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'week'
                ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                : 'text-[#788397] dark:text-slate-300'
            }`}
          >
            Weekly Planner
          </button>
          <button
            type="button"
            onClick={() => setViewMode('month')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              viewMode === 'month'
                ? 'bg-[#23395B] text-white dark:bg-[#548B70]'
                : 'text-[#788397] dark:text-slate-300'
            }`}
          >
            Monthly Overview
          </button>
        </div>
      </div>

      {viewMode === 'week' ? (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDays.map((dStr) => {
            const dt = new Date(`${dStr}T00:00:00`);
            const dayTasks = tasks.filter((t) => t.date === dStr && !t.isBacklog);
            const dayRevs = revisions.filter((r) => r.scheduledDate === dStr && r.status === 'pending');
            const isSelected = dStr === selectedDate;
            const isToday = dStr === todayStr;

            return (
              <button
                key={dStr}
                type="button"
                onClick={() => setSelectedDate(dStr)}
                className={`text-left p-3.5 rounded-2xl border transition-colors min-h-[120px] flex flex-col justify-between ${
                  isSelected
                    ? 'bg-[#23395B] text-white border-[#23395B] dark:bg-[#548B70] dark:border-[#548B70]'
                    : 'bg-white dark:bg-[#132033] border-slate-200 dark:border-[#20324D] hover:border-[#5276A7] dark:hover:border-[#548B70]'
                }`}
              >
                <div>
                  <p
                    className={`text-xs ${
                      isSelected ? 'text-emerald-200' : isToday ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {dt.toLocaleDateString('en-US', { weekday: 'short' })} · {dStr.slice(5)}
                  </p>
                  <div className="mt-2 space-y-1">
                    {dayTasks.slice(0, 3).map((t) => (
                      <p key={t.id} className="text-[11px] truncate opacity-90">
                        • {t.chapterName}
                      </p>
                    ))}
                    {dayTasks.length > 3 && (
                      <p className="text-[11px] opacity-75">+{dayTasks.length - 3} more</p>
                    )}
                  </div>
                </div>
                <p className="text-[11px] font-mono tabular-nums pt-2 opacity-80">
                  {dayTasks.length} tasks · {dayRevs.length} rev
                </p>
              </button>
            );
          })}
        </section>
      ) : (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              {monthCursor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1))
                }
                aria-label="Previous month"
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor(new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1))
                }
                aria-label="Next month"
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-slate-500 dark:text-slate-400">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1 font-medium">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {monthCells.map((cell, idx) => {
              if (!cell.date) return <div key={`empty_${idx}`} className="h-16 sm:h-20" />;
              const cTasks = tasks.filter((t) => t.date === cell.date && !t.isBacklog).length;
              const cRevs = revisions.filter((r) => r.scheduledDate === cell.date).length;
              const cTests = tests.filter((t) => t.date === cell.date).length;
              const isSel = cell.date === selectedDate;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => setSelectedDate(cell.date!)}
                  className={`h-16 sm:h-20 p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors ${
                    isSel
                      ? 'bg-[#0F2744] text-white border-[#0F2744] dark:bg-emerald-600 dark:border-emerald-600'
                      : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:border-slate-300'
                  }`}
                >
                  <span className="text-xs font-mono font-semibold">{cell.dayNum}</span>
                  <div className="text-[10px] font-mono leading-tight opacity-85 truncate">
                    {cTasks > 0 && <span className="block">{cTasks}T</span>}
                    {cRevs > 0 && <span className="block">{cRevs}R</span>}
                    {cTests > 0 && <span className="block">{cTests}Ex</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Selected Day Agenda & Move Between Dates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Schedule for {selectedDate}
          </h3>

          {selectedDayTasks.length === 0 &&
          selectedDayRevs.length === 0 &&
          selectedDayTests.length === 0 ? (
            <p className="text-sm text-[#788397] dark:text-slate-400 py-6 text-center">
              Nothing scheduled for {selectedDate}.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-[#20324D] space-y-1">
              {selectedDayTasks.map((t) => {
                const st = getSubjectTheme(t.subject);
                return (
                  <div key={t.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${st.dot}`} aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#253247] dark:text-slate-100 truncate">
                          Task: {t.taskType} — {t.chapterName}
                        </p>
                        <p className="text-xs text-[#788397] dark:text-slate-400">
                          <span className={st.accentText}>{t.subject}</span> · {t.estimatedMinutes}m ·{' '}
                          {t.completed ? 'Completed' : t.priority}
                        </p>
                      </div>
                    </div>
                  {!t.completed && (
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="text-[11px] text-[#788397]">Move to:</label>
                      <input
                        type="date"
                        value={t.date}
                        onChange={(e) => {
                          if (e.target.value) void rescheduleTask(t.id, e.target.value);
                        }}
                        aria-label={`Move ${t.chapterName} to another date`}
                        className="px-2 py-1 rounded-lg border border-slate-300 dark:border-[#243958] bg-white dark:bg-[#0B1526] text-xs font-mono"
                      />
                    </div>
                  )}
                  </div>
                );
              })}

              {selectedDayRevs.map((r) => (
                <div key={r.id} className="py-2.5">
                  <p className="text-sm font-medium text-[#548B70] dark:text-[#7CC09D]">
                    Revision (Day {r.intervalDay}): {r.chapterName}
                  </p>
                  <p className="text-xs text-[#788397] dark:text-slate-400">
                    {r.subject} · {r.status}
                  </p>
                </div>
              ))}

              {selectedDayTests.map((ex) => (
                <div key={ex.id} className="py-2.5">
                  <p className="text-sm font-medium text-[#23395B] dark:text-slate-100">
                    Test: {ex.testName}
                  </p>
                  <p className="text-xs text-[#788397] dark:text-slate-400 font-mono">
                    Score: {ex.marksObtained}/{ex.maxMarks}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#132033] border border-slate-200 dark:border-[#20324D] rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-[#253247] dark:text-slate-100">
            Assign Backlog to {selectedDate}
          </h3>
          {backlogTasks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
              No pending backlog items to assign.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {backlogTasks.map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {t.chapterName} ({t.taskType})
                    </p>
                    <p className="text-[11px] text-slate-500">{t.estimatedMinutes}m · {t.priority}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => rescheduleTask(t.id, selectedDate)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-medium shrink-0"
                  >
                    Assign
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
