package com.siyana.service;

import com.siyana.dto.interventionReport.InterventionReportPostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.*;
import com.siyana.model.enums.ReportStatus;
import com.siyana.repository.InterventionReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import jakarta.persistence.EntityManager;
import jakarta.transaction.Transactional;
import java.util.*;

@Service
@RequiredArgsConstructor
public class InterventionReportService {

    private final InterventionReportRepository interventionReportRepository;
    private final WorkOrderService workOrderService;
    private final LaborService laborService;
    private final CustomSequenceService customSequenceService;
    private final EntityManager em;

    @Transactional
    public InterventionReport create(InterventionReportPostDTO dto, OwnUser technician) {
        Optional<WorkOrder> optionalWorkOrder = workOrderService.findById(dto.getWorkOrderId());
        if (optionalWorkOrder.isEmpty()) {
            throw new CustomException("Work order not found", HttpStatus.NOT_FOUND);
        }
        WorkOrder workOrder = optionalWorkOrder.get();

        Collection<Labor> labors = laborService.findByWorkOrder(workOrder.getId());
        List<Labor> laborList = new ArrayList<>(labors);

        Date heureDeReprise = laborList.stream()
                .filter(l -> l.getStartedAt() != null)
                .map(Labor::getStartedAt)
                .min(Comparator.naturalOrder())
                .orElse(null);
        long dureeIntervention = Labor.getTotalWorkDuration(laborList);

        InterventionReport report = new InterventionReport();
        report.setWorkOrder(workOrder);
        report.setTechnician(technician);
        report.setAsset(workOrder.getAsset());
        report.setLocation(workOrder.getLocation());
        report.setHeureDeReprise(heureDeReprise);
        report.setDureeIntervention(dureeIntervention);
        report.setDescriptionPanne(dto.getDescriptionPanne());
        report.setCauseIdentifiee(dto.getCauseIdentifiee());
        report.setActionEffectuee(dto.getActionEffectuee());
        report.setFeedback(dto.getFeedback());
        report.setStatus(ReportStatus.SUBMITTED);
        report.setCustomId(getReportNumber(technician.getCompany()));

        InterventionReport saved = interventionReportRepository.saveAndFlush(report);
        em.refresh(saved);
        return saved;
    }

    public Optional<InterventionReport> findById(Long id) {
        return interventionReportRepository.findById(id);
    }

    public List<InterventionReport> findByCompany(Long companyId) {
        return interventionReportRepository.findByCompany_Id(companyId);
    }

    public List<InterventionReport> findByTechnician(Long technicianId) {
        return interventionReportRepository.findByTechnician_Id(technicianId);
    }

    private String getReportNumber(Company company) {
        Long seq = customSequenceService.getNextInterventionReportSequence(company);
        return "IR" + String.format("%06d", seq);
    }
}
