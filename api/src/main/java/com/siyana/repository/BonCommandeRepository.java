package com.siyana.repository;

import com.siyana.model.BonCommande;
import com.siyana.model.enums.BonCommandeStatus;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface BonCommandeRepository extends JpaRepository<BonCommande, Long> {
    List<BonCommande> findByCompany_Id(Long companyId);

    boolean existsByPart_IdAndStatusAndCompany_Id(Long partId, BonCommandeStatus status, Long companyId);
}
