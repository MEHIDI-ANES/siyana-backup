package com.siyana.mapper;

import com.siyana.dto.TeamMiniDTO;
import com.siyana.dto.TeamPatchDTO;
import com.siyana.dto.TeamShowDTO;
import com.siyana.model.Team;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring", uses = {UserMapper.class})
public interface TeamMapper {
    Team updateTeam(@MappingTarget Team entity, TeamPatchDTO dto);

    @Mappings({})
    TeamPatchDTO toPatchDto(Team model);

    TeamMiniDTO toMiniDto(Team model);

    TeamShowDTO toShowDto(Team model);
}
