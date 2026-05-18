package com.siyana.model;

import com.siyana.model.abstracts.CompanyAudit;
import com.siyana.model.enums.ReportStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.util.Date;

@Entity
@Data
@NoArgsConstructor
public class InterventionReport extends CompanyAudit {

    private String customId;

    @ManyToOne(fetch = FetchType.LAZY)
    @NotNull
    private WorkOrder workOrder;

    @ManyToOne(fetch = FetchType.LAZY)
    private OwnUser technician;

    @ManyToOne(fetch = FetchType.LAZY)
    private Asset asset;

    @ManyToOne(fetch = FetchType.LAZY)
    private Location location;

    private Date heureDeReprise;

    private long dureeIntervention;

    @NotNull
    @Column(length = 5000)
    private String descriptionPanne;

    @NotNull
    @Column(length = 5000)
    private String causeIdentifiee;

    @NotNull
    @Column(length = 5000)
    private String actionEffectuee;

    @NotNull
    @Column(length = 5000)
    private String feedback;

    @Enumerated(EnumType.STRING)
    private ReportStatus status = ReportStatus.SUBMITTED;
}
