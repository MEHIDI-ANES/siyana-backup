package com.siyana.model;

import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "iot_command")
@Data
@NoArgsConstructor
public class IotCommand {

    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "iot_command_seq_gen")
    @SequenceGenerator(name = "iot_command_seq_gen", sequenceName = "iot_command_seq", allocationSize = 50)
    private Long id;

    @Column(nullable = false)
    private String deviceId;

    @Column(nullable = false)
    private String command;

    private boolean processed = false;

    @Temporal(TemporalType.TIMESTAMP)
    private Date createdAt;

    @PrePersist
    public void prePersist() {
        this.createdAt = new Date();
    }
}
