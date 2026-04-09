package com.siyana.mapper;

import com.siyana.dto.CategoryPatchDTO;
import com.siyana.dto.CategoryPostDTO;
import com.siyana.model.CostCategory;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface CostCategoryMapper {
    CostCategory updateCostCategory(@MappingTarget CostCategory entity, CategoryPatchDTO dto);

    @Mappings({})
    CategoryPatchDTO toPatchDto(CostCategory model);

    @Mappings({})
    CostCategory toModel(CategoryPostDTO model);
}
