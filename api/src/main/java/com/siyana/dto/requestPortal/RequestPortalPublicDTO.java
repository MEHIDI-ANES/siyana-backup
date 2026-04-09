package com.siyana.dto.requestPortal;

import com.siyana.dto.AuditShowDTO;
import com.siyana.model.RequestPortalField;
import com.siyana.model.enums.Language;
import lombok.Data;

import java.util.List;

@Data
public class RequestPortalPublicDTO extends AuditShowDTO {
    private String title;
    private String welcomeMessage;
    private List<RequestPortalField> fields;
    private String uuid;
    private Long companyId;
    private String companyName;
    private String companyLogo;
    private Language companyLanguage;
}
