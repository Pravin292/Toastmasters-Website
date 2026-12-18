package com.rathinam.toastmasters.modules.auth.controller;

import com.rathinam.toastmasters.common.dto.ApiResponse;
import com.rathinam.toastmasters.config.security.CustomUserDetails;
import com.rathinam.toastmasters.modules.auth.dto.AuthResponse;
import com.rathinam.toastmasters.modules.auth.dto.ChangePasswordRequest;
import com.rathinam.toastmasters.modules.auth.dto.LoginRequest;
import com.rathinam.toastmasters.modules.auth.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest loginRequest) {
        AuthResponse authResponse = authService.authenticateUser(loginRequest);
        return ResponseEntity.ok(ApiResponse.success(authResponse, "Login successful"));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody com.rathinam.toastmasters.modules.auth.dto.RegisterRequest registerRequest) {
        AuthResponse authResponse = authService.registerUser(registerRequest);
        return new ResponseEntity<>(ApiResponse.success(authResponse, "Registration successful"), org.springframework.http.HttpStatus.CREATED);
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthResponse>> getCurrentUser(@AuthenticationPrincipal CustomUserDetails userDetails) {
        AuthResponse authResponse = new AuthResponse(
                null, 
                userDetails.getUsername(),
                userDetails.getAccount().getRole()
        );
        return ResponseEntity.ok(ApiResponse.success(authResponse, "Current user retrieved successfully"));
    }

    /** Public: lets the sign-up screen show or hide the invite-code field. */
    @GetMapping("/registration")
    public ResponseEntity<ApiResponse<java.util.Map<String, Boolean>>> registrationInfo() {
        return ResponseEntity.ok(ApiResponse.success(java.util.Map.of(
                "open", authService.isRegistrationOpen(),
                "inviteCodeRequired", authService.isInviteCodeRequired()), "Registration settings"));
    }

    @PostMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changePassword(
            @AuthenticationPrincipal CustomUserDetails userDetails,
            @Valid @RequestBody ChangePasswordRequest request) {
        authService.changePassword(userDetails.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success(null, "Password changed successfully"));
    }
}
