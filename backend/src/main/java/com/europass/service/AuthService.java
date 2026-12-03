package com.europass.service;

import com.europass.dto.AuthDTOs.*;
import com.europass.exception.BusinessException;
import com.europass.model.User;
import com.europass.model.enums.UserRole;
import com.europass.repository.UserRepository;
import com.europass.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.ZoneId;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional
    public AuthResponse register(RegisterRequest req) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessException("Ja existe uma conta cadastrada com este e-mail.", HttpStatus.CONFLICT);
        }

        String timezone = validateTimezone(req.timezone());
        String country = (req.targetCountry() == null || req.targetCountry().isBlank())
                ? "PT"
                : req.targetCountry().trim().toUpperCase();

        User user = User.builder()
                .name(req.name().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(req.password()))
                .role(UserRole.STUDENT)
                .targetCountry(country)
                .timezone(timezone)
                .lessonCredits(4)
                .build();

        user = userRepository.save(user);
        return new AuthResponse(jwtService.generateToken(user), toProfile(user));
    }

    public AuthResponse login(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BusinessException("Credenciais invalidas.", HttpStatus.UNAUTHORIZED));

        if (!passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            throw new BusinessException("Credenciais invalidas.", HttpStatus.UNAUTHORIZED);
        }

        return new AuthResponse(jwtService.generateToken(user), toProfile(user));
    }

    @Transactional
    public UserProfileResponse updateProfile(User currentUser, UpdateProfileRequest req) {
        User managed = userRepository.findById(currentUser.getId())
                .orElseThrow(() -> new BusinessException("Usuario nao encontrado.", HttpStatus.NOT_FOUND));

        managed.setName(req.name().trim());
        managed.setTargetCountry(req.targetCountry().trim().toUpperCase());
        managed.setTimezone(validateTimezone(req.timezone()));

        return toProfile(userRepository.save(managed));
    }

    public UserProfileResponse toProfile(User u) {
        return new UserProfileResponse(
                u.getId(),
                u.getName(),
                u.getEmail(),
                u.getRole(),
                u.getTargetCountry(),
                u.getTimezone(),
                u.getLessonCredits(),
                u.getCreatedAt()
        );
    }

    private String validateTimezone(String raw) {
        if (raw == null || raw.isBlank()) {
            return "America/Sao_Paulo";
        }
        try {
            return ZoneId.of(raw.trim()).getId();
        } catch (Exception ex) {
            throw new BusinessException("Fuso horario invalido: " + raw, HttpStatus.BAD_REQUEST);
        }
    }
}
