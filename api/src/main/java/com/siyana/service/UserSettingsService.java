package com.siyana.service;

import com.siyana.model.OwnUser;
import com.siyana.model.UserSettings;
import com.siyana.model.enums.RoleType;
import com.siyana.repository.UserSettingsRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class UserSettingsService {
    private final UserSettingsRepository userSettingsRepository;

    public UserSettings create(UserSettings UserSettings) {
        return userSettingsRepository.save(UserSettings);
    }

    public UserSettings update(UserSettings UserSettings) {
        return userSettingsRepository.save(UserSettings);
    }

    public Collection<UserSettings> getAll() {
        return userSettingsRepository.findAll();
    }

    public void delete(Long id) {
        userSettingsRepository.deleteById(id);
    }

    public Optional<UserSettings> findById(Long id) {
        return userSettingsRepository.findById(id);
    }
}
