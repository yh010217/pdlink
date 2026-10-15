package com.devpbara.user.repository;

import com.devpbara.user.domain.UserStatus;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserJpaRepository extends JpaRepository<UserJpaEntity, Long> {

    Optional<UserJpaEntity> findByLoginId(String loginId);

    boolean existsByLoginId(String loginId);

    List<UserJpaEntity> findAllByOrderByIdAsc();

    List<UserJpaEntity> findByStatusOrderByIdAsc(UserStatus status);
}
