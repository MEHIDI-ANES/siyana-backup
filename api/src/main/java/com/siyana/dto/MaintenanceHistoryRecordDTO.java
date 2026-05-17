package com.siyana.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@NoArgsConstructor
public class MaintenanceHistoryRecordDTO {
    private Long id;
    private Date startedAt;
    private Date completedOn;
    private LocationMiniDTO location;
    private AssetMiniDTO asset;
    private String type;
    private PartMiniDTO part;
    private String cause;
    private String customId;
}
