package com.siyana.model;

import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;

@Entity
@Data
@NoArgsConstructor
public class CustomSequence {
    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    // Company reference to isolate sequences by company
    @ManyToOne(fetch = FetchType.LAZY)
    private Company company;

    // Sequence counters for each entity type
    private Long workOrderSequence = 1L;
    private Long assetSequence = 1L;
    private Long preventiveMaintenanceSequence = 1L;
    private Long locationSequence = 1L;
    private Long requestSequence = 1L;
    private Long interventionReportSequence = 1L;
    private Long bsmSequence = 1L;
    private Long bemSequence = 1L;
    private Long bonCommandeSequence = 1L;

    // Constructor with company
    public CustomSequence(Company company) {
        this.company = company;
    }

    // Methods to get and increment counters
    public Long getAndIncrementWorkOrderSequence() {
        return workOrderSequence++;
    }

    public Long getAndIncrementAssetSequence() {
        return assetSequence++;
    }

    public Long getAndIncrementPreventiveMaintenanceSequence() {
        return preventiveMaintenanceSequence++;
    }

    public Long getAndIncrementLocationSequence() {
        return locationSequence++;
    }

    public Long getAndIncrementRequestSequence() {
        return requestSequence++;
    }

    public Long getAndIncrementInterventionReportSequence() {
        return interventionReportSequence++;
    }

    public Long getAndIncrementBsmSequence() {
        return bsmSequence++;
    }

    public Long getAndIncrementBemSequence() {
        return bemSequence++;
    }

    public Long getAndIncrementBonCommandeSequence() {
        return bonCommandeSequence++;
    }
}

