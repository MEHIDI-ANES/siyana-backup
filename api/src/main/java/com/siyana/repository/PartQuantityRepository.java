package com.siyana.repository;

import com.siyana.model.PartQuantity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface PartQuantityRepository extends JpaRepository<PartQuantity, Long> {
    Collection<PartQuantity> findByCompany_Id(Long id);

    Collection<PartQuantity> findByWorkOrder_Id(Long id);

    @Query("SELECT DISTINCT pq.workOrder.id FROM PartQuantity pq WHERE pq.workOrder IS NOT NULL AND pq.workOrder.company.id = :companyId")
    List<Long> findWorkOrderIdsByCompany(@Param("companyId") Long companyId);

    Collection<PartQuantity> findByPart_Id(Long id);

    Collection<PartQuantity> findByPurchaseOrder_Id(Long id);

    void deleteByCompany_IdAndIsDemoTrue(Long companyId);
}
