package com.siyana.service;

import com.siyana.dto.TaskOptionPatchDTO;
import com.siyana.exception.CustomException;
import com.siyana.mapper.TaskOptionMapper;
import com.siyana.model.OwnUser;
import com.siyana.model.TaskOption;
import com.siyana.model.enums.RoleType;
import com.siyana.repository.TaskOptionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.util.Collection;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class TaskOptionService {
    private final TaskOptionRepository taskOptionRepository;
    private final CompanyService companyService;
    private final TaskOptionMapper taskOptionMapper;

    public TaskOption create(TaskOption TaskOption) {
        return taskOptionRepository.save(TaskOption);
    }

    public TaskOption update(Long id, TaskOptionPatchDTO taskOption) {
        if (taskOptionRepository.existsById(id)) {
            TaskOption savedTaskOption = taskOptionRepository.findById(id).get();
            return taskOptionRepository.save(taskOptionMapper.updateTaskOption(savedTaskOption, taskOption));
        } else throw new CustomException("Not found", HttpStatus.NOT_FOUND);
    }

    public Collection<TaskOption> getAll() {
        return taskOptionRepository.findAll();
    }

    public void delete(Long id) {
        taskOptionRepository.deleteById(id);
    }

    public Optional<TaskOption> findById(Long id) {
        return taskOptionRepository.findById(id);
    }

    public boolean isTaskOptionInCompany(TaskOption taskOption, long companyId, boolean optional) {
        if (optional) {
            Optional<TaskOption> optionalTaskOption = taskOption == null ? Optional.empty() : findById(taskOption.getId());
            return taskOption == null || (optionalTaskOption.isPresent() && optionalTaskOption.get().getId().equals(companyId));
        } else {
            Optional<TaskOption> optionalTaskOption = findById(taskOption.getId());
            return optionalTaskOption.isPresent() && optionalTaskOption.get().getCompany().getId().equals(companyId);
        }
    }

}
