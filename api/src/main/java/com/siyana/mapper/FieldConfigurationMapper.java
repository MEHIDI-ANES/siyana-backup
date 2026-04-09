package com.siyana.mapper;

import com.siyana.dto.FieldConfigurationPatchDTO;
import com.siyana.model.FieldConfiguration;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface FieldConfigurationMapper {
    FieldConfiguration updateFieldConfiguration(@MappingTarget FieldConfiguration entity, FieldConfigurationPatchDTO dto);

    @Mappings({})
    FieldConfigurationPatchDTO toPatchDto(FieldConfiguration model);
}
