package com.briefready.share.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.briefready.entity.AppUser;
import com.briefready.share.entity.ProjectShare;

@Repository
public interface ProjectShareRepository extends JpaRepository<ProjectShare, Long> {

    Optional<ProjectShare> findByTokenHash(String tokenHash);

    List<ProjectShare> findByOwnerOrderByCreatedAtDesc(AppUser owner);

    Optional<ProjectShare> findByIdAndOwner(Long id, AppUser owner);

    boolean existsByTokenHash(String tokenHash);
}