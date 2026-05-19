package com.siyana.model;

import com.fasterxml.jackson.annotation.JsonIgnore;
import lombok.Data;
import lombok.NoArgsConstructor;

import jakarta.persistence.*;

@Entity
@Table(name = "bsm_part")
@Data
@NoArgsConstructor
public class BSMPart {

    @Id
    @GeneratedValue(strategy = GenerationType.AUTO)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JsonIgnore
    private BSM bsm;

    @ManyToOne(fetch = FetchType.EAGER)
    private Part part;

    private double quantityNeeded;
}
