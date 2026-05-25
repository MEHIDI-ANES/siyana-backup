package com.siyana.repository;

import com.siyana.model.IotDevice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface IotDeviceRepository extends JpaRepository<IotDevice, Long> {

    Optional<IotDevice> findByDeviceId(String deviceId);

    List<IotDevice> findByCompany_Id(Long companyId);
}
