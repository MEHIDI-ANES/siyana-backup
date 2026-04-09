package com.siyana.mapper;

import com.siyana.dto.CategoryPatchDTO;
import com.siyana.model.PartCategory;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface PartCategoryMapper {
    PartCategory updatePartCategory(@MappingTarget PartCategory entity, CategoryPatchDTO dto);

    @Mappings({})
    CategoryPatchDTO toPatchDto(PartCategory model);
}
