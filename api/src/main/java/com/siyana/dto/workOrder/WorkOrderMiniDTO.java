package com.siyana.dto.workOrder;

import com.siyana.model.enums.Status;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
public class WorkOrderMiniDTO {
    private Long id;
    private String title;
    private Date dueDate;
    private String customId;
    private Status status;
    private Date createdAt;

}
