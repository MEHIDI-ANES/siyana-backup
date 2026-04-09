package com.siyana.mapper;

import com.siyana.dto.CurrencyPatchDTO;
import com.siyana.model.Currency;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface CurrencyMapper {
    Currency updateCurrency(@MappingTarget Currency entity, CurrencyPatchDTO dto);

    @Mappings({})
    CurrencyPatchDTO toPatchDto(Currency model);
}
