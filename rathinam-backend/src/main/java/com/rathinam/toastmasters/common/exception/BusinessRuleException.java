package com.rathinam.toastmasters.common.exception;

/** A request that is well-formed but breaks a rule of the club (reported as 409). */
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) {
        super(message);
    }
}
