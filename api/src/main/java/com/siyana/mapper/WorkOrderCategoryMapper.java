package com.siyana.mapper;

import com.siyana.dto.CategoryMiniDTO;
import com.siyana.dto.CategoryPatchDTO;
import com.siyana.model.WorkOrderCategory;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface WorkOrderCategoryMapper {
    WorkOrderCategory updateWorkOrderCategory(@MappingTarget WorkOrderCategory entity, CategoryPatchDTO dto);

    @Mappings({})
    CategoryPatchDTO toPatchDto(WorkOrderCategory model);

    CategoryMiniDTO toMiniDto(WorkOrderCategory model);
}
