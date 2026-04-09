package com.siyana.mapper;

import com.siyana.dto.PurchaseOrderPatchDTO;
import com.siyana.dto.PurchaseOrderShowDTO;
import com.siyana.model.PurchaseOrder;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface PurchaseOrderMapper {
    PurchaseOrder updatePurchaseOrder(@MappingTarget PurchaseOrder entity, PurchaseOrderPatchDTO dto);

    @Mappings({})
    PurchaseOrderPatchDTO toPatchDto(PurchaseOrder model);

    PurchaseOrderShowDTO toShowDto(PurchaseOrder model);
}
