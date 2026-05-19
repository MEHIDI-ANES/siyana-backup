package com.siyana.controller;

import com.siyana.dto.warehouse.StockCheckDTO;
import com.siyana.dto.warehouse.StockCheckResponseDTO;
import com.siyana.exception.CustomException;
import com.siyana.model.OwnUser;
import com.siyana.model.Part;
import com.siyana.model.enums.PermissionEntity;
import com.siyana.model.enums.RoleCode;
import com.siyana.service.PartService;
import com.siyana.service.UserService;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import jakarta.servlet.http.HttpServletRequest;
import java.util.ArrayList;
import java.util.List;

@RestController
@RequestMapping("/stock")
@Tag(name = "stock")
@RequiredArgsConstructor
public class StockController {

    private final PartService partService;
    private final UserService userService;

    @PostMapping("/check")
    @PreAuthorize("hasRole('ROLE_CLIENT')")
    public StockCheckResponseDTO checkStock(@RequestBody StockCheckDTO dto, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        if (user.getRole().getCode() != RoleCode.WAREHOUSE_MANAGER &&
                !user.getRole().getViewPermissions().contains(PermissionEntity.SETTINGS)) {
            throw new CustomException("Access denied", HttpStatus.FORBIDDEN);
        }

        List<StockCheckResponseDTO.MissingPartDTO> missingParts = new ArrayList<>();
        for (StockCheckDTO.StockItem item : dto.getItems()) {
            Part part = partService.findByIdAndCompany(item.getPartId(), user.getCompany().getId())
                    .orElseThrow(() -> new CustomException("Part not found: " + item.getPartId(), HttpStatus.NOT_FOUND));
            if (part.getQuantity() < item.getQuantityNeeded()) {
                StockCheckResponseDTO.MissingPartDTO missing = new StockCheckResponseDTO.MissingPartDTO();
                missing.setPartId(part.getId());
                missing.setPartName(part.getName());
                missing.setAvailable(part.getQuantity());
                missing.setNeeded(item.getQuantityNeeded());
                missingParts.add(missing);
            }
        }

        StockCheckResponseDTO response = new StockCheckResponseDTO();
        response.setSufficient(missingParts.isEmpty());
        response.setMissingParts(missingParts);
        return response;
    }
}
