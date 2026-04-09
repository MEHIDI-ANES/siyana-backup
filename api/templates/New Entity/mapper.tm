package com.siyana.mapper;

import com.siyana.dto.{name}[-c].{name}[-C]PatchDTO;
import com.siyana.dto.{name}[-c].{name}[-C]PostDTO;
import com.siyana.dto.{name}[-c].{name}[-C]ShowDTO;
import com.siyana.model.{name}[-C];
import jakarta.validation.Valid;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface {name}[-C]Mapper {
    {name}[-C] update{name}[-C](@MappingTarget {name}[-C] entity,
                                                        {name}[-C]PatchDTO dto);

    {name}[-C] fromPostDto(@Valid {name}[-C]PostDTO dto);

    {name}[-C]ShowDTO toShowDto(@Valid {name}[-C] model);
}
