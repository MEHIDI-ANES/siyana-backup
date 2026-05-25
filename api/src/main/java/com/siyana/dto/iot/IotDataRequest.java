package com.siyana.dto.iot;

import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.validation.constraints.NotBlank;

@Data
@NoArgsConstructor
public class IotDataRequest {

    @NotBlank
    private String deviceId;

    private String machineName;

    private Double temperature;

    private Double rpm;
}
