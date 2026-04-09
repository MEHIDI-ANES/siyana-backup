package com.siyana.repository;

import com.siyana.model.MultiParts;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;

import java.util.Collection;

public interface MultiPartsRepository extends JpaRepository<MultiParts, Long> {
    Collection<MultiParts> findByCompany_Id(@Param("x") Long id);
}
