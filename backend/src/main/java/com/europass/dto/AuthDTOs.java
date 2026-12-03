package com.europass.dto;

import com.europass.model.enums.UserRole;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public class AuthDTOs {

    public record RegisterRequest(
            @NotBlank(message = "Nome obrigatorio")
            @Size(min = 2, max = 140)
            String name,

            @NotBlank(message = "E-mail obrigatorio")
            @Email(message = "E-mail invalido")
            String email,

            @NotBlank(message = "Senha obrigatoria")
            @Size(min = 6, max = 100, message = "A senha deve ter no minimo 6 caracteres")
            String password,

            String targetCountry,
            String timezone
    ) {}

    public record LoginRequest(
            @NotBlank(message = "E-mail obrigatorio")
            String email,

            @NotBlank(message = "Senha obrigatoria")
            String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Nome obrigatorio")
            String name,

            @NotBlank(message = "Pais de destino obrigatorio")
            String targetCountry,

            @NotBlank(message = "Fuso horario obrigatorio")
            String timezone
    ) {}

    public record UserProfileResponse(
            UUID id,
            String name,
            String email,
            UserRole role,
            String targetCountry,
            String timezone,
            Integer lessonCredits,
            Instant createdAt
    ) {}

    public record AuthResponse(
            String token,
            UserProfileResponse user
    ) {}
}
