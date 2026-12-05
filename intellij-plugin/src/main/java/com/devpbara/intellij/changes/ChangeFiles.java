package com.devpbara.intellij.changes;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParseException;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.FileAlreadyExistsException;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.TreeSet;
import java.util.regex.Pattern;

final class ChangeFiles {

    static final Pattern TARGET = Pattern.compile(
            "(?:SPEC-[1-9][0-9]{0,18}|SPACE-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})");
    static final Pattern COMMIT = Pattern.compile("commit-([a-f0-9]{40}|[a-f0-9]{64})\\.json");
    static final Pattern MR = Pattern.compile("mr-([1-9][0-9]{0,18})\\.json");
    private static final int MAX_BYTES = 32_768;
    private static final Gson JSON = new GsonBuilder().setPrettyPrinting().create();

    private ChangeFiles() {
    }

    static void link(Path root, String name, List<String> ids) throws IOException {
        if (!COMMIT.matcher(name).matches() && !MR.matcher(name).matches()) {
            throw new IOException("올바른 변경 참조가 아닙니다.");
        }
        Path path = directory(root, true).resolve(name);
        Path lock = path.resolveSibling(name + ".lock");
        Files.createFile(lock);
        boolean moved = false;
        try {
            JsonObject data;
            if (Files.exists(path, LinkOption.NOFOLLOW_LINKS)) {
                data = read(path);
            } else {
                data = new JsonObject();
                data.addProperty("version", 1);
                data.add("targets", new JsonArray());
            }
            var targets = new TreeSet<String>();
            data.getAsJsonArray("targets").forEach(id -> targets.add(id.getAsString()));
            if (!targets.addAll(ids)) return;
            var list = new JsonArray();
            targets.forEach(list::add);
            data.add("targets", list);
            String json = JSON.toJson(data) + "\n";
            if (json.getBytes(StandardCharsets.UTF_8).length > MAX_BYTES) {
                throw new IOException("변경 연결 파일이 너무 큽니다.");
            }
            Files.writeString(lock, json);
            Files.move(lock, path, StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING);
            moved = true;
        } finally {
            if (!moved) Files.deleteIfExists(lock);
        }
    }

    static boolean includes(Path path, String target) throws IOException {
        var ids = read(path).getAsJsonArray("targets");
        for (var id : ids) {
            if (id.getAsString().equals(target)) return true;
        }
        return false;
    }

    private static JsonObject read(Path path) throws IOException {
        if (!Files.isRegularFile(path, LinkOption.NOFOLLOW_LINKS) || Files.size(path) > MAX_BYTES) {
            throw new IOException("연결 파일의 종류나 크기가 올바르지 않습니다.");
        }
        try {
            JsonObject data = JSON.fromJson(Files.readString(path), JsonObject.class);
            if (data == null || !data.has("version") || !data.get("version").isJsonPrimitive()
                    || !data.get("version").getAsJsonPrimitive().isNumber() || !"1".equals(data.get("version").getAsString())
                    || !data.has("targets") || !data.get("targets").isJsonArray()) {
                throw new IOException("올바른 변경 연결 파일이 아닙니다.");
            }
            for (var id : data.getAsJsonArray("targets")) {
                if (!id.isJsonPrimitive() || !id.getAsJsonPrimitive().isString() || !TARGET.matcher(id.getAsString()).matches()) {
                    throw new IOException("연결 파일의 대상 ID가 올바르지 않습니다.");
                }
            }
            return data;
        } catch (JsonParseException e) {
            throw new IOException("변경 연결 파일의 JSON을 읽을 수 없습니다.", e);
        }
    }

    static Path directory(Path root, boolean create) throws IOException {
        for (String segment : List.of(".devpbara", "changes")) {
            root = root.resolve(segment);
            if (create) {
                try {
                    Files.createDirectory(root);
                } catch (FileAlreadyExistsException ignored) {
                    // 아래에서 심볼릭 링크와 파일을 거부한다.
                }
            }
            if (Files.notExists(root, LinkOption.NOFOLLOW_LINKS)) return null;
            if (!Files.isDirectory(root, LinkOption.NOFOLLOW_LINKS)) {
                throw new IOException(segment + " 경로가 일반 디렉터리가 아닙니다.");
            }
        }
        return root;
    }
}
