package com.siyana.mapper;

import com.siyana.dto.SubscriptionPatchDTO;
import com.siyana.model.Subscription;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface SubscriptionMapper {
    Subscription updateSubscription(@MappingTarget Subscription entity, SubscriptionPatchDTO dto);

    @Mappings({})
    SubscriptionPatchDTO toPatchDto(Subscription model);
}
