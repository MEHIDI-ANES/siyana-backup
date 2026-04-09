package com.siyana.dto;

import com.siyana.model.abstracts.BasicInfos;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class VendorPatchDTO extends BasicInfos {

    private String vendorType;

    private String description;

    private long rate;
}
