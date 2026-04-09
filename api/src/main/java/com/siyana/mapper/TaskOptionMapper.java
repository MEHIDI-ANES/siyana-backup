package com.siyana.mapper;

import com.siyana.dto.TaskOptionPatchDTO;
import com.siyana.dto.TaskOptionShowDTO;
import com.siyana.model.TaskOption;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface TaskOptionMapper {
    TaskOption updateTaskOption(@MappingTarget TaskOption entity, TaskOptionPatchDTO dto);

    @Mappings({})
    TaskOptionPatchDTO toPatchDto(TaskOption model);

    TaskOptionShowDTO toShowDto(TaskOption model);
}
