package com.siyana.dto;

import com.siyana.dto.FileShowDTO;
import com.siyana.model.MeterCategory;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.Date;
import java.util.List;

@Data
@NoArgsConstructor
public class MeterShowDTO extends AuditShowDTO {

    private String name;

    private String unit;

    private int updateFrequency;

    private CategoryMiniDTO meterCategory;

    private FileShowDTO image;

    private List<UserMiniDTO> users = new ArrayList<>();

    private LocationMiniDTO location;

    private AssetMiniDTO asset;

    private Date lastReading;

    private Date nextReading;
}
