package com.siyana.dto;

import com.siyana.model.Asset;
import com.siyana.model.Meter;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.TaskType;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;
import java.util.Collection;
import java.util.List;

@Data
@NoArgsConstructor
public class TaskBaseDTO {
    @NotNull
    private String label;

    private TaskType taskType = TaskType.SUBTASK;

    private OwnUser user;

    private Asset asset;

    private Meter meter;

    private List<String> options;
}

