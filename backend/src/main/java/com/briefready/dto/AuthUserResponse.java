package com.briefready.dto;

import com.briefready.entity.AppUser;

public record AuthUserResponse(Long id, String name, String email) {
    public static AuthUserResponse from(AppUser user) {
        return new AuthUserResponse(user.getId(), user.getName(), user.getEmail());
    }
}
