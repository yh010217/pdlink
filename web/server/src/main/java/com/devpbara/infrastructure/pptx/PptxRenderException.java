package com.devpbara.infrastructure.pptx;

public class PptxRenderException extends RuntimeException {

    public PptxRenderException(String message) {
        super(message);
    }

    public PptxRenderException(String message, Throwable cause) {
        super(message, cause);
    }
}
