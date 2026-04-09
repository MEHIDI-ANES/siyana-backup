package com.siyana.repository;

import com.siyana.model.TaskBase;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TaskBaseRepository extends JpaRepository<TaskBase, Long> {
}
