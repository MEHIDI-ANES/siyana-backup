package com.siyana.controller;

import com.siyana.dto.interventionReport.InterventionReportPostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.InterventionReport;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.PermissionEntity;
import com.siyana.service.InterventionReportService;
import com.siyana.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.transaction.Transactional;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/intervention-reports")
@Tag(name = "interventionReport")
@RequiredArgsConstructor
@Transactional
public class InterventionReportController {

    private final InterventionReportService interventionReportService;
    private final UserService userService;

    @PostMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public InterventionReport create(@Valid @RequestBody InterventionReportPostDTO dto,
                                     HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getViewPermissions().contains(PermissionEntity.WORK_ORDERS)) {
            return interventionReportService.create(dto, user);
        } else throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
    }

    @GetMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<InterventionReport> getAll(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getViewPermissions().contains(PermissionEntity.SETTINGS)) {
            return interventionReportService.findByCompany(user.getCompany().getId());
        } else throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<InterventionReport> getMine(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getViewPermissions().contains(PermissionEntity.WORK_ORDERS)) {
            return interventionReportService.findByTechnician(user.getId());
        } else throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public InterventionReport getById(@PathVariable("id") Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        Optional<InterventionReport> optional = interventionReportService.findById(id);
        if (optional.isEmpty()) throw new CustomException("Not found", HttpStatus.NOT_FOUND);
        InterventionReport report = optional.get();
        boolean isAdmin = user.getRole().getViewPermissions().contains(PermissionEntity.SETTINGS);
        boolean isOwner = report.getTechnician() != null && report.getTechnician().getId().equals(user.getId());
        if (isAdmin || isOwner) {
            return report;
        } else throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
    }
}
