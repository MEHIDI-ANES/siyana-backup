package com.siyana.dto;

import com.siyana.model.enums.Priority;
import com.siyana.model.enums.Status;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Date;

@Data
@NoArgsConstructor
public class WorkOrderBaseMiniDTO {
    private Long id;
    private String title;
    private Date dueDate;
    private Instant createdAt;
    private Priority priority;
    private Status status;
    private String customId;
}
