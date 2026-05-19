package com.siyana.dto.warehouse;

import lombok.Data;

import jakarta.validation.constraints.NotNull;

@Data
public class BonCommandePostDTO {
    @NotNull
    private Long partId;
    @NotNull
    private double quantityRequested;
    private String reason;
}
