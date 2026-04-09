package com.siyana.dto.analytics.assets;

import com.siyana.dto.AssetMiniDTO;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

@SuperBuilder
@Data
@NoArgsConstructor
@AllArgsConstructor
public class DowntimesAndCostsByAsset extends AssetMiniDTO {
    private long duration;
    private double workOrdersCosts;
}
