package com.siyana.controller;

import com.siyana.dto.MaintenanceHistoryRecordDTO;
import com.siyana.dto.PartQuantityShowDTO;
import com.siyana.mapper.AssetMapper;
import com.siyana.mapper.LocationMapper;
import com.siyana.mapper.PartMapper;
import com.siyana.mapper.UserMapper;
import com.siyana.model.InterventionReport;
import com.siyana.model.OwnUser;
import com.siyana.model.PartQuantity;
import com.siyana.model.WorkOrder;
import com.siyana.model.enums.Status;
import com.siyana.repository.InterventionReportRepository;
import com.siyana.repository.PartQuantityRepository;
import com.siyana.repository.WorkOrderRepository;
import com.siyana.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/maintenance-history")
@Tag(name = "maintenanceHistory")
@RequiredArgsConstructor
@Transactional
public class MaintenanceHistoryController {

    private final WorkOrderRepository workOrderRepository;
    private final PartQuantityRepository partQuantityRepository;
    private final InterventionReportRepository interventionReportRepository;
    private final UserService userService;
    private final AssetMapper assetMapper;
    private final LocationMapper locationMapper;
    private final PartMapper partMapper;
    private final UserMapper userMapper;

    @GetMapping("")
    @PreAuthorize("permitAll()")
    public List<MaintenanceHistoryRecordDTO> getHistory(
            @RequestParam(required = false) Long location_id,
            @RequestParam(required = false) Long asset_id,
            @RequestParam(required = false) String type,
            @RequestParam(required = false) Long part_id,
            @RequestParam(required = false) String cause,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Date date_from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Date date_to,
            HttpServletRequest req) {

        OwnUser user = userService.whoami(req);
        Long companyId = user.getCompany().getId();

        Collection<WorkOrder> allWorkOrders = workOrderRepository.findByCompany_Id(companyId);

        Set<Long> workOrderIdsWithPart = null;
        if (part_id != null) {
            Collection<PartQuantity> pqByPart = partQuantityRepository.findByPart_Id(part_id);
            workOrderIdsWithPart = pqByPart.stream()
                    .filter(pq -> pq.getWorkOrder() != null)
                    .map(pq -> pq.getWorkOrder().getId())
                    .collect(Collectors.toSet());
        }

        final Set<Long> filteredByPart = workOrderIdsWithPart;

        List<WorkOrder> filtered = allWorkOrders.stream()
                .filter(wo -> wo.getStatus() == Status.COMPLETE)
                .filter(wo -> wo.getCompletedOn() != null)
                .filter(wo -> location_id == null || (wo.getLocation() != null && wo.getLocation().getId().equals(location_id)))
                .filter(wo -> asset_id == null || (wo.getAsset() != null && wo.getAsset().getId().equals(asset_id)))
                .filter(wo -> {
                    if (type == null || type.isEmpty()) return true;
                    if ("preventive".equals(type)) {
                        return wo.getMaintenanceType() != null &&
                                wo.getMaintenanceType().name().startsWith("PREVENTIVE");
                    }
                    if ("corrective".equals(type)) {
                        return wo.getMaintenanceType() == null ||
                                wo.getMaintenanceType().name().equals("CORRECTIVE");
                    }
                    return true;
                })
                .filter(wo -> filteredByPart == null || filteredByPart.contains(wo.getId()))
                .filter(wo -> date_from == null || !wo.getCreatedAt().before(date_from))
                .filter(wo -> date_to == null || !wo.getCreatedAt().after(date_to))
                .sorted(Comparator.comparing(WorkOrder::getCreatedAt).reversed())
                .collect(Collectors.toList());

        Set<Long> resultIds = filtered.stream().map(WorkOrder::getId).collect(Collectors.toSet());
        Map<Long, List<PartQuantity>> partsByWorkOrder = new HashMap<>();
        if (!resultIds.isEmpty()) {
            for (Long woId : resultIds) {
                Collection<PartQuantity> pqs = partQuantityRepository.findByWorkOrder_Id(woId);
                partsByWorkOrder.put(woId, new ArrayList<>(pqs));
            }
        }

        // Build intervention report lookup: workOrderId → most recent report
        Map<Long, InterventionReport> reportByWorkOrder = new HashMap<>();
        if (!resultIds.isEmpty()) {
            for (Long woId : resultIds) {
                List<InterventionReport> reports = interventionReportRepository.findByWorkOrder_Id(woId);
                if (!reports.isEmpty()) {
                    reportByWorkOrder.put(woId, reports.get(reports.size() - 1));
                }
            }
        }

        return filtered.stream().map(wo -> {
            MaintenanceHistoryRecordDTO dto = new MaintenanceHistoryRecordDTO();
            dto.setId(wo.getId());
            dto.setCustomId(wo.getCustomId());
            dto.setTitle(wo.getTitle());
            dto.setStartedAt(wo.getCreatedAt());
            dto.setCompletedOn(wo.getCompletedOn());
            dto.setLocation(wo.getLocation() != null ? locationMapper.toMiniDto(wo.getLocation()) : null);
            dto.setAsset(wo.getAsset() != null ? assetMapper.toMiniDto(wo.getAsset()) : null);

            String resolvedType;
            if (wo.getMaintenanceType() != null) {
                resolvedType = wo.getMaintenanceType().name().startsWith("PREVENTIVE") ? "preventive" : "corrective";
            } else {
                resolvedType = wo.getParentPreventiveMaintenance() != null ? "preventive" : "corrective";
            }
            dto.setType(resolvedType);
            dto.setMaintenanceType(wo.getMaintenanceType() != null ? wo.getMaintenanceType().name() : null);

            InterventionReport ir = reportByWorkOrder.get(wo.getId());
            if (ir != null) {
                dto.setDescription(ir.getDescriptionPanne());
                dto.setCause(ir.getCauseIdentifiee());
                dto.setActionsTaken(ir.getActionEffectuee());
                dto.setFeedback(ir.getFeedback());
                dto.setPrimaryUser(ir.getTechnician() != null ? userMapper.toMiniDto(ir.getTechnician()) : (wo.getPrimaryUser() != null ? userMapper.toMiniDto(wo.getPrimaryUser()) : null));
                dto.setDowntime(ir.getDureeIntervention() > 0 ? ir.getDureeIntervention() : null);
            } else {
                dto.setDescription(wo.getDescription());
                dto.setCause(null);
                dto.setActionsTaken(null);
                dto.setFeedback(null);
                dto.setPrimaryUser(wo.getPrimaryUser() != null ? userMapper.toMiniDto(wo.getPrimaryUser()) : null);
                dto.setDowntime(null);
            }

            List<PartQuantity> pqs = partsByWorkOrder.getOrDefault(wo.getId(), Collections.emptyList());
            List<PartQuantityShowDTO> partDtos = pqs.stream().map(pq -> {
                PartQuantityShowDTO pDto = new PartQuantityShowDTO();
                pDto.setQuantity(pq.getQuantity());
                pDto.setPart(partMapper.toMiniDto(pq.getPart()));
                return pDto;
            }).collect(Collectors.toList());
            dto.setParts(partDtos);

            return dto;
        }).collect(Collectors.toList());
    }
}
