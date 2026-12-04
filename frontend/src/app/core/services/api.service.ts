import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Booking,
  CourseModule,
  FlashcardItem,
  LessonSlot,
  PassportReadyDashboard,
  PostLessonTask,
  PronunciationAssessmentResponse,
  StudentSummary,
} from '../models/europass.models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  // === Dashboard Passport Ready & Modulos ===
  getPassportReadyDashboard(): Observable<PassportReadyDashboard> {
    return this.http.get<PassportReadyDashboard>('/api/dashboard/passport-ready');
  }

  getModules(): Observable<CourseModule[]> {
    return this.http.get<CourseModule[]>('/api/modules');
  }

  getTeacherStudents(): Observable<StudentSummary[]> {
    return this.http.get<StudentSummary[]>('/api/teacher/students');
  }

  createTeacherSpeechExercise(payload: {
    moduleId: string;
    title: string;
    targetText: string;
    speechLang: string;
    context?: string;
    targetStudentId?: string | null;
  }): Observable<unknown> {
    return this.http.post('/api/teacher/exercises/speech', payload);
  }

  deleteTeacherExercise(exerciseId: string): Observable<void> {
    return this.http.delete<void>(`/api/teacher/exercises/${exerciseId}`);
  }

  submitExercise(
    exerciseId: string,
    payload: {
      accuracyScore: number;
      fluencyScore?: number;
      completenessScore?: number;
      rawTranscription?: string;
      failedWords?: string[];
    }
  ): Observable<unknown> {
    return this.http.post(`/api/exercises/${exerciseId}/submit`, payload);
  }

  // === Avaliacao Fonetica Camada B (Audio Multipart -> Azure Speech / S3) ===
  assessSpeechAudio(
    audioBlob: Blob,
    referenceText: string,
    language: string,
    exerciseId?: string,
    clientTranscript?: string
  ): Observable<PronunciationAssessmentResponse> {
    const form = new FormData();
    form.append('audio', audioBlob, 'recording.webm');
    form.append('referenceText', referenceText);
    form.append('language', language);
    if (exerciseId) {
      form.append('exerciseId', exerciseId);
    }
    if (clientTranscript) {
      form.append('clientTranscript', clientTranscript);
    }
    return this.http.post<PronunciationAssessmentResponse>('/api/speech/assess', form);
  }

  // === Slots & Agendamento (50m + 10m buffer) ===
  getAvailableSlots(timezone?: string): Observable<LessonSlot[]> {
    let params = new HttpParams();
    if (timezone) {
      params = params.set('timezone', timezone);
    }
    return this.http.get<LessonSlot[]>('/api/slots/available', { params });
  }

  getTeacherSlots(): Observable<LessonSlot[]> {
    return this.http.get<LessonSlot[]>('/api/teacher/slots');
  }

  createTeacherBulkSlots(payload: {
    startDate: string;
    endDate: string;
    daysOfWeek: string[];
    dailyStartTime: string;
    dailyEndTime: string;
    timezone: string;
  }): Observable<LessonSlot[]> {
    return this.http.post<LessonSlot[]>('/api/teacher/slots/bulk', payload);
  }

  getMyBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>('/api/bookings');
  }

  createBooking(slotId: string, notes?: string): Observable<Booking> {
    return this.http.post<Booking>('/api/bookings', { slotId, notes });
  }

  cancelBooking(bookingId: string): Observable<Booking> {
    return this.http.post<Booking>(`/api/bookings/${bookingId}/cancel`, {});
  }

  completePreLesson(bookingId: string): Observable<Booking> {
    return this.http.post<Booking>(`/api/bookings/${bookingId}/complete-pre-lesson`, {});
  }

  registerPostLessonTasks(
    bookingId: string,
    tasks: Array<{ title: string; description?: string }>
  ): Observable<PostLessonTask[]> {
    return this.http.post<PostLessonTask[]>(`/api/teacher/bookings/${bookingId}/tasks`, {
      tasks,
    });
  }

  completePostLessonTask(taskId: string): Observable<PostLessonTask> {
    return this.http.patch<PostLessonTask>(`/api/bookings/tasks/${taskId}/complete`, {});
  }

  // === SRS Flashcards (SM-2) ===
  getFlashcards(dueOnly = false): Observable<FlashcardItem[]> {
    return this.http.get<FlashcardItem[]>('/api/flashcards', {
      params: { dueOnly: String(dueOnly) },
    });
  }

  reviewFlashcard(cardId: string, quality: number): Observable<FlashcardItem> {
    return this.http.post<FlashcardItem>(`/api/flashcards/${cardId}/review`, { quality });
  }
}
