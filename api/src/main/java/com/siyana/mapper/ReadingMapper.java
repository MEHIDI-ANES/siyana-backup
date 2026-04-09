package com.siyana.mapper;

import com.siyana.dto.ReadingPatchDTO;
import com.siyana.model.Reading;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface ReadingMapper {
    Reading updateReading(@MappingTarget Reading entity, ReadingPatchDTO dto);

    @Mappings({})
    ReadingPatchDTO toPatchDto(Reading model);
}
