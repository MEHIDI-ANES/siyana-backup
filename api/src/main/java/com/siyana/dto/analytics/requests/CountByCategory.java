package com.siyana.dto.analytics.requests;

import com.siyana.dto.CategoryMiniDTO;
import com.siyana.dto.UserMiniDTO;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.experimental.SuperBuilder;

@SuperBuilder
@Data
@NoArgsConstructor
@AllArgsConstructor
public class CountByCategory extends CategoryMiniDTO {
    private int count;
}
