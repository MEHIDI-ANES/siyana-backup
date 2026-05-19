package com.siyana.service;

import com.siyana.dto.warehouse.BonCommandePostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.BonCommande;
import com.siyana.model.Company;
import com.siyana.model.Notification;
import com.siyana.model.OwnUser;
import com.siyana.model.Part;
import com.siyana.model.enums.BonCommandeStatus;
import com.siyana.model.enums.NotificationType;
import com.siyana.model.enums.RoleCode;
import com.siyana.repository.BonCommandeRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class BonCommandeService {

    private final BonCommandeRepository bonCommandeRepository;
    private final PartService partService;
    private final UserService userService;
    private final CustomSequenceService customSequenceService;
    private final NotificationService notificationService;

    @Transactional
    public BonCommande create(BonCommandePostDTO dto, OwnUser creator) {
        Part part = partService.findById(dto.getPartId())
                .orElseThrow(() -> new CustomException("Part not found", HttpStatus.NOT_FOUND));

        BonCommande bc = new BonCommande();
        bc.setPart(part);
        bc.setQuantityRequested(dto.getQuantityRequested());
        bc.setReason(dto.getReason() != null ? dto.getReason() : "Manual request");
        bc.setStatus(BonCommandeStatus.PENDING);
        bc.setCustomId(getNextCustomId(creator.getCompany()));

        BonCommande saved = bonCommandeRepository.save(bc);
        notifyAdmins(saved, creator.getCompany());
        return saved;
    }

    @Transactional
    public BonCommande createAutomatic(Part part, double quantityNeeded, String reason, Company company) {
        if (bonCommandeRepository.existsByPart_IdAndStatusAndCompany_Id(
                part.getId(), BonCommandeStatus.PENDING, company.getId())) {
            return null;
        }
        BonCommande bc = new BonCommande();
        bc.setPart(part);
        bc.setQuantityRequested(quantityNeeded);
        bc.setReason(reason);
        bc.setStatus(BonCommandeStatus.PENDING);
        bc.setCustomId(getNextCustomId(company));
        BonCommande saved = bonCommandeRepository.save(bc);
        notifyAdmins(saved, company);
        return saved;
    }

    @Transactional
    public BonCommande approve(Long id, OwnUser admin) {
        BonCommande bc = findById(id)
                .orElseThrow(() -> new CustomException("BonCommande not found", HttpStatus.NOT_FOUND));
        bc.setStatus(BonCommandeStatus.APPROVED);
        bc.setApprovedBy(admin);
        return bonCommandeRepository.save(bc);
    }

    @Transactional
    public BonCommande reject(Long id, OwnUser admin) {
        BonCommande bc = findById(id)
                .orElseThrow(() -> new CustomException("BonCommande not found", HttpStatus.NOT_FOUND));
        bc.setStatus(BonCommandeStatus.REJECTED);
        bc.setApprovedBy(admin);
        return bonCommandeRepository.save(bc);
    }

    public List<BonCommande> findByCompany(Long companyId) {
        return bonCommandeRepository.findByCompany_Id(companyId);
    }

    public Optional<BonCommande> findById(Long id) {
        return bonCommandeRepository.findById(id);
    }

    private String getNextCustomId(Company company) {
        Long seq = customSequenceService.getNextBonCommandeSequence(company);
        return "BC" + String.format("%06d", seq);
    }

    private void notifyAdmins(BonCommande bc, Company company) {
        List<OwnUser> admins = userService.findByRoleCodeAndCompany(RoleCode.ADMIN, company.getId());
        admins.forEach(admin -> notificationService.create(new Notification(
                "New Purchase Request " + bc.getCustomId() + " for part: " + bc.getPart().getName(),
                admin,
                NotificationType.BON_COMMANDE,
                bc.getId()
        )));
    }
}
