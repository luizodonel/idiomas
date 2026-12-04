export type UserRole = 'STUDENT' | 'TEACHER' | 'ADMIN';
export type LanguageCode = 'EN' | 'PT_PT';
export type LearningTrack =
  | 'IMMIGRATION'
  | 'HOUSING'
  | 'BANKING'
  | 'HEALTHCARE'
  | 'WORK_CORPORATE'
  | 'DAILY_ROUTINE';
export type ExerciseType =
  | 'SPEECH_PRONUNCIATION'
  | 'ROLEPLAY_DECISION'
  | 'BUREAUCRACY_READING'
  | 'REGIONAL_VOCAB'
  | 'EMAIL_DRAFT';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  targetCountry: string;
  timezone: string;
  lessonCredits: number;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: UserProfile;
}

export interface LessonSlot {
  id: string;
  teacherId: string;
  teacherName: string;
  startTimeUtc: string;
  endTimeUtc: string;
  startTimeLocal: string;
  endTimeLocal: string;
  studentTimezone: string;
  activeDurationMinutes: number;
  bufferMinutes: number;
  status: 'AVAILABLE' | 'BOOKED' | 'BLOCKED' | 'COMPLETED' | 'CANCELLED';
}

export interface PostLessonTask {
  id: string;
  bookingId: string;
  title: string;
  description?: string | null;
  completed: boolean;
  completedAt?: string | null;
  createdAt: string;
}

export interface Booking {
  id: string;
  slotId: string;
  teacherId: string;
  teacherName: string;
  studentId: string;
  studentName: string;
  startTimeUtc: string;
  endTimeUtc: string;
  startTimeLocal: string;
  endTimeLocal: string;
  timezone: string;
  meetingLink: string | null;
  isPreLessonCompleted: boolean;
  cancellationDeadline: string;
  canCancel: boolean;
  status: 'CONFIRMED' | 'CANCELLED' | 'ATTENDED' | 'MISSED';
  notes?: string | null;
  postLessonTasks: PostLessonTask[];
}

export interface ExerciseItem {
  id: string;
  moduleId: string;
  language: LanguageCode;
  track: LearningTrack;
  moduleTitle: string;
  type: ExerciseType;
  title: string;
  targetText?: string | null;
  audioPromptUrl?: string | null;
  optionsJson?: string | null;
  metadataJson?: string | null;
  orderIndex: number;
  bestScore: number;
  completed: boolean;
  targetStudentId?: string | null;
  targetStudentName?: string | null;
  personalized?: boolean;
}

export interface StudentSummary {
  id: string;
  name: string;
  email: string;
  targetCountry: string;
}

export interface CourseModule {
  id: string;
  language: LanguageCode;
  track: LearningTrack;
  title: string;
  description: string;
  orderIndex: number;
  totalExercises: number;
  completedExercises: number;
  progressPercent: number;
  exercises: ExerciseItem[];
}

export interface ReadinessMetric {
  track: LearningTrack;
  label: string;
  description: string;
  scorePercent: number;
  completedExercises: number;
  totalExercises: number;
  statusLabel: string;
}

export interface PassportReadyDashboard {
  overallReadinessPercent: number;
  completedExercisesCount: number;
  totalExercisesCount: number;
  dueFlashcardsCount: number;
  pendingTasksCount: number;
  remainingCredits: number;
  competencies: ReadinessMetric[];
  pendingTasks: PostLessonTask[];
}

export interface FlashcardItem {
  id: string;
  cardFront: string;
  cardBack: string;
  audioUrl?: string | null;
  intervalDays: number;
  repetitionCount: number;
  easeFactor: number;
  nextReviewDate: string;
  dueToday: boolean;
}

export interface WordAssessment {
  word: string;
  accuracyScore: number;
  errorType: string;
}

export interface PronunciationAssessmentResponse {
  provider: string;
  referenceText: string;
  recognizedText: string;
  accuracyScore: number;
  fluencyScore: number;
  completenessScore: number;
  words: WordAssessment[];
  audioStorageUrl?: string | null;
  addedFlashcardsCount: number;
}
