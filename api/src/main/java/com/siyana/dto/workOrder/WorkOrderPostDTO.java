package com.siyana.dto.workOrder;

import com.siyana.model.WorkOrder;
import com.siyana.model.enums.AssetStatus;
import lombok.Data;

@Data
public class WorkOrderPostDTO extends WorkOrder {
    private AssetStatus assetStatus;
}
