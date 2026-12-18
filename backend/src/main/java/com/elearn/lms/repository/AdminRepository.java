package com.elearn.lms.repository;

import com.elearn.lms.entity.Admin;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface AdminRepository extends JpaRepository<Admin, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select a from Admin a order by a.adminId")
    java.util.List<Admin> lockForScopeUpdate();


    Optional<Admin> findByEmail(String email);

    boolean existsByEmail(String email);
}