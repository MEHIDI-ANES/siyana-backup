package com.siyana.mapper;

import com.siyana.dto.PartMiniDTO;
import com.siyana.dto.PartPatchDTO;
import com.siyana.dto.PartShowDTO;
import com.siyana.dto.FileShowDTO;
import com.siyana.model.Part;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring", uses = {CustomerMapper.class, VendorMapper.class, UserMapper.class, TeamMapper.class, FileMapper.class})
public interface PartMapper {
    Part updatePart(@MappingTarget Part entity, PartPatchDTO dto);

    @Mappings({})
    PartPatchDTO toPatchDto(Part model);

    @Mappings({})
    PartMiniDTO toMiniDto(Part model);

    PartShowDTO toShowDto(Part model);
}
