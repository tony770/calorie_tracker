package com.calorietracker.status;

import org.springframework.data.jpa.repository.JpaRepository;

interface AppStatusRepository extends JpaRepository<AppStatus, Short> {}
