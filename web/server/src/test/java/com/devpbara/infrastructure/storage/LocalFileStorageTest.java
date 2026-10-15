package com.devpbara.infrastructure.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LocalFileStorageTest {

    @TempDir
    Path root;

    LocalFileStorage storage;

    @BeforeEach
    void setUp() {
        storage = new LocalFileStorage(new StorageProperties(root));
    }

    @Test
    void 저장한_파일을_같은_key로_읽는다() throws IOException {
        storage.save("documents/DOC-1/page-1.webp", stream("hello"));

        assertThat(storage.exists("documents/DOC-1/page-1.webp")).isTrue();
        try (InputStream in = storage.load("documents/DOC-1/page-1.webp")) {
            assertThat(new String(in.readAllBytes(), StandardCharsets.UTF_8)).isEqualTo("hello");
        }
        assertThat(root.resolve("documents").resolve("DOC-1").resolve("page-1.webp")).exists();
    }

    @Test
    void 같은_key로_저장하면_덮어쓴다() throws IOException {
        storage.save("a.txt", stream("old"));
        storage.save("a.txt", stream("new"));

        try (InputStream in = storage.load("a.txt")) {
            assertThat(new String(in.readAllBytes(), StandardCharsets.UTF_8)).isEqualTo("new");
        }
    }

    @Test
    void 삭제하면_존재하지_않는다_없는_파일_삭제는_무시한다() {
        storage.save("a.txt", stream("x"));

        storage.delete("a.txt");
        storage.delete("a.txt");

        assertThat(storage.exists("a.txt")).isFalse();
    }

    @Test
    void 없는_파일을_읽으면_예외() {
        assertThatThrownBy(() -> storage.load("missing.txt"))
                .isInstanceOf(FileStorageException.class);
    }

    @Test
    void 루트_밖을_가리키는_key는_거부한다() {
        assertThatThrownBy(() -> storage.save("../escape.txt", stream("x")))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage.load("a/../../escape.txt"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage.exists(""))
                .isInstanceOf(IllegalArgumentException.class);
    }

    private static InputStream stream(String text) {
        return new ByteArrayInputStream(text.getBytes(StandardCharsets.UTF_8));
    }
}
