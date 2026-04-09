package com.siyana.repository;

import com.siyana.model.Reading;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;

public interface ReadingRepository extends JpaRepository<Reading, Long> {
    @Query("SELECT r from Reading r where r.meter.company.id = :x ")
    Collection<Reading> findByCompany_Id(@Param("x") Long id);

    Collection<Reading> findByMeter_Id(Long id);
}
