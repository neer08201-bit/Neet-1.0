import { SubjectName } from '../types/neet';

export interface SubjectTheme {
  name: SubjectName;
  softBg: string;
  cardBg: string;
  border: string;
  selectedBg: string;
  selectedBorder: string;
  accentText: string;
  progressBar: string;
  dot: string;
  hexAccent: string;
  hexSoft: string;
}

export const SUBJECT_THEMES: Record<SubjectName, SubjectTheme> = {
  Physics: {
    name: 'Physics',
    softBg: 'bg-[#EEF4FA] dark:bg-[#17283D]',
    cardBg: 'bg-[#EEF4FA]/85 dark:bg-[#152437]',
    border: 'border-[#CFE0F2] dark:border-[#264160]',
    selectedBg: 'bg-[#23395B] dark:bg-[#2B4B75]',
    selectedBorder: 'border-[#23395B] dark:border-[#5276A7]',
    accentText: 'text-[#5276A7] dark:text-[#8FB3DF]',
    progressBar: 'bg-[#5276A7] dark:bg-[#7399C8]',
    dot: 'bg-[#5276A7]',
    hexAccent: '#5276A7',
    hexSoft: '#EEF4FA',
  },
  Chemistry: {
    name: 'Chemistry',
    softBg: 'bg-[#F0EDFA] dark:bg-[#231E3A]',
    cardBg: 'bg-[#F0EDFA]/85 dark:bg-[#201B34]',
    border: 'border-[#DCD5F4] dark:border-[#39305C]',
    selectedBg: 'bg-[#463B74] dark:bg-[#52438A]',
    selectedBorder: 'border-[#463B74] dark:border-[#8D7CC8]',
    accentText: 'text-[#6A58A6] dark:text-[#B4A7E6]',
    progressBar: 'bg-[#7362B2] dark:bg-[#9C8CE0]',
    dot: 'bg-[#7362B2]',
    hexAccent: '#7362B2',
    hexSoft: '#F0EDFA',
  },
  Botany: {
    name: 'Botany',
    softBg: 'bg-[#E7F3EC] dark:bg-[#152B22]',
    cardBg: 'bg-[#E7F3EC]/85 dark:bg-[#13261E]',
    border: 'border-[#C9E4D5] dark:border-[#244A39]',
    selectedBg: 'bg-[#2E5C47] dark:bg-[#3A7058]',
    selectedBorder: 'border-[#2E5C47] dark:border-[#548B70]',
    accentText: 'text-[#548B70] dark:text-[#7CC09D]',
    progressBar: 'bg-[#548B70] dark:bg-[#6CB08E]',
    dot: 'bg-[#548B70]',
    hexAccent: '#548B70',
    hexSoft: '#E7F3EC',
  },
  Zoology: {
    name: 'Zoology',
    softBg: 'bg-[#FDF1EA] dark:bg-[#332219]',
    cardBg: 'bg-[#FDF1EA]/85 dark:bg-[#2D1E16]',
    border: 'border-[#F3D8C8] dark:border-[#553829]',
    selectedBg: 'bg-[#7D442A] dark:bg-[#935336]',
    selectedBorder: 'border-[#7D442A] dark:border-[#C77956]',
    accentText: 'text-[#B56542] dark:text-[#E59E7E]',
    progressBar: 'bg-[#C4714A] dark:bg-[#DB8B67]',
    dot: 'bg-[#C4714A]',
    hexAccent: '#C4714A',
    hexSoft: '#FDF1EA',
  },
};

export function getSubjectTheme(subject: SubjectName | string): SubjectTheme {
  if (subject in SUBJECT_THEMES) {
    return SUBJECT_THEMES[subject as SubjectName];
  }
  return SUBJECT_THEMES.Physics;
}
