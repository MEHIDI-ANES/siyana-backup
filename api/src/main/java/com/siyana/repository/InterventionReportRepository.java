package com.siyana.repository;

import com.siyana.model.InterventionReport;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InterventionReportRepository extends JpaRepository<InterventionReport, Long> {
    List<InterventionReport> findByCompany_Id(Long companyId);
    List<InterventionReport> findByTechnician_Id(Long technicianId);
    List<InterventionReport> findByWorkOrder_Id(Long workOrderId);
}
