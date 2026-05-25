package com.siyana.service;

import com.siyana.dto.iot.IotDataRequest;
import com.siyana.exception.CustomException;
import com.siyana.model.*;
import com.siyana.model.enums.IotDeviceStatus;
import com.siyana.model.enums.MaintenanceType;
import com.siyana.model.enums.Priority;
import com.siyana.model.enums.Status;
import com.siyana.repository.CompanyRepository;
import com.siyana.repository.IotCommandRepository;
import com.siyana.repository.IotDeviceRepository;
import com.siyana.repository.WorkOrderRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class IotService {

    private static final long ALARM_THRESHOLD_MS = 10_000L;
    private static final long WO_COOLDOWN_MS = 600_000L; // 10 minutes between WOs for same device

    private final IotDeviceRepository iotDeviceRepository;
    private final IotCommandRepository iotCommandRepository;
    private final WorkOrderRepository workOrderRepository;
    private final CompanyRepository companyRepository;

    @Transactional
    public IotDevice processData(IotDataRequest request, Long companyId) {
        IotDevice device = iotDeviceRepository.findByDeviceId(request.getDeviceId())
                .orElseGet(() -> {
                    IotDevice d = new IotDevice();
                    d.setDeviceId(request.getDeviceId());
                    d.setName(request.getMachineName() != null ? request.getMachineName() : request.getDeviceId());
                    d.setCreatedAt(new Date());
                    return d;
                });

        // Link to company when provided and not already set
        if (companyId != null && device.getCompany() == null) {
            companyRepository.findById(companyId).ifPresent(device::setCompany);
        }

        if (request.getMachineName() != null) {
            device.setMachineName(request.getMachineName());
        }

        double temperature = request.getTemperature() != null ? request.getTemperature() : 0.0;
        double rpm = request.getRpm() != null ? request.getRpm() : 0.0;

        device.setLastTemperature(temperature);
        device.setLastRpm(rpm);
        device.setLastUpdate(new Date());

        boolean isAlarmCondition = temperature > 35.0 || rpm == 0.0;

        if (isAlarmCondition) {
            if (device.getAlarmStartTime() == null) {
                device.setAlarmStartTime(new Date());
            }
            long alarmDurationMs = new Date().getTime() - device.getAlarmStartTime().getTime();
            if (alarmDurationMs >= ALARM_THRESHOLD_MS) {
                device.setStatus(IotDeviceStatus.ALARM);
                maybeCreateAlarmWorkOrder(device, temperature, rpm);
            } else {
                device.setStatus(rpm == 0.0 ? IotDeviceStatus.STOPPED : IotDeviceStatus.RUNNING);
            }
        } else {
            device.setAlarmStartTime(null);
            device.setStatus(IotDeviceStatus.RUNNING);
        }

        try {
            return iotDeviceRepository.save(device);
        } catch (Exception e) {
            log.error("Failed to save IoT data for device {}: {}", request.getDeviceId(), e.getMessage(), e);
            throw e;
        }
    }

    private void maybeCreateAlarmWorkOrder(IotDevice device, double temperature, double rpm) {
        if (device.getCompany() == null) return;
        boolean cooldownExpired = device.getLastAlarmWorkOrderTime() == null
                || new Date().getTime() - device.getLastAlarmWorkOrderTime().getTime() > WO_COOLDOWN_MS;
        if (!cooldownExpired) return;

        String reason = temperature > 35.0
                ? String.format("Temperature alarm: %.1f°C (threshold: 35°C)", temperature)
                : String.format("RPM alarm: machine stopped (RPM=%.0f)", rpm);

        WorkOrder wo = new WorkOrder();
        wo.setTitle("IoT Alert — " + device.getMachineName());
        wo.setDescription(reason + "\nDevice: " + device.getDeviceId());
        wo.setPriority(Priority.HIGH);
        wo.setMaintenanceType(MaintenanceType.CORRECTIVE);
        wo.setStatus(Status.OPEN);
        wo.setCompany(device.getCompany());

        workOrderRepository.save(wo);
        device.setLastAlarmWorkOrderTime(new Date());
    }

    public List<IotDevice> getDevicesByCompany(Long companyId) {
        return iotDeviceRepository.findByCompany_Id(companyId);
    }

    @Transactional
    public IotDevice registerDevice(String deviceId, String name, String machineName, Company company) {
        IotDevice device = iotDeviceRepository.findByDeviceId(deviceId).orElseGet(() -> {
            IotDevice d = new IotDevice();
            d.setDeviceId(deviceId);
            d.setStatus(IotDeviceStatus.OFFLINE);
            d.setCreatedAt(new Date());
            return d;
        });
        device.setName(name);
        device.setMachineName(machineName);
        device.setCompany(company);
        return iotDeviceRepository.save(device);
    }

    @Transactional
    public IotCommand sendCommand(Long deviceId, String command, Long companyId) {
        IotDevice device = iotDeviceRepository.findById(deviceId)
                .orElseThrow(() -> new CustomException("Device not found", HttpStatus.NOT_FOUND));
        if (!device.getCompanyId().equals(companyId)) {
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        }
        IotCommand cmd = new IotCommand();
        cmd.setDeviceId(device.getDeviceId());
        cmd.setCommand(command);
        return iotCommandRepository.save(cmd);
    }

    @Transactional
    public Map<String, String> getPendingCommand(String deviceId) {
        Optional<IotCommand> cmd = iotCommandRepository
                .findFirstByDeviceIdAndProcessedFalseOrderByCreatedAtDesc(deviceId);
        if (cmd.isPresent()) {
            IotCommand command = cmd.get();
            command.setProcessed(true);
            iotCommandRepository.save(command);

            // Update device status
            iotDeviceRepository.findByDeviceId(deviceId).ifPresent(device -> {
                device.setStatus("STOP".equals(command.getCommand())
                        ? IotDeviceStatus.STOPPED : IotDeviceStatus.RUNNING);
                iotDeviceRepository.save(device);
            });

            return Map.of("command", command.getCommand());
        }
        return Map.of("command", "NONE");
    }

    public Optional<IotDevice> findById(Long id) {
        return iotDeviceRepository.findById(id);
    }

    @Scheduled(fixedDelay = 10000)
    public void checkOfflineDevices() {
        Instant threshold = Instant.now().minus(10, ChronoUnit.SECONDS);
        List<IotDevice> devices = iotDeviceRepository.findAll();
        for (IotDevice device : devices) {
            boolean stale = device.getLastUpdate() == null
                    || device.getLastUpdate().toInstant().isBefore(threshold);
            if (stale && device.getStatus() != IotDeviceStatus.OFFLINE) {
                device.setStatus(IotDeviceStatus.OFFLINE);
                iotDeviceRepository.save(device);
                log.warn("Device {} marked as OFFLINE", device.getDeviceId());
            }
        }
    }
}
