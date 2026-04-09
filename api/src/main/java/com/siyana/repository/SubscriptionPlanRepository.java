package com.siyana.repository;

import com.siyana.model.SubscriptionPlan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SubscriptionPlanRepository extends JpaRepository<com.siyana.model.SubscriptionPlan, Long> {
    boolean existsByCode(String code);

    Optional<SubscriptionPlan> findByCode(String code);
}
