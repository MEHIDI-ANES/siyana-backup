package com.siyana.dto;

import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;
import java.util.List;

@Data
@NoArgsConstructor
public class MaintenanceHistoryRecordDTO {
    private Long id;
    private String customId;
    private String title;
    private Date startedAt;
    private Date completedOn;
    private LocationMiniDTO location;
    private AssetMiniDTO asset;
    private String type;
    private String maintenanceType;
    private String description;
    private String cause;
    private String actionsTaken;
    private List<PartQuantityShowDTO> parts;
    private UserMiniDTO primaryUser;
    private String feedback;
    private Long downtime; // in seconds, from intervention report
}
