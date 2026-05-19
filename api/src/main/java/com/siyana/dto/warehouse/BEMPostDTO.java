package com.siyana.dto.warehouse;

import lombok.Data;

import jakarta.validation.constraints.NotNull;

@Data
public class BEMPostDTO {
    @NotNull
    private Long partId;
    @NotNull
    private double quantityReceived;
    private String supplier;
}
