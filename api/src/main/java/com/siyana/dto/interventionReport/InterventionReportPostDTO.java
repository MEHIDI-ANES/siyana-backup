package com.siyana.dto.interventionReport;

import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

@Data
@NoArgsConstructor
public class InterventionReportPostDTO {
    @NotNull
    private Long workOrderId;

    @NotNull
    private String descriptionPanne;

    @NotNull
    private String causeIdentifiee;

    @NotNull
    private String actionEffectuee;

    @NotNull
    private String feedback;
}
