package com.siyana.controller;

import com.siyana.dto.CurrencyPatchDTO;
import com.siyana.dto.SuccessResponse;
import com.siyana.exception.CustomException;
import com.siyana.model.Currency;
import com.siyana.model.OwnUser;
import com.siyana.model.enums.RoleType;
import com.siyana.service.CurrencyService;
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
@RequestMapping("/currencies")
@Tag(name = "currency")
@RequiredArgsConstructor
public class CurrencyController {

    private final CurrencyService currencyService;
    private final UserService userService;

    private final static String CURRENCY_NOT_FOUND = "Currency not found";

    @GetMapping("")
    @PreAuthorize("permitAll()")
    public Collection<Currency> getAll(HttpServletRequest req) {
        return currencyService.getAll();
    }

    @GetMapping("/{id}")
    @PreAuthorize("permitAll()")
    public Currency getById(@PathVariable("id") Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        Optional<Currency> optionalCurrency = currencyService.findById(id);
        if (optionalCurrency.isPresent()) {
            Currency savedCurrency = optionalCurrency.get();
            return savedCurrency;
        } else throw new CustomException(CURRENCY_NOT_FOUND, HttpStatus.NOT_FOUND);
    }


    @PostMapping("")
    @PreAuthorize("hasRole('ROLE_SUPER_ADMIN')")
    Currency create(@Valid @RequestBody Currency currency, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        return currencyService.create(currency);
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_SUPER_ADMIN')")
    public Currency patch(@Valid @RequestBody CurrencyPatchDTO currencyPatchDTO,
                          @PathVariable("id") Long id,
                          HttpServletRequest req) {
        OwnUser user = userService.whoami(req);
        Optional<Currency> optionalCurrency = currencyService.findById(id);

        if (optionalCurrency.isPresent()) {
            return currencyService.update(id, currencyPatchDTO);
        } else throw new CustomException(CURRENCY_NOT_FOUND, HttpStatus.NOT_FOUND);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ROLE_SUPER_ADMIN')")
    public ResponseEntity<SuccessResponse> delete(@PathVariable("id") Long id, HttpServletRequest req) {
        OwnUser user = userService.whoami(req);

        Optional<Currency> optionalCurrency = currencyService.findById(id);
        if (optionalCurrency.isPresent()) {
            if (user.getRole().getRoleType().equals(RoleType.ROLE_SUPER_ADMIN)) {
                currencyService.delete(id);
                return new ResponseEntity<>(new SuccessResponse(true, "Deleted successfully"),
                        HttpStatus.OK);
            } else throw new CustomException("Forbidden", HttpStatus.FORBIDDEN);
        } else throw new CustomException(CURRENCY_NOT_FOUND, HttpStatus.NOT_FOUND);
    }

}


