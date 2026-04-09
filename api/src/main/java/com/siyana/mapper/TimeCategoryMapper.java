package com.siyana.mapper;

import com.siyana.dto.CategoryPatchDTO;
import com.siyana.model.TimeCategory;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface TimeCategoryMapper {
    TimeCategory updateTimeCategory(@MappingTarget TimeCategory entity, CategoryPatchDTO dto);

    @Mappings({})
    CategoryPatchDTO toPatchDto(TimeCategory model);
}
