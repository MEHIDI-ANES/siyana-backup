package com.siyana.mapper;

import com.siyana.dto.UiConfigurationPatchDTO;
import com.siyana.model.UiConfiguration;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface UiConfigurationMapper {
    UiConfiguration updateUiConfiguration(@MappingTarget UiConfiguration entity, UiConfigurationPatchDTO dto);
}
