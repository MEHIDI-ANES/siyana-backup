package com.siyana.dto;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.siyana.model.*;
import com.siyana.model.enums.FileType;
import lombok.Data;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotNull;
import java.util.ArrayList;
import java.util.List;

@Data
public class FileShowDTO extends AuditShowDTO {
    private String name;

    private String url;

    private FileType type = FileType.OTHER;

    private boolean hidden = false;

}


