package com.siyana.dto;

import com.siyana.model.enums.AssetStatus;
import lombok.Data;

@Data
public class RequestApproveDTO {
    private AssetStatus assetStatus;
}
