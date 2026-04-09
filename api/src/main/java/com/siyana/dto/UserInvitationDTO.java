package com.siyana.dto;

import com.siyana.model.Role;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotNull;

import java.util.ArrayList;
import java.util.Collection;

@Data
@NoArgsConstructor
public class UserInvitationDTO {
    @NotNull
    private Role role;

    private Collection<String> emails = new ArrayList<>();

    private Boolean disableSendingEmail;
}

