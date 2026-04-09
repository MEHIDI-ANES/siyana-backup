package com.siyana.mapper;

import com.siyana.dto.ChecklistMiniDTO;
import com.siyana.model.Checklist;
import org.mapstruct.Mapper;

@Mapper(componentModel = "spring")
public interface ChecklistMapper {
    ChecklistMiniDTO toMiniDto(Checklist model);
}
