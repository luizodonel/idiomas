package com.europass.repository;

import com.europass.model.Booking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BookingRepository extends JpaRepository<Booking, UUID> {

    @Query("""
            SELECT b FROM Booking b
            JOIN FETCH b.slot s
            JOIN FETCH s.teacher
            JOIN FETCH b.student
            WHERE b.student.id = :studentId
            ORDER BY s.startTime DESC
            """)
    List<Booking> findByStudentIdWithDetails(@Param("studentId") UUID studentId);

    @Query("""
            SELECT b FROM Booking b
            JOIN FETCH b.slot s
            JOIN FETCH s.teacher
            JOIN FETCH b.student
            WHERE s.teacher.id = :teacherId
            ORDER BY s.startTime DESC
            """)
    List<Booking> findByTeacherIdWithDetails(@Param("teacherId") UUID teacherId);

    @Query("""
            SELECT b FROM Booking b
            JOIN FETCH b.slot s
            JOIN FETCH s.teacher
            JOIN FETCH b.student
            WHERE b.id = :id
            """)
    Optional<Booking> findByIdWithDetails(@Param("id") UUID id);

    boolean existsBySlotId(UUID slotId);
}
