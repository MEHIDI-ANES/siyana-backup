package com.siyana.model;

import com.siyana.model.abstracts.CompanyAudit;
import com.siyana.model.enums.BSMStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Entity
@Table(name = "bsm")
@Data
@NoArgsConstructor
public class BSM extends CompanyAudit {

    private String customId;

    @Temporal(TemporalType.TIMESTAMP)
    private Date date = new Date();

    @ManyToOne(fetch = FetchType.LAZY)
    private WorkOrder workOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    private OwnUser technician;

    @Enumerated(EnumType.STRING)
    private BSMStatus status = BSMStatus.PENDING;

    @OneToMany(mappedBy = "bsm", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BSMPart> parts = new ArrayList<>();
}
