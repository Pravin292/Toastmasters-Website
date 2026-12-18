package com.rathinam.toastmasters.modules.pathway.exception;

public class InvalidPathwayException extends RuntimeException {
    public InvalidPathwayException(String code) {
        super("There is no pathway called '" + code + "'");
    }
}
