package com.europass.repository;

import com.europass.model.LessonSlot;
import com.europass.model.enums.SlotStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface LessonSlotRepository extends JpaRepository<LessonSlot, UUID> {

    /**
     * Trava pessimista (SELECT ... FOR UPDATE) combinada com @Version na entidade
     * para eliminar qualquer possibilidade de overbooking simultaneo.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM LessonSlot s JOIN FETCH s.teacher WHERE s.id = :id")
    Optional<LessonSlot> findByIdWithLock(@Param("id") UUID id);

    @Query("""
            SELECT s FROM LessonSlot s
            JOIN FETCH s.teacher
            WHERE s.status = :status
              AND s.startTime >= :from
              AND s.startTime <= :to
            ORDER BY s.startTime ASC
            """)
    List<LessonSlot> findByStatusBetween(
            @Param("status") SlotStatus status,
            @Param("from") Instant from,
            @Param("to") Instant to
    );

    @Query("""
            SELECT s FROM LessonSlot s
            JOIN FETCH s.teacher
            WHERE s.teacher.id = :teacherId
              AND s.startTime >= :from
              AND s.startTime <= :to
            ORDER BY s.startTime ASC
            """)
    List<LessonSlot> findByTeacherBetween(
            @Param("teacherId") UUID teacherId,
            @Param("from") Instant from,
            @Param("to") Instant to
    );

    /**
     * Verifica conflito considerando o bloco obrigatorio de 50m aula + 10m buffer tecnico.
     */
    @Query("""
            SELECT COUNT(s) > 0 FROM LessonSlot s
            WHERE s.teacher.id = :teacherId
              AND s.status <> 'CANCELLED'
              AND s.startTime < :bufferedEnd
              AND s.endTime > :bufferedStart
            """)
    boolean existsConflictingSlot(
            @Param("teacherId") UUID teacherId,
            @Param("bufferedStart") Instant bufferedStart,
            @Param("bufferedEnd") Instant bufferedEnd
    );
}
