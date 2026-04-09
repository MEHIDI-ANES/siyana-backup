package com.siyana.mapper;

import com.siyana.dto.WorkOrderHistoryShowDTO;
import com.siyana.model.WorkOrderHistory;
import org.mapstruct.Mapper;
import org.mapstruct.Mappings;

@Mapper(componentModel = "spring", uses = {UserMapper.class})
public interface WorkOrderHistoryMapper {
    @Mappings({})
    WorkOrderHistoryShowDTO toShowDto(WorkOrderHistory model);
}
