package com.siyana.service;

import com.siyana.dto.warehouse.BSMPostDTO;
import com.siyana.dto.warehouse.StockCheckResponseDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.*;
import com.siyana.model.enums.BSMStatus;
import com.siyana.model.enums.BonCommandeStatus;
import com.siyana.model.enums.NotificationType;
import com.siyana.model.enums.RoleCode;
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
        WorkOrder workOrder = workOrderService.findById(dto.getWorkOrderId())
                .orElseThrow(() -> new CustomException("Work order not found", HttpStatus.NOT_FOUND));
        OwnUser technician = userService.findById(dto.getTechnicianId())
                .orElseThrow(() -> new CustomException("Technician not found", HttpStatus.NOT_FOUND));

        BSM bsm = new BSM();
        bsm.setWorkOrder(workOrder);
        bsm.setTechnician(technician);
        bsm.setStatus(BSMStatus.PENDING);
        bsm.setCustomId(getNextCustomId(creator.getCompany()));

        List<BSMPart> bsmParts = new ArrayList<>();
        if (dto.getParts() != null) {
            for (BSMPostDTO.BSMPartDTO partDto : dto.getParts()) {
                Part part = partService.findById(partDto.getPartId())
                        .orElseThrow(() -> new CustomException("Part not found: " + partDto.getPartId(), HttpStatus.NOT_FOUND));
                BSMPart bsmPart = new BSMPart();
                bsmPart.setBsm(bsm);
                bsmPart.setPart(part);
                bsmPart.setQuantityNeeded(partDto.getQuantityNeeded());
                bsmParts.add(bsmPart);
            }
        } else {
            Collection<PartQuantity> partQuantities = partQuantityRepository.findByWorkOrder_Id(workOrder.getId());
            for (PartQuantity pq : partQuantities) {
                BSMPart bsmPart = new BSMPart();
                bsmPart.setBsm(bsm);
                bsmPart.setPart(pq.getPart());
                bsmPart.setQuantityNeeded(pq.getQuantity());
                bsmParts.add(bsmPart);
            }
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
