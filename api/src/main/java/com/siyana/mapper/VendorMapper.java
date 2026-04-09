package com.siyana.mapper;

import com.siyana.dto.VendorMiniDTO;
import com.siyana.dto.VendorPatchDTO;
import com.siyana.model.Vendor;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface VendorMapper {
    Vendor updateVendor(@MappingTarget Vendor entity, VendorPatchDTO dto);

    @Mappings({})
    VendorPatchDTO toPatchDto(Vendor model);

    VendorMiniDTO toMiniDto(Vendor model);
}
