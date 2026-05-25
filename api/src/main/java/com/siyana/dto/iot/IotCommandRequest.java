package com.siyana.dto.iot;

import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;

@Data
@NoArgsConstructor
public class IotCommandRequest {

    @NotBlank
    @Pattern(regexp = "START|STOP")
    private String command;
}
