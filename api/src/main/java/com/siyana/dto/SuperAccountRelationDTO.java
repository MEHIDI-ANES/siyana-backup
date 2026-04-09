package com.siyana.dto;

import com.siyana.model.File;
import lombok.Data;

@Data
public class SuperAccountRelationDTO {
    private String childCompanyName;
    private Long childUserId;
    private Long superUserId;
}
