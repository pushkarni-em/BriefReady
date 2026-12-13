package com.briefready.repository;
import com.briefready.entity.*; import org.springframework.data.jpa.repository.*; import org.springframework.data.repository.query.Param; import java.util.*;
public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken,Long>{ Optional<PasswordResetToken> findByTokenHash(String hash); @Modifying @Query("delete from PasswordResetToken t where t.user.id=:id") void deleteForUser(@Param("id") Long id); }
