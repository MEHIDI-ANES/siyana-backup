package com.siyana.mapper;

import com.siyana.dto.MultiPartsMiniDTO;
import com.siyana.dto.MultiPartsPatchDTO;
import com.siyana.dto.MultiPartsShowDTO;
import com.siyana.model.MultiParts;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring", uses = {PartMapper.class})
public interface MultiPartsMapper {
    MultiParts updateMultiParts(@MappingTarget MultiParts entity, MultiPartsPatchDTO dto);

    @Mappings({})
    MultiPartsPatchDTO toPatchDto(MultiParts model);

    MultiPartsShowDTO toShowDto(MultiParts model);

    MultiPartsMiniDTO toMiniDto(MultiParts multiParts);
}
