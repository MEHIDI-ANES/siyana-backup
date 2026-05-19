package com.siyana.dto.warehouse;

import lombok.Data;

import jakarta.validation.constraints.NotNull;
import java.util.List;

@Data
public class BSMPostDTO {
    @NotNull
    private Long workOrderId;
    @NotNull
    private Long technicianId;
    private List<BSMPartDTO> parts;

    @Data
    public static class BSMPartDTO {
        @NotNull
        private Long partId;
        @NotNull
        private double quantityNeeded;
    }
}
