package com.rathinam.toastmasters.common.exception;

/** Something the request refers to does not exist (reported as 404). */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String what) {
        super(what + " was not found");
    }
}
