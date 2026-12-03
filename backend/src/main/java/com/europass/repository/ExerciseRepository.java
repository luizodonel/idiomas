package com.europass.repository;

import com.europass.model.Exercise;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface ExerciseRepository extends JpaRepository<Exercise, UUID> {
    @Query("SELECT e FROM Exercise e JOIN FETCH e.module m ORDER BY m.orderIndex ASC, e.orderIndex ASC")
    List<Exercise> findAllWithModuleOrdered();

    List<Exercise> findByModuleIdOrderByOrderIndexAsc(UUID moduleId);
}
