package com.calorietracker.auth;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByGoogleSubject(String googleSubject);
}
