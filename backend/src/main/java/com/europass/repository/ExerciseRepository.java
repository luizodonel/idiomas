package com.europass.repository;

import com.europass.model.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface ExerciseRepository extends JpaRepository<Exercise, UUID> {

    @Query("""
            SELECT e FROM Exercise e
            JOIN FETCH e.module m
            LEFT JOIN FETCH e.targetStudent ts
            ORDER BY m.orderIndex ASC, e.orderIndex ASC
            """)
    List<Exercise> findAllWithModuleOrdered();

    @Query("""
            SELECT e FROM Exercise e
            JOIN FETCH e.module m
            LEFT JOIN FETCH e.targetStudent ts
            WHERE ts IS NULL OR ts.id = :studentId
            ORDER BY m.orderIndex ASC, e.orderIndex ASC
            """)
    List<Exercise> findVisibleForStudent(@Param("studentId") UUID studentId);

    List<Exercise> findByModuleIdOrderByOrderIndexAsc(UUID moduleId);
}
