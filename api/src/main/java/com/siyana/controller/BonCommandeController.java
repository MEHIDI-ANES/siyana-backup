package com.siyana.controller;

import com.siyana.dto.warehouse.BonCommandePostDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.BonCommande;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.PermissionEntity;
import com.siyana.model.enums.RoleCode;
import com.siyana.service.BonCommandeService;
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
@RequestMapping("/bonCommande")
@Tag(name = "bonCommande")
@RequiredArgsConstructor
@Transactional
public class BonCommandeController {

    private final BonCommandeService bonCommandeService;
    private final UserService userService;

    @PostMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BonCommande create(@Valid @RequestBody BonCommandePostDTO dto, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user)) throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bonCommandeService.create(dto, user);
    }

    @GetMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public List<BonCommande> getAll(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bonCommandeService.findByCompany(user.getCompany().getId());
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BonCommande getById(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isWarehouseManager(user) && !isAdmin(user))
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bonCommandeService.findById(id)
                .orElseThrow(() -> new CustomException("BonCommande not found", HttpStatus.NOT_FOUND));
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BonCommande approve(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isAdmin(user)) throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bonCommandeService.approve(id, user);
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public BonCommande reject(@PathVariable Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (!isAdmin(user)) throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        return bonCommandeService.reject(id, user);
    }

    private boolean isWarehouseManager(OwnUser user) {
        return user.getRole().getCode() == RoleCode.WAREHOUSE_MANAGER;
    }

    private boolean isAdmin(OwnUser user) {
        return user.getRole().getViewPermissions().contains(PermissionEntity.SETTINGS);
    }
}
