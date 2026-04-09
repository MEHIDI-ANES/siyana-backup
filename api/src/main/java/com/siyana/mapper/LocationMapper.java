package com.siyana.mapper;

import com.siyana.dto.AssetShowDTO;
import com.siyana.dto.FileShowDTO;
import com.siyana.dto.LocationMiniDTO;
import com.siyana.dto.LocationPatchDTO;
import com.siyana.dto.LocationShowDTO;
import com.siyana.model.Asset;
import com.siyana.model.Location;
import com.siyana.service.AssetService;
import com.siyana.service.LocationService;
import org.mapstruct.*;

@Mapper(componentModel = "spring", uses = {CustomerMapper.class, VendorMapper.class, UserMapper.class,
        TeamMapper.class, FileMapper.class})
public interface LocationMapper {
    Location updateLocation(@MappingTarget Location entity, LocationPatchDTO dto);

    @Mappings({})
    LocationPatchDTO toPatchDto(Location model);

    LocationShowDTO toShowDto(Location model, @Context LocationService locationService);

    @Mapping(source = "parentLocation.id", target = "parentId")
    LocationMiniDTO toMiniDto(Location model);

    @AfterMapping
    default LocationShowDTO toShowDto(Location model, @MappingTarget LocationShowDTO target,
                                      @Context LocationService locationService) {
        target.setHasChildren(locationService.hasChildren(model.getId()));
        return target;
    }
}
