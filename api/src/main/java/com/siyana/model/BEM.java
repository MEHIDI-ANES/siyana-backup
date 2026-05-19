package com.siyana.model;

import com.siyana.model.abstracts.CompanyAudit;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;
import java.util.Date;

@Entity
@Table(name = "bem")
@Data
@NoArgsConstructor
public class BEM extends CompanyAudit {

    private String customId;

    @Temporal(TemporalType.TIMESTAMP)
    private Date date = new Date();

    @ManyToOne(fetch = FetchType.EAGER)
    private Part part;

    private double quantityReceived;

    private String supplier;
}
