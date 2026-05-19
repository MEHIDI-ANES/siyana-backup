package com.siyana.repository;

import com.siyana.model.BEM;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BEMRepository extends JpaRepository<BEM, Long> {
    List<BEM> findByCompany_Id(Long companyId);
}
