package com.europass.repository;

import com.europass.model.StudentProgress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface StudentProgressRepository extends JpaRepository<StudentProgress, UUID> {

    @Query("""
            SELECT sp FROM StudentProgress sp
            JOIN FETCH sp.exercise e
            JOIN FETCH e.module m
            WHERE sp.student.id = :studentId
            ORDER BY sp.completedAt DESC
            """)
    List<StudentProgress> findByStudentIdWithExercise(@Param("studentId") UUID studentId);
}
