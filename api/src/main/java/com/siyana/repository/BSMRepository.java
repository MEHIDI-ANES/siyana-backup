package com.siyana.repository;

import com.siyana.model.BSM;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface BSMRepository extends JpaRepository<BSM, Long> {
    List<BSM> findByCompany_Id(Long companyId);

    @Query("SELECT b FROM BSM b WHERE b.company.id = :companyId AND EXISTS " +
           "(SELECT pq FROM PartQuantity pq WHERE pq.workOrder = b.workOrder AND pq.company.id = :companyId)")
    List<BSM> findByCompanyWithParts(@Param("companyId") Long companyId);
}
