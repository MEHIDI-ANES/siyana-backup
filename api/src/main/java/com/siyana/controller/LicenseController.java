package com.siyana.controller;

import com.siyana.dto.FloorPlanPatchDTO;
import com.siyana.dto.FloorPlanShowDTO;
import com.siyana.dto.SuccessResponse;
import com.siyana.dto.license.LicensingState;
import com.siyana.exception.CustomException;
import com.siyana.mapper.FloorPlanMapper;
import com.siyana.model.FloorPlan;
import com.siyana.model.Location;
import com.siyana.model.OwnUser;
import com.siyana.service.FloorPlanService;
import com.siyana.service.LicenseService;
import com.siyana.service.LocationService;
import com.siyana.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

import java.util.Collection;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/license")
@RequiredArgsConstructor
public class LicenseController {

    private final LicenseService licenseService;

    @GetMapping("/state")
    public LicensingState getValidity(HttpServletRequest req) {
        return licenseService.getLicensingState();
    }
}


