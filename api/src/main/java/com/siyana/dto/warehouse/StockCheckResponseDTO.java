package com.siyana.dto.warehouse;

import lombok.Data;

import java.util.List;

@Data
public class StockCheckResponseDTO {
    private boolean sufficient;
    private List<MissingPartDTO> missingParts;

    @Data
    public static class MissingPartDTO {
        private Long partId;
        private String partName;
        private double available;
        private double needed;
    }
}
