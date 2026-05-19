package com.siyana.controller;

import com.siyana.dto.warehouse.BEMPostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.BEM;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.PermissionEntity;
import com.siyana.model.enums.RoleCode;
import com.siyana.service.BEMService;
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

@RestController
@RequestMapping("/bem")
@Tag(name = "bem")
@RequiredArgsConstructor
@Transactional
public class BEMController {

    private final BEMService bemService;
    private final UserService userService;

    @PostMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BEM create(@Valid @RequestBody BEMPostDTO dto, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user)) throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bemService.create(dto, user);
    }

    @GetMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<BEM> getAll(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bemService.findByCompany(user.getCompany().getId());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BEM getById(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bemService.findById(id)
                .orElseThrow(() -> new CustomException("BEM not found", HttpStatus.NOT_FOUND));
    }

    private boolean isWarehouseManager(OwnUser user) {
        return user.getRole().getCode() == RoleCode.WAREHOUSE_MANAGER;
    }

    private boolean isAdmin(OwnUser user) {
        return user.getRole().getViewPermissions().contains(PermissionEntity.SETTINGS);
    }
}
