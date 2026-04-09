package com.siyana.mapper;

import com.siyana.dto.AssetDowntimePatchDTO;
import com.siyana.model.AssetDowntime;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface AssetDowntimeMapper {
    AssetDowntime updateAssetDowntime(@MappingTarget AssetDowntime entity, AssetDowntimePatchDTO dto);

    @Mappings({})
    AssetDowntimePatchDTO toPatchDto(AssetDowntime model);
}
