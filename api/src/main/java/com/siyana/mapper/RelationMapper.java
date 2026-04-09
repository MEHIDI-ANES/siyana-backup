package com.siyana.mapper;

import com.siyana.dto.RelationPatchDTO;
import com.siyana.dto.RelationPostDTO;
import com.siyana.model.Relation;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface RelationMapper {
    Relation updateRelation(@MappingTarget Relation entity, RelationPatchDTO dto);

    @Mappings({})
    RelationPatchDTO toPatchDto(RelationPostDTO model);
}
