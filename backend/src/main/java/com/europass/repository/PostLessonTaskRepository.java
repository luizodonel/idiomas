package com.europass.repository;

import com.europass.model.PostLessonTask;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PostLessonTaskRepository extends JpaRepository<PostLessonTask, UUID> {
    List<PostLessonTask> findByBookingIdOrderByCreatedAtAsc(UUID bookingId);
    List<PostLessonTask> findByStudentIdOrderByCompletedAscCreatedAtDesc(UUID studentId);
}
