package com.siyana.dto.analytics.parts;

import com.siyana.dto.AssetMiniDTO;
import com.siyana.dto.PartMiniDTO;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

@SuperBuilder
@Data
@NoArgsConstructor
@AllArgsConstructor
public class PartConsumptionsByAsset extends AssetMiniDTO {
    private double cost;
}
