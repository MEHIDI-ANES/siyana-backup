package com.siyana.mapper;

import com.siyana.dto.CategoryMiniDTO;
import com.siyana.dto.CategoryPatchDTO;
import com.siyana.model.PurchaseOrderCategory;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface PurchaseOrderCategoryMapper {
    PurchaseOrderCategory updatePurchaseOrderCategory(@MappingTarget PurchaseOrderCategory entity,
                                                      CategoryPatchDTO dto);

    @Mappings({})
    CategoryPatchDTO toPatchDto(PurchaseOrderCategory model);

    CategoryMiniDTO toMiniDto(PurchaseOrderCategory model);
}
