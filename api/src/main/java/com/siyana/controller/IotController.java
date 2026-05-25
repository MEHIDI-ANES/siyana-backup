package com.siyana.controller;

import com.siyana.dto.iot.IotCommandRequest;
import com.siyana.dto.iot.IotDataRequest;
import com.siyana.exception.CustomException;
import com.siyana.model.IotCommand;
import com.siyana.model.IotDevice;
import com.siyana.model.OwnUser;
import com.siyana.service.IotService;
import com.siyana.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/iot")
@Tag(name = "iot")
@RequiredArgsConstructor
public class IotController {

    private final IotService iotService;
    private final UserService userService;

    /** Called by Python receiver — no auth required, but uses companyId from token when present */
    @PostMapping("/data")
    public IotDevice receiveData(@Valid @RequestBody IotDataRequest request, HttpServletRequest req) {
        Long companyId = null;
        try {
            OwnUser user = userService.whoami(req);
            if (user.getCompany() != null) {
                companyId = user.getCompany().getId();
            }
        } catch (Exception ignored) {}
        return iotService.processData(request, companyId);
    }

    /** Polled by Python receiver / ESP32 — no auth required */
    @GetMapping("/command/{deviceId}")
    public Map<String, String> getPendingCommand(@PathVariable String deviceId) {
        return iotService.getPendingCommand(deviceId);
    }

    /** Frontend: list all devices for current company */
    @GetMapping("/devices")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<IotDevice> getDevices(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        return iotService.getDevicesByCompany(user.getCompany().getId());
    }

    /** Frontend: register a new IoT device */
    @PostMapping("/devices")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public IotDevice registerDevice(@RequestBody Map<String, String> body, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        String deviceId = body.get("deviceId");
        String name = body.getOrDefault("name", deviceId);
        String machineName = body.getOrDefault("machineName", deviceId);
        if (deviceId == null || deviceId.isBlank()) {
            throw new CustomException("deviceId is required", HttpStatus.BAD_REQUEST);
        }
        return iotService.registerDevice(deviceId, name, machineName, user.getCompany());
    }

    /** Frontend: send START or STOP command to a device */
    @PostMapping("/devices/{id}/command")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public IotCommand sendCommand(@PathVariable Long id, @Valid @RequestBody IotCommandRequest request,
                                  HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        return iotService.sendCommand(id, request.getCommand(), user.getCompany().getId());
    }
}
