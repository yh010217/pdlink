package com.devpbara.user.repository;

import com.devpbara.user.domain.User;
import com.devpbara.user.domain.UserStatus;
import java.util.List;
import java.util.Optional;

public interface UserRepository {

    Optional<User> findById(Long id);

    Optional<User> findByLoginId(String loginId);

    boolean existsByLoginId(String loginId);

    boolean isEmpty();

    /** status가 null이면 전체. 가입 순. */
    List<User> findAll(UserStatus status);

    /** 신규(id null)면 생성 후 id가 채워진 객체를 반환한다. */
    User save(User user);
}
