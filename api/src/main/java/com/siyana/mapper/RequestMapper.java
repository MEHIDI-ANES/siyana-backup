package com.siyana.mapper;

import com.siyana.dto.RequestPatchDTO;
import com.siyana.dto.RequestShowDTO;
import com.siyana.model.Request;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring", uses = {FileMapper.class})
public interface RequestMapper {
    Request updateRequest(@MappingTarget Request entity, RequestPatchDTO dto);

    @Mappings({})
    RequestPatchDTO toPatchDto(Request model);

    RequestShowDTO toShowDto(Request model);
}
