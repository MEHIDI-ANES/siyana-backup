package com.siyana.mapper;

import com.siyana.dto.RolePatchDTO;
import com.siyana.dto.SuperAccountRelationDTO;
import com.siyana.model.Role;
import com.siyana.model.SuperAccountRelation;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface SuperAccountRelationMapper {

    @Mappings({
            @Mapping(source = "childUser.company.name", target = "childCompanyName"),
            @Mapping(source = "childUser.id", target = "childUserId"),
            @Mapping(source = "superUser.id", target = "superUserId"),
    })
    SuperAccountRelationDTO toDto(SuperAccountRelation model);
}
