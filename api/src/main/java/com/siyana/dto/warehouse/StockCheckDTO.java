package com.siyana.dto.warehouse;

import lombok.Data;

import java.util.List;

@Data
public class StockCheckDTO {
    private List<StockItem> items;

    @Data
    public static class StockItem {
        private Long partId;
        private double quantityNeeded;
    }
}
