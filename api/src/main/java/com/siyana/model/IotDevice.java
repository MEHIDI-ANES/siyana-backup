package com.siyana.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.siyana.model.enums.IotDeviceStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "iot_device")
@Data
@NoArgsConstructor
public class IotDevice {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "iot_device_seq_gen")
    @SequenceGenerator(name = "iot_device_seq_gen", sequenceName = "iot_device_seq", allocationSize = 50)
    private Long id;

    @Column(unique = true, nullable = false)
    private String deviceId;

    private String name;

    private String machineName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JsonIgnore
    private Company company;

    private Double lastTemperature;

    private Double lastRpm;

    @Enumerated(EnumType.STRING)
    private IotDeviceStatus status = IotDeviceStatus.OFFLINE;

    @Temporal(TemporalType.TIMESTAMP)
    private Date lastUpdate;

    @Temporal(TemporalType.TIMESTAMP)
    private Date alarmStartTime;

    @Temporal(TemporalType.TIMESTAMP)
    private Date lastAlarmWorkOrderTime;

    @Temporal(TemporalType.TIMESTAMP)
    private Date createdAt;

    public Long getCompanyId() {
        return company != null ? company.getId() : null;
    }
}
