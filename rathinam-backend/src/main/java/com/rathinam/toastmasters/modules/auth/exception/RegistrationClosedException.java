package com.rathinam.toastmasters.modules.auth.exception;

/** Self-registration is switched off, or the invite code was wrong. The message is the same for both on purpose. */
public class RegistrationClosedException extends RuntimeException {
    public RegistrationClosedException() {
        super("Registration is not available. Ask a club officer for the invite code.");
    }
}
