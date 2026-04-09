package com.siyana.mapper;

import com.siyana.dto.CompanyPatchDTO;
import com.siyana.dto.CompanyShowDTO;
import com.siyana.model.Company;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring", uses = {FileMapper.class})
public interface CompanyMapper {
    Company updateCompany(@MappingTarget Company entity, CompanyPatchDTO dto);

    @Mappings({})
    CompanyPatchDTO toPatchDto(Company model);

    CompanyShowDTO toShowDto(Company model);


}
