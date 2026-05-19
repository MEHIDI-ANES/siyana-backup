package com.siyana.service;

import com.siyana.dto.warehouse.BEMPostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.BEM;
import com.siyana.model.Company;
import com.siyana.model.OwnUser;
import com.siyana.model.Part;
import com.siyana.repository.BEMRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import jakarta.transaction.Transactional;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class BEMService {

    private final BEMRepository bemRepository;
    private final PartService partService;
    private final CustomSequenceService customSequenceService;

    @Transactional
    public BEM create(BEMPostDTO dto, OwnUser creator) {
        Part part = partService.findById(dto.getPartId())
                .orElseThrow(() -> new CustomException("Part not found", HttpStatus.NOT_FOUND));

        BEM bem = new BEM();
        bem.setPart(part);
        bem.setQuantityReceived(dto.getQuantityReceived());
        bem.setSupplier(dto.getSupplier());
        bem.setCustomId(getNextCustomId(creator.getCompany()));

        BEM saved = bemRepository.save(bem);

        part.setQuantity(part.getQuantity() + dto.getQuantityReceived());
        partService.save(part);

        return saved;
    }

    public List<BEM> findByCompany(Long companyId) {
        return bemRepository.findByCompany_Id(companyId);
    }

    public Optional<BEM> findById(Long id) {
        return bemRepository.findById(id);
    }

    private String getNextCustomId(Company company) {
        Long seq = customSequenceService.getNextBemSequence(company);
        return "BEM" + String.format("%06d", seq);
    }
}
