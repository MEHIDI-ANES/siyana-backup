package com.siyana.mapper;

import com.siyana.dto.AssetMiniDTO;
import com.siyana.dto.AssetPatchDTO;
import com.siyana.dto.AssetShowDTO;
import com.siyana.dto.MeterShowDTO;
import com.siyana.model.Asset;
import com.siyana.model.Meter;
import com.siyana.model.Reading;
import com.siyana.service.AssetService;
import com.siyana.service.ReadingService;
import com.siyana.utils.AuditComparator;
import com.siyana.utils.Helper;
import org.mapstruct.*;

import java.util.Collection;
import java.util.Collections;
import java.util.Date;

@Mapper(componentModel = "spring", uses = {CustomerMapper.class, VendorMapper.class, UserMapper.class,
        TeamMapper.class, FileMapper.class, PartMapper.class, FileMapper.class})
public interface AssetMapper {
    Asset updateAsset(@MappingTarget Asset entity, AssetPatchDTO dto);

    @Mappings({})
    AssetPatchDTO toPatchDto(Asset model);

    AssetShowDTO toShowDto(Asset model, @Context AssetService assetService);

    @Mapping(target = "parentId", source = "parentAsset.id")
    @Mapping(target = "locationId", source = "location.id")
    AssetMiniDTO toMiniDto(Asset model);

    @AfterMapping
    default AssetShowDTO toShowDto(Asset model, @MappingTarget AssetShowDTO target,
                                   @Context AssetService assetService) {
        target.setHasChildren(assetService.hasChildren(model.getId()));
        return target;
    }
}
