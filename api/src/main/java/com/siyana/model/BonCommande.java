package com.siyana.model;

import com.siyana.model.abstracts.CompanyAudit;
import com.siyana.model.enums.BonCommandeStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "bon_commande")
@Data
@NoArgsConstructor
public class BonCommande extends CompanyAudit {

    private String customId;

    @Temporal(TemporalType.TIMESTAMP)
    private Date date = new Date();

    @ManyToOne(fetch = FetchType.EAGER)
    private Part part;

    private double quantityRequested;

    private String reason;

    @Enumerated(EnumType.STRING)
    private BonCommandeStatus status = BonCommandeStatus.PENDING;

    @ManyToOne(fetch = FetchType.LAZY)
    private OwnUser approvedBy;
}
