package com.devpbara.document.dto;

import jakarta.validation.constraints.NotBlank;

public record RenameDocumentRequest(@NotBlank String title) {
}
