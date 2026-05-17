package com.siyana.mapper;

import com.siyana.dto.*;
import com.siyana.model.OwnUser;
import com.siyana.model.UiConfiguration;
import com.siyana.service.UiConfigurationService;
import org.mapstruct.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Lazy;

@Mapper(componentModel = "spring", uses = {SuperAccountRelationMapper.class, FileMapper.class})
public abstract class UserMapper {
    public abstract OwnUser updateUser(@MappingTarget OwnUser entity, UserPatchDTO dto);

    @Lazy
    @Autowired
    private UiConfigurationService uiConfigurationService;

    @Mappings({@Mapping(source = "company.id", target = "companyId"),
            @Mapping(source = "company.companySettings.id", target = "companySettingsId"),
            @Mapping(source = "userSettings.id", target = "userSettingsId")})
    @Mapping(source = "company.companySettings.uiConfiguration", target = "uiConfiguration")
    public abstract UserResponseDTO toResponseDto(OwnUser model);

    @AfterMapping
    protected UserResponseDTO toResponseDto(OwnUser model, @MappingTarget UserResponseDTO target) {
        if (target.getUiConfiguration() == null) {
            UiConfiguration uiConfiguration = new UiConfiguration();
            uiConfiguration.setCompanySettings(model.getCompany().getCompanySettings());
            target.setUiConfiguration(uiConfigurationService.create(uiConfiguration));
        }
        return target;
    }

    @Mappings({})
    public abstract OwnUser toModel(UserSignupRequest dto);

    @AfterMapping
    protected OwnUser toModel(UserSignupRequest dto, @MappingTarget OwnUser target) {
        UtmParams utm = dto.getUtmParams();
        if (utm != null) {
            target.setUtmSource(utm.getUtm_source());
            target.setUtmMedium(utm.getUtm_medium());
            target.setUtmCampaign(utm.getUtm_campaign());
            target.setUtmTerm(utm.getUtm_term());
            target.setUtmContent(utm.getUtm_content());
            target.setGclid(utm.getGclid());
            target.setFbclid(utm.getFbclid());
            target.setReferrer(utm.getReferrer());
        }
        return target;
    }

    @Mapping(source = "role.code", target = "roleCode")
    public abstract UserMiniDTO toMiniDto(OwnUser user);
}
