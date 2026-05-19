package com.siyana.service;

import com.siyana.dto.warehouse.BSMPostDTO;
import com.siyana.dto.warehouse.StockCheckResponseDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.*;
import com.siyana.model.enums.BSMStatus;
import com.siyana.model.enums.BonCommandeStatus;
import com.siyana.model.enums.NotificationType;
import com.siyana.model.enums.RoleCode;
import com.siyana.model.enums.Status;
import com.siyana.repository.BSMRepository;
import com.siyana.repository.PartQuantityRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class BSMService {

    private final BSMRepository bsmRepository;
    private final WorkOrderService workOrderService;
    private final UserService userService;
    private final PartService partService;
    private final PartQuantityRepository partQuantityRepository;
    private final CustomSequenceService customSequenceService;
    private final NotificationService notificationService;
    private final BonCommandeService bonCommandeService;

    @Transactional
    public BSM create(BSMPostDTO dto, OwnUser creator) {
        WorkOrder workOrder = dto.getWorkOrderId() != null
                ? workOrderService.findById(dto.getWorkOrderId())
                        .orElseThrow(() -> new CustomException("Work order not found", HttpStatus.NOT_FOUND))
                : null;
        OwnUser technician = userService.findById(dto.getTechnicianId())
                .orElseThrow(() -> new CustomException("Technician not found", HttpStatus.NOT_FOUND));

        BSM bsm = new BSM();
        bsm.setWorkOrder(workOrder);
        bsm.setTechnician(technician);
        bsm.setStatus(BSMStatus.PENDING);
        bsm.setCustomId(getNextCustomId(creator.getCompany()));

        List<BSMPart> bsmParts = new ArrayList<>();
        if (dto.getParts() != null && !dto.getParts().isEmpty()) {
            for (BSMPostDTO.BSMPartDTO partDto : dto.getParts()) {
                Part part = partService.findById(partDto.getPartId())
                        .orElseThrow(() -> new CustomException("Part not found: " + partDto.getPartId(), HttpStatus.NOT_FOUND));
                BSMPart bsmPart = new BSMPart();
                bsmPart.setBsm(bsm);
                bsmPart.setPart(part);
                bsmPart.setQuantityNeeded(partDto.getQuantityNeeded());
                bsmParts.add(bsmPart);
            }
        } else if (workOrder != null) {
            Collection<PartQuantity> partQuantities = partQuantityRepository.findByWorkOrder_Id(workOrder.getId());
            for (PartQuantity pq : partQuantities) {
                BSMPart bsmPart = new BSMPart();
                bsmPart.setBsm(bsm);
                bsmPart.setPart(pq.getPart());
                bsmPart.setQuantityNeeded(pq.getQuantity());
                bsmParts.add(bsmPart);
            }
        }
        if (bsmParts.isEmpty()) {
            throw new CustomException("BSM must have at least one part", HttpStatus.BAD_REQUEST);
        }
        bsm.setParts(bsmParts);

        BSM saved = bsmRepository.save(bsm);

        notifyWarehouseManagers(saved, creator.getCompany());
        return saved;
    }

    @Transactional
    public BSM approve(Long id, OwnUser approver) {
        BSM bsm = findById(id)
                .orElseThrow(() -> new CustomException("BSM not found", HttpStatus.NOT_FOUND));

        List<StockCheckResponseDTO.MissingPartDTO> missingParts = checkStock(bsm);
        if (!missingParts.isEmpty()) {
            for (StockCheckResponseDTO.MissingPartDTO missing : missingParts) {
                Part part = partService.findById(missing.getPartId())
                        .orElseThrow(() -> new CustomException("Part not found", HttpStatus.NOT_FOUND));
                bonCommandeService.createAutomatic(part, missing.getNeeded() - missing.getAvailable(),
                        "Insufficient stock for BSM " + bsm.getCustomId(), approver.getCompany());
            }
            throw new CustomException("Insufficient stock. Purchase requests have been created automatically.", HttpStatus.CONFLICT);
        }

        for (BSMPart bsmPart : bsm.getParts()) {
            Part part = bsmPart.getPart();
            double newQty = part.getQuantity() - bsmPart.getQuantityNeeded();
            part.setQuantity(newQty);
            partService.save(part);

            if (part.getQuantity() <= part.getMinQuantity()) {
                bonCommandeService.createAutomatic(part, part.getMinQuantity() - part.getQuantity() + 1,
                        "Stock minimum reached for part: " + part.getName(), approver.getCompany());
            }
        }

        bsm.setStatus(BSMStatus.APPROVED);
        BSM saved = bsmRepository.save(bsm);

        if (bsm.getTechnician() != null) {
            notificationService.create(new Notification(
                    "BSM " + bsm.getCustomId() + " approved - parts are ready for pickup",
                    bsm.getTechnician(),
                    NotificationType.BSM,
                    bsm.getId()
            ));
        }

        return saved;
    }

    @Transactional
    public BSM reject(Long id, OwnUser rejector) {
        BSM bsm = findById(id)
                .orElseThrow(() -> new CustomException("BSM not found", HttpStatus.NOT_FOUND));
        bsm.setStatus(BSMStatus.REJECTED);
        return bsmRepository.save(bsm);
    }

    public List<BSM> findByCompany(Long companyId) {
        return bsmRepository.findByCompany_Id(companyId);
    }

    public Optional<BSM> findById(Long id) {
        return bsmRepository.findById(id);
    }

    @Transactional
    public BSM createFromWorkOrder(Long workOrderId, OwnUser creator) {
        WorkOrder workOrder = workOrderService.findById(workOrderId)
                .orElseThrow(() -> new CustomException("Work order not found", HttpStatus.NOT_FOUND));

        Collection<PartQuantity> partQuantities = partQuantityRepository.findByWorkOrder_Id(workOrderId);
        if (partQuantities.isEmpty()) {
            throw new CustomException("Work order has no parts assigned", HttpStatus.BAD_REQUEST);
        }

        List<StockCheckResponseDTO.MissingPartDTO> missingParts = new ArrayList<>();
        List<BSMPart> bsmParts = new ArrayList<>();

        BSM bsm = new BSM();
        bsm.setWorkOrder(workOrder);
        OwnUser technician = workOrder.getPrimaryUser() != null ? workOrder.getPrimaryUser()
                : (workOrder.getAssignedTo() != null && !workOrder.getAssignedTo().isEmpty()
                        ? workOrder.getAssignedTo().get(0) : null);
        bsm.setTechnician(technician);
        bsm.setCustomId(getNextCustomId(creator.getCompany()));

        for (PartQuantity pq : partQuantities) {
            Part part = pq.getPart();
            if (part.getQuantity() < pq.getQuantity()) {
                StockCheckResponseDTO.MissingPartDTO missing = new StockCheckResponseDTO.MissingPartDTO();
                missing.setPartId(part.getId());
                missing.setPartName(part.getName());
                missing.setAvailable(part.getQuantity());
                missing.setNeeded(pq.getQuantity());
                missingParts.add(missing);
            }
            BSMPart bsmPart = new BSMPart();
            bsmPart.setBsm(bsm);
            bsmPart.setPart(part);
            bsmPart.setQuantityNeeded(pq.getQuantity());
            bsmParts.add(bsmPart);
        }
        bsm.setParts(bsmParts);

        if (!missingParts.isEmpty()) {
            for (StockCheckResponseDTO.MissingPartDTO missing : missingParts) {
                Part part = partService.findById(missing.getPartId())
                        .orElseThrow(() -> new CustomException("Part not found", HttpStatus.NOT_FOUND));
                bonCommandeService.createAutomatic(part, missing.getNeeded() - missing.getAvailable(),
                        "Insufficient stock for WO " + (workOrder.getCustomId() != null ? workOrder.getCustomId() : workOrder.getId()),
                        creator.getCompany());
            }
            String missingNames = missingParts.stream()
                    .map(StockCheckResponseDTO.MissingPartDTO::getPartName)
                    .collect(Collectors.joining(", "));
            throw new CustomException("Stock insuffisant pour: " + missingNames, HttpStatus.CONFLICT);
        }

        bsm.setStatus(BSMStatus.APPROVED);
        BSM saved = bsmRepository.save(bsm);

        for (BSMPart bsmPart : saved.getParts()) {
            Part part = bsmPart.getPart();
            double newQty = part.getQuantity() - bsmPart.getQuantityNeeded();
            part.setQuantity(newQty);
            partService.save(part);
            if (part.getQuantity() <= part.getMinQuantity()) {
                bonCommandeService.createAutomatic(part, part.getMinQuantity() - part.getQuantity() + 1,
                        "Stock minimum atteint: " + part.getName(), creator.getCompany());
            }
        }

        workOrder.setStatus(Status.IN_PROGRESS);
        workOrderService.save(workOrder);

        if (technician != null) {
            notificationService.create(new Notification(
                    "BSM " + saved.getCustomId() + " - pieces pretes pour retrait",
                    technician,
                    NotificationType.BSM,
                    saved.getId()
            ));
        }

        return saved;
    }

    private List<StockCheckResponseDTO.MissingPartDTO> checkStock(BSM bsm) {
        List<StockCheckResponseDTO.MissingPartDTO> missing = new ArrayList<>();
        for (BSMPart bsmPart : bsm.getParts()) {
            Part part = bsmPart.getPart();
            if (part.getQuantity() < bsmPart.getQuantityNeeded()) {
                StockCheckResponseDTO.MissingPartDTO m = new StockCheckResponseDTO.MissingPartDTO();
                m.setPartId(part.getId());
                m.setPartName(part.getName());
                m.setAvailable(part.getQuantity());
                m.setNeeded(bsmPart.getQuantityNeeded());
                missing.add(m);
            }
        }
        return missing;
    }

    private String getNextCustomId(Company company) {
        Long seq = customSequenceService.getNextBsmSequence(company);
        return "BSM" + String.format("%06d", seq);
    }

    private void notifyWarehouseManagers(BSM bsm, Company company) {
        List<OwnUser> managers = userService.findByRoleCodeAndCompany(RoleCode.WAREHOUSE_MANAGER, company.getId());
        managers.forEach(manager -> notificationService.create(new Notification(
                "Work Order " + (bsm.getWorkOrder().getCustomId() != null ? bsm.getWorkOrder().getCustomId() : bsm.getWorkOrder().getId())
                        + " needs parts approval",
                manager,
                NotificationType.BSM,
                bsm.getId()
        )));
    }
}
