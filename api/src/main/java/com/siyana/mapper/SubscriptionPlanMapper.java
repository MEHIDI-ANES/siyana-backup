package com.siyana.mapper;

import com.siyana.dto.SubscriptionPlanPatchDTO;
import com.siyana.model.SubscriptionPlan;
import org.mapstruct.Mapper;
import org.mapstruct.MappingTarget;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring")
public interface SubscriptionPlanMapper {
    SubscriptionPlan updateSubscriptionPlan(@MappingTarget SubscriptionPlan entity, SubscriptionPlanPatchDTO dto);

    @Mappings({})
    SubscriptionPlanPatchDTO toPatchDto(SubscriptionPlan model);
}
