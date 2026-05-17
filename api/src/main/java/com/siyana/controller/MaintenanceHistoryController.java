package com.siyana.controller;

import com.siyana.dto.MaintenanceHistoryRecordDTO;
import com.siyana.mapper.AssetMapper;
import com.siyana.mapper.LocationMapper;
import com.siyana.mapper.PartMapper;
import com.siyana.model.OwnUser;
import com.siyana.model.PartQuantity;
import com.siyana.model.WorkOrder;
import com.siyana.model.enums.Status;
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
    private final UserService userService;
    private final AssetMapper assetMapper;
    private final LocationMapper locationMapper;
    private final PartMapper partMapper;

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

        // Build a map of workOrder id -> first part for part lookup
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
                    boolean isPreventive = wo.getParentPreventiveMaintenance() != null;
                    return "preventive".equals(type) ? isPreventive : !isPreventive;
                })
                .filter(wo -> filteredByPart == null || filteredByPart.contains(wo.getId()))
                .filter(wo -> date_from == null || !wo.getCompletedOn().before(date_from))
                .filter(wo -> date_to == null || !wo.getCompletedOn().after(date_to))
                .collect(Collectors.toList());

        // Gather all work order ids to fetch their part quantities
        Set<Long> resultIds = filtered.stream().map(WorkOrder::getId).collect(Collectors.toSet());
        Map<Long, PartQuantity> firstPartByWorkOrder = new HashMap<>();
        if (!resultIds.isEmpty()) {
            for (Long woId : resultIds) {
                Collection<PartQuantity> pqs = partQuantityRepository.findByWorkOrder_Id(woId);
                pqs.stream().findFirst().ifPresent(pq -> firstPartByWorkOrder.put(woId, pq));
            }
        }

        return filtered.stream().map(wo -> {
            MaintenanceHistoryRecordDTO dto = new MaintenanceHistoryRecordDTO();
            dto.setId(wo.getId());
            dto.setStartedAt(wo.getCreatedAt());
            dto.setCompletedOn(wo.getCompletedOn());
            dto.setLocation(wo.getLocation() != null ? locationMapper.toMiniDto(wo.getLocation()) : null);
            dto.setAsset(wo.getAsset() != null ? assetMapper.toMiniDto(wo.getAsset()) : null);
            dto.setType(wo.getParentPreventiveMaintenance() != null ? "preventive" : "corrective");
            PartQuantity pq = firstPartByWorkOrder.get(wo.getId());
            dto.setPart(pq != null ? partMapper.toMiniDto(pq.getPart()) : null);
            dto.setCause(null);
            dto.setCustomId(wo.getCustomId());
            return dto;
        }).collect(Collectors.toList());
    }
}
