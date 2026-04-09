package com.siyana.model;

import com.siyana.model.abstracts.CompanyAudit;
import com.siyana.model.enums.workflow.WFMainCondition;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OneToOne;
import jakarta.validation.constraints.NotNull;
import java.util.ArrayList;
import java.util.Collection;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Workflow extends CompanyAudit {
    @NotNull
    private String title;
    @NotNull
    private WFMainCondition mainCondition;
    @OneToMany(cascade = CascadeType.ALL)
    private Collection<WorkflowCondition> secondaryConditions = new ArrayList<>();
    @OneToOne(cascade = CascadeType.ALL)
    @NotNull
    private WorkflowAction action;

    private boolean enabled = true;
}


