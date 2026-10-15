package com.devpbara.user.repository;

import com.devpbara.user.domain.User;
import com.devpbara.user.domain.UserStatus;
import com.devpbara.user.mapper.UserMapper;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Transactional;

@Repository
@RequiredArgsConstructor
public class UserRepositoryImpl implements UserRepository {

    private final UserJpaRepository jpaRepository;
    private final UserMapper mapper;

    @Override
    public Optional<User> findById(Long id) {
        return jpaRepository.findById(id).map(mapper::toDomain);
    }

    @Override
    public Optional<User> findByLoginId(String loginId) {
        return jpaRepository.findByLoginId(loginId).map(mapper::toDomain);
    }

    @Override
    public boolean existsByLoginId(String loginId) {
        return jpaRepository.existsByLoginId(loginId);
    }

    @Override
    public boolean isEmpty() {
        return jpaRepository.count() == 0;
    }

    @Override
    public List<User> findAll(UserStatus status) {
        List<UserJpaEntity> entities = status == null
                ? jpaRepository.findAllByOrderByIdAsc()
                : jpaRepository.findByStatusOrderByIdAsc(status);
        return entities.stream().map(mapper::toDomain).toList();
    }

    @Override
    @Transactional
    public User save(User user) {
        if (user.getId() == null) {
            return mapper.toDomain(jpaRepository.save(mapper.toNewEntity(user)));
        }
        UserJpaEntity entity = jpaRepository.findById(user.getId())
                .orElseThrow(() -> new IllegalStateException("저장된 회원이 없습니다: " + user.getId()));
        entity.updateApproval(user.getStatus(), user.getApprovedAt(), user.getApprovedBy(), user.getUpdatedAt());
        return mapper.toDomain(entity);
    }
}
