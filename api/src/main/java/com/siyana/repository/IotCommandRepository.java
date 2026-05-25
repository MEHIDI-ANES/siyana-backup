package com.siyana.repository;

import com.siyana.model.IotCommand;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface IotCommandRepository extends JpaRepository<IotCommand, Long> {

    Optional<IotCommand> findFirstByDeviceIdAndProcessedFalseOrderByCreatedAtDesc(String deviceId);
}
