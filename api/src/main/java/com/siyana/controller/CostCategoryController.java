package com.siyana.controller;

import com.siyana.dto.CategoryPatchDTO;
import com.siyana.dto.CategoryPostDTO;
import com.siyana.dto.SuccessResponse;
import com.siyana.exception.CustomException;
import com.siyana.mapper.CostCategoryMapper;
import com.siyana.model.CompanySettings;
import com.siyana.model.CostCategory;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.PermissionEntity;
import com.siyana.model.enums.RoleType;
import com.siyana.service.CostCategoryService;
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

@RestController
@RequestMapping("/cost-categories")
@Tag(name = "costCategory")
@RequiredArgsConstructor
public class CostCategoryController {

    private final CostCategoryService costCategoryService;
    private final UserService userService;
    private final CostCategoryMapper costCategoryMapper;

    @GetMapping("")
    @PreAuthorize("permitAll()")

    public Collection<CostCategory> getAll(HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getRoleType().equals(RoleType.ROLE_CLIENT)) {
            if (user.getRole().getViewPermissions().contains(PermissionEntity.CATEGORIES)) {
                CompanySettings companySettings = user.getCompany().getCompanySettings();
                return costCategoryService.findByCompanySettings(companySettings.getId());
            } else throw new CustomException("Access Denied", HttpStatus.FORBIDDEN);
        } else return costCategoryService.getAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("permitAll()")

    public CostCategory getById(@PathVariable("id") Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getViewPermissions().contains(PermissionEntity.CATEGORIES)) {
            Optional<CostCategory> costCategoryOptional = costCategoryService.findById(id);
            if (costCategoryOptional.isPresent()) {
                CostCategory costCategory = costCategoryOptional.get();
                return costCategoryService.findById(id).get();
            } else throw new CustomException("Not found", HttpStatus.NOT_FOUND);
        } else throw new CustomException("Access Denied", HttpStatus.FORBIDDEN);

    }

    @PostMapping("")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    CostCategory create(@Valid @RequestBody CostCategory costCategoryReq,
                        HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getCreatePermissions().contains(PermissionEntity.CATEGORIES)) {
            return costCategoryService.create(costCategoryReq);
        } else throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")

    public CostCategory patch(@Valid @RequestBody CategoryPatchDTO costCategory, @PathVariable("id") Long id,
                              HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getCreatePermissions().contains(PermissionEntity.CATEGORIES)) {
            if (costCategoryService.findById(id).isPresent()) {
                CostCategory savedCostCategory = costCategoryService.findById(id).get();
                if (user.getRole().getCreatePermissions().contains(PermissionEntity.CATEGORIES) &&
                        user.getRole().belongsOnlyToCompany(savedCostCategory.getCompanySettings().getCompany())) {
                    return costCategoryService.update(id, costCategory);
                } else throw new CustomException("Forbidden", HttpStatus.FORBIDDEN);
            } else throw new CustomException("CostCategory not found", HttpStatus.NOT_FOUND);
        } else throw new CustomException("Access denied", HttpStatus.FORBIDDEN);

    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_CLIENT')")

    public ResponseEntity<SuccessResponse> delete(@PathVariable("id") Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);

        Optional<CostCategory> optionalCostCategory = costCategoryService.findById(id);
        if (optionalCostCategory.isPresent()) {
            if (user.getCompany().getCompanySettings().getId().equals(optionalCostCategory.get().getCompanySettings().getId())
                    &&
                    (optionalCostCategory.get().getCreatedBy() == null || optionalCostCategory.get().getCreatedBy().equals(user.getId()) || user.getRole().getDeleteOtherPermissions().contains(PermissionEntity.CATEGORIES))) {
                costCategoryService.delete(id);
                return new ResponseEntity<>(new SuccessResponse(true, "Deleted successfully"),
                        HttpStatus.OK);
            } else throw new CustomException("Forbidden", HttpStatus.FORBIDDEN);
        } else throw new CustomException("CostCategory not found", HttpStatus.NOT_FOUND);
    }
}


