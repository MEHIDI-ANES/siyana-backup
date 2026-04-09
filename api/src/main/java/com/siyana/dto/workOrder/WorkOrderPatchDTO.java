package com.siyana.dto.workOrder;

import com.siyana.dto.IdDTO;
import com.siyana.dto.WorkOrderBasePatchDTO;
import com.siyana.model.OwnUser;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
public class WorkOrderPatchDTO extends WorkOrderBasePatchDTO {
    @Schema(implementation = IdDTO.class)
    private OwnUser completedBy;
    private Date completedOn;
    private boolean archived;
}
