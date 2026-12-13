package com.briefready.repository;
import com.briefready.entity.*; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import java.util.*;
public interface VerificationTokenRepository extends JpaRepository<VerificationToken,Long>{ Optional<VerificationToken> findByTokenHash(String hash); @Modifying @Query("delete from VerificationToken t where t.user.id=:id") void deleteForUser(@Param("id") Long id); }
