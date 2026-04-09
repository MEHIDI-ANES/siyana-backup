package com.siyana.mapper;

import com.siyana.dto.WorkOrderBaseMiniDTO;
import com.siyana.dto.workOrder.WorkOrderMiniDTO;
import com.siyana.dto.workOrder.WorkOrderPatchDTO;
import com.siyana.dto.workOrder.WorkOrderShowDTO;
import com.siyana.dto.workOrder.WorkOrderPostDTO;
import com.siyana.model.WorkOrder;
import org.mapstruct.*;

@Mapper(componentModel = "spring", uses = {PartMapper.class, FileMapper.class, LocationMapper.class
        , TeamMapper.class, UserMapper.class,
        CustomerMapper.class, AssetMapper.class})
public interface WorkOrderMapper {
    WorkOrder updateWorkOrder(@MappingTarget WorkOrder entity, WorkOrderPatchDTO dto);

    @Mappings({})
    WorkOrderPatchDTO toPatchDto(WorkOrder model);

    @Mappings({
            @Mapping(source = "parentRequest.audioDescription", target = "audioDescription")
    })
    WorkOrderShowDTO toShowDto(WorkOrder model);

    WorkOrderMiniDTO toMiniDto(WorkOrder model);

    WorkOrderBaseMiniDTO toBaseMiniDto(WorkOrder model);

    WorkOrder fromPostDto(WorkOrderPostDTO workOrderPostDTO);

}
