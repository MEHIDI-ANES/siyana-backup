package com.siyana.dto.requestPortal;

import com.siyana.dto.AuditShowDTO;
import lombok.Data;

@Data
public class RequestPortalMiniDTO extends AuditShowDTO {
    private String title;
    private String uuid;
}