package com.siyana.controller;

import com.siyana.dto.warehouse.BSMPostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.BSM;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.PermissionEntity;
import com.siyana.model.enums.RoleCode;
import com.siyana.service.BSMService;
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
import java.util.stream.Collectors;

@RestController
@RequestMapping("/bsm")
@Tag(name = "bsm")
@RequiredArgsConstructor
@Transactional
public class BSMController {

    private final BSMService bsmService;
    private final UserService userService;

    @PostMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BSM create(@Valid @RequestBody BSMPostDTO dto, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user)) throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsmService.create(dto, user);
    }

    @GetMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<BSM> getAll(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsmService.findByCompany(user.getCompany().getId());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BSM getById(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        BSM bsm = bsmService.findById(id)
                .orElseThrow(() -> new CustomException("BSM not found", HttpStatus.NOT_FOUND));
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsm;
    }

    @PostMapping("/from-work-order/{workOrderId}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BSM createFromWorkOrder(@PathVariable Long workOrderId, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user)) throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsmService.createFromWorkOrder(workOrderId, user);
    }

    @GetMapping("/work-order/{workOrderId}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<BSM> getByWorkOrder(@PathVariable Long workOrderId, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsmService.findByCompany(user.getCompany().getId()).stream()
                .filter(b -> b.getWorkOrder() != null && b.getWorkOrder().getId().equals(workOrderId))
                .collect(Collectors.toList());
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BSM approve(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsmService.approve(id, user);
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BSM reject(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bsmService.reject(id, user);
    }

    private boolean isWarehouseManager(OwnUser user) {
        return user.getRole().getCode() == RoleCode.WAREHOUSE_MANAGER;
    }

    private boolean isAdmin(OwnUser user) {
        return user.getRole().getViewPermissions().contains(PermissionEntity.SETTINGS);
    }
}
