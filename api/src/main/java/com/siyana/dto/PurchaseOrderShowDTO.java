package com.siyana.dto;

import com.siyana.model.PurchaseOrderCategory;
import com.siyana.model.Vendor;
import com.siyana.model.enums.ApprovalStatus;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Collection;
import java.util.Date;

@Data
@NoArgsConstructor
public class PurchaseOrderShowDTO extends AuditShowDTO {

    private ApprovalStatus status = ApprovalStatus.PENDING;

    private String name;

    private CategoryMiniDTO category;

    private Date shippingDueDate;

    private String shippingAdditionalDetail;

    private String shippingShipToName;

    private String shippingCompanyName;

    private String shippingAddress;

    private String shippingCity;

    private String shippingState;

    private String shippingZipCode;

    private String shippingPhone;

    private String shippingFax;

    private Date additionalInfoDate;

    private String additionalInfoRequisitionedName;

    private String additionalInfoShippingOrderCategory;

    private String additionalInfoTerm;

    private String additionalInfoNotes;

    private VendorMiniDTO vendor;

    private Collection<PartQuantityShowDTO> partQuantities;

}
