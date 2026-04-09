package com.siyana.dto;

import com.siyana.model.enums.FieldType;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
public class FieldConfigurationPatchDTO {
    private FieldType fieldType;

}
