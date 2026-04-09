package com.siyana.dto;

import com.siyana.model.File;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.Status;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
public class WorkOrderChangeStatusDTO {
    private Status status;
    private String signature;
    private String feedback;
}