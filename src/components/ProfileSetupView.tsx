import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Compass,
  Loader2,
  Save,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { PrepClassCategory } from '../types/neet';
import { useApp } from '../context/AppContext';
import { isSafePhotoUrl, validateStudentProfileInput } from '../utils/validation';

interface ProfileSetupViewProps {
  mode: 'onboarding' | 'edit';
  onComplete: () => void;
  onCancel?: () => void;
}

export function ProfileSetupView({ mode, onComplete, onCancel }: ProfileSetupViewProps) {
  const { profile, updateProfile, uploadAvatar, signOutWorkspace } = useApp();

  const [photoURL, setPhotoURL] = useState(profile.photoURL || '');
  const [fullName, setFullName] = useState(profile.fullName || profile.displayName || '');
  const [displayName, setDisplayName] = useState(profile.displayName || '');
  const [email] = useState(profile.email || '');
  const [age, setAge] = useState(profile.age ? String(profile.age) : '');
  const [phone, setPhone] = useState(profile.phone || '');

  const [prepClass, setPrepClass] = useState<PrepClassCategory>(profile.prepClass || 'Class 11');
  const [targetYear, setTargetYear] = useState(String(profile.targetYear || 2027));
  const [prepStartDate, setPrepStartDate] = useState(profile.prepStartDate);
  const [dailyGoal, setDailyGoal] = useState(String(profile.dailyStudyGoalHours || 8));
  const [weeklyGoal, setWeeklyGoal] = useState(String(profile.weeklyStudyGoalHours || 52));
  const [prefSession, setPrefSession] = useState(String(profile.preferredSessionMinutes || 50));
  const [dailyAvailable, setDailyAvailable] = useState(
    profile.dailyAvailableHours ? String(profile.dailyAvailableHours) : ''
  );

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  useEffect(() => {
    setPhotoURL(profile.photoURL || '');
    setFullName(profile.fullName || profile.displayName || '');
    setDisplayName(profile.displayName || '');
    setAge(profile.age ? String(profile.age) : '');
    setPhone(profile.phone || '');
    setPrepClass(profile.prepClass || 'Class 11');
    setTargetYear(String(profile.targetYear || 2027));
    setPrepStartDate(profile.prepStartDate);
    setDailyGoal(String(profile.dailyStudyGoalHours || 8));
    setWeeklyGoal(String(profile.weeklyStudyGoalHours || 52));
    setPrefSession(String(profile.preferredSessionMinutes || 50));
    setDailyAvailable(profile.dailyAvailableHours ? String(profile.dailyAvailableHours) : '');
  }, [profile]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoError(null);
    setUploadingPhoto(true);
    try {
      const url = await uploadAvatar(file);
      setPhotoURL(url);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateStudentProfileInput({
      fullName,
      displayName: displayName || fullName.trim().split(' ')[0] || fullName,
      email,
      age,
      phone,
      prepClass,
      targetYear: Number(targetYear),
      prepStartDate,
      dailyStudyGoalHours: Number(dailyGoal),
      weeklyStudyGoalHours: Number(weeklyGoal),
      preferredSessionMinutes: Number(prefSession),
      dailyAvailableHours: dailyAvailable,
    });
    if (err) {
      setFormError(err);
      return;
    }
    if (photoURL.trim() && !isSafePhotoUrl(photoURL)) {
      setFormError('Profile picture URL must be a valid https:// or http:// image link.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      await updateProfile({
        photoURL: photoURL.trim(),
        fullName: fullName.trim(),
        displayName: (displayName || fullName.trim().split(' ')[0]).trim(),
        age: age.trim() ? Number(age) : null,
        phone: phone.trim(),
        prepClass,
        targetYear: Number(targetYear),
        prepStartDate,
        dailyStudyGoalHours: Number(dailyGoal),
        weeklyStudyGoalHours: Number(weeklyGoal),
        preferredSessionMinutes: Number(prefSession),
        dailyAvailableHours: dailyAvailable.trim() ? Number(dailyAvailable) : null,
        profileCompleted: true,
      });
      setSavedNotice('Profile saved successfully.');
      onComplete();
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : 'Could not save profile. Please try again.'
      );
    } finally {
      setSaving(false);
    }
  };

  const initials = (displayName || fullName || 'NA')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      className={
        mode === 'onboarding'
          ? 'min-h-screen bg-[#F6F8FB] dark:bg-[#0B1526] py-8 px-4 sm:px-6 flex flex-col justify-center'
          : 'max-w-4xl space-y-6'
      }
    >
      <div className={mode === 'onboarding' ? 'max-w-3xl w-full mx-auto space-y-6' : 'space-y-6'}>
        {mode === 'onboarding' && (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#23395B] dark:bg-[#548B70] flex items-center justify-center">
                <Compass className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-display text-xl font-bold text-[#23395B] dark:text-white">
                  Complete Your Student Profile
                </h1>
                <p className="text-xs text-[#788397] dark:text-[#93A4BC]">
                  Personalize your NEET-UG targets so your dashboard and daily feasibility planner stay accurate
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={signOutWorkspace}
              className="text-xs font-medium text-[#788397] hover:text-[#23395B] dark:hover:text-white"
            >
              Sign Out
            </button>
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          noValidate
          className="bg-white dark:bg-[#132033] border border-[#DCE5F0] dark:border-[#243752] rounded-2xl p-6 sm:p-8 space-y-7 shadow-sm"
        >
          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
            >
              {formError}
            </div>
          )}
          {savedNotice && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-[#E7F3EC] dark:bg-[#152B22] border border-[#C6E2D2] dark:border-[#274F3D] text-xs text-[#2E5C47] dark:text-[#9ED6B8] flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          {/* Section 1: Personal Information */}
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#23395B] dark:text-white">
                Personal Information
              </h2>
              <p className="text-xs text-[#788397] dark:text-[#93A4BC]">
                Stored privately in your own account document
              </p>
            </div>

            {/* Profile Picture Upload */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-[#EEF4FA]/70 dark:bg-[#182942] border border-[#CFE0F2] dark:border-[#2A4264]">
              <div className="w-16 h-16 rounded-2xl bg-[#23395B] dark:bg-[#548B70] text-white flex items-center justify-center overflow-hidden shrink-0 font-display text-lg font-bold">
                {photoURL ? (
                  <img src={photoURL} alt="Student avatar" className="w-full h-full object-cover" />
                ) : (
                  initials || <UserIcon className="w-7 h-7" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#23395B] hover:bg-[#1B2E4B] dark:bg-[#548B70] text-white text-xs font-medium cursor-pointer min-h-[38px]">
                    {uploadingPhoto ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Camera className="w-3.5 h-3.5" />
                    )}
                    {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                  </label>
                  {photoURL && (
                    <button
                      type="button"
                      onClick={() => setPhotoURL('')}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[#D4DFEC] dark:border-[#2E466B] text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 min-h-[38px]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  )}
                </div>
                <p className="text-[11px] text-[#788397] dark:text-[#93A4BC]">
                  PNG, JPG, or WebP up to 2 MB. Optional — initials are shown if omitted.
                </p>
                {photoError && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{photoError}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="prof-fullname" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Full Name *
                </label>
                <input
                  id="prof-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Ananya Verma"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-displayname" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Display Name *
                </label>
                <input
                  id="prof-displayname"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="How you appear on dashboard"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-email" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Email Address
                </label>
                <input
                  id="prof-email"
                  type="email"
                  value={email}
                  readOnly
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2EAF3] dark:border-[#243752] bg-[#EEF4FA]/60 dark:bg-[#0B1526] text-sm text-[#788397] dark:text-[#93A4BC] cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="prof-age" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Age (optional)
                  </label>
                  <input
                    id="prof-age"
                    type="number"
                    min="12"
                    max="40"
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="17"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="prof-phone" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                    Phone (optional)
                  </label>
                  <input
                    id="prof-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: NEET Preparation Information */}
          <div className="space-y-4 pt-6 border-t border-[#E4ECF4] dark:border-[#243752]">
            <div>
              <h2 className="font-display text-base font-bold text-[#23395B] dark:text-white">
                NEET Preparation Information
              </h2>
              <p className="text-xs text-[#788397] dark:text-[#93A4BC]">
                Configure your attempt category, timeline, and study-hour benchmarks
              </p>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-2">
                Current Preparation Class *
              </span>
              <div className="grid grid-cols-3 gap-2.5">
                {(['Class 11', 'Class 12', 'Dropper'] as PrepClassCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPrepClass(cat)}
                    className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-semibold transition-colors min-h-[42px] ${
                      prepClass === cat
                        ? 'bg-[#23395B] text-white border-[#23395B] dark:bg-[#548B70] dark:border-[#548B70]'
                        : 'bg-[#F8FAFD] dark:bg-[#0E1B2E] border-[#D4DFEC] dark:border-[#2C4160] text-[#253247] dark:text-[#C8D4E6] hover:bg-[#EEF4FA] dark:hover:bg-[#1A2B45]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prof-targetyear" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Target NEET Year *
                </label>
                <input
                  id="prof-targetyear"
                  type="number"
                  min="2025"
                  max="2035"
                  value={targetYear}
                  onChange={(e) => setTargetYear(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-startdate" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Preparation Start Date *
                </label>
                <input
                  id="prof-startdate"
                  type="date"
                  value={prepStartDate}
                  onChange={(e) => setPrepStartDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-avail" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Daily Available Study Time (h, optional)
                </label>
                <input
                  id="prof-avail"
                  type="number"
                  min="0.5"
                  max="20"
                  step="0.5"
                  value={dailyAvailable}
                  onChange={(e) => setDailyAvailable(e.target.value)}
                  placeholder="9"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prof-dailygoal" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Daily Study-Hour Target *
                </label>
                <input
                  id="prof-dailygoal"
                  type="number"
                  min="0.5"
                  max="18"
                  step="0.5"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-weeklygoal" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Weekly Study-Hour Target *
                </label>
                <input
                  id="prof-weeklygoal"
                  type="number"
                  min="1"
                  max="126"
                  step="0.5"
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  required
                />
              </div>

              <div>
                <label htmlFor="prof-session" className="block text-xs font-medium text-[#253247] dark:text-[#C8D4E6] mb-1">
                  Preferred Session (minutes) *
                </label>
                <input
                  id="prof-session"
                  type="number"
                  min="10"
                  max="240"
                  value={prefSession}
                  onChange={(e) => setPrefSession(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] bg-[#F8FAFD] dark:bg-[#0E1B2E] text-sm font-mono"
                  required
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 rounded-xl border border-[#D4DFEC] dark:border-[#2C4160] text-sm font-medium text-[#253247] dark:text-[#C8D4E6] hover:bg-[#EEF4FA] dark:hover:bg-[#1C2D47]"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving || uploadingPhoto}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#23395B] hover:bg-[#1C2F4C] dark:bg-[#548B70] dark:hover:bg-[#46775F] disabled:opacity-60 text-white text-sm font-semibold transition-colors min-h-[44px]"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {mode === 'onboarding' ? 'Save & Open Dashboard' : 'Save Profile Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
