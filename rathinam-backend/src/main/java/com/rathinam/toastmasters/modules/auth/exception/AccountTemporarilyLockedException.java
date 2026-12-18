package com.rathinam.toastmasters.modules.auth.exception;

public class AccountTemporarilyLockedException extends RuntimeException {
    public AccountTemporarilyLockedException(long minutes) {
        super("Too many failed sign-in attempts. Try again in " + minutes + " minutes.");
    }
}
