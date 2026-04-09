package com.siyana.repository;

import com.siyana.model.WorkflowCondition;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;

public interface WorkflowConditionRepository extends JpaRepository<WorkflowCondition, Long> {
    Collection<WorkflowCondition> findByCompany_Id(Long id);
}
