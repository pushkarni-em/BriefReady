package com.briefready.share.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.briefready.share.entity.ClientSubmission;
import com.briefready.share.entity.ProjectShare;

@Repository
public interface ClientSubmissionRepository
        extends JpaRepository<ClientSubmission, Long> {

    List<ClientSubmission> findByProjectShareOrderBySubmittedAtDesc(
            ProjectShare projectShare
    );

    Optional<ClientSubmission> findTopByProjectShareOrderByVersionDesc(
            ProjectShare projectShare
    );

    int countByProjectShare(ProjectShare projectShare);
}