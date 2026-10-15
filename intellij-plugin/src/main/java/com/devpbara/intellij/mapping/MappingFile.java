package com.devpbara.intellij.mapping;

import com.google.gson.*;
import java.util.*;
import java.util.regex.Pattern;

/** Language selected by file name; JSON contract shared with VS Code/server. */
public final class MappingFile {
    private MappingFile() {}
    private static final Pattern NAME = Pattern.compile("^(java|js|ts|python)(\\..+)?\\.json$");
    private static final Map<String, List<String>> EXTENSIONS = Map.of(
            "java", List.of(".java"), "js", List.of(".js", ".jsx", ".mjs", ".cjs"),
            "ts", List.of(".ts", ".tsx", ".mts", ".cts"), "python", List.of(".py"));
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().disableHtmlEscaping().create();
    public record Link(String spec, String file, String symbol, String note, int index) {}
    public record Issue(int index, String message) {}
    public record Parsed(List<Link> links, List<Issue> issues, String error) {}

    public static String language(String filename) {
        var match = NAME.matcher(filename);
        return match.matches() ? match.group(1) : null;
    }
    public static String sourceLanguage(String path) {
        return EXTENSIONS.keySet().stream().filter(lang -> allows(lang, path)).findFirst().orElse(null);
    }
    public static boolean allows(String language, String path) {
        return EXTENSIONS.getOrDefault(language, List.of()).stream().anyMatch(path.toLowerCase(Locale.ROOT)::endsWith);
    }
    private static JsonObject root(String text) {
        JsonElement parsed = JsonParser.parseString(text.replaceFirst("^\\uFEFF", ""));
        if (!parsed.isJsonObject()) throw new IllegalArgumentException("최상위는 JSON 객체여야 합니다.");
        JsonObject object = parsed.getAsJsonObject();
        if (object.has("version") && !new JsonPrimitive(1).equals(object.get("version"))) throw new IllegalArgumentException("지원하지 않는 version입니다.");
        if (object.has("links") && !object.get("links").isJsonArray()) throw new IllegalArgumentException("links는 배열이어야 합니다.");
        return object;
    }
    public static Parsed parse(String text) {
        try {
            JsonObject root = root(text);
            List<Link> links = new ArrayList<>(); List<Issue> issues = new ArrayList<>(); Set<String> seen = new HashSet<>();
            JsonArray array = root.has("links") ? root.getAsJsonArray("links") : new JsonArray();
            for (int i = 0; i < array.size(); i++) {
                try {
                    JsonObject item = array.get(i).getAsJsonObject();
                    String spec = string(item, "spec", true), file = string(item, "file", true).trim().replace('\\', '/');
                    if (!spec.matches("SPEC-\\d+")) throw new IllegalArgumentException("spec은 SPEC-숫자 형식이어야 합니다.");
                    if (file.isBlank() || file.startsWith("/") || file.matches("^[A-Za-z]:.*") || Arrays.asList(file.split("/")).contains("..")) throw new IllegalArgumentException("file은 저장소 안 상대 경로여야 합니다.");
                    if (file.startsWith("./")) file = file.substring(2);
                    String symbol = string(item, "symbol", false), note = string(item, "note", false);
                    if (symbol != null) symbol = symbol.trim();
                    if (symbol != null && symbol.isEmpty()) symbol = null;
                    if (seen.add(spec + "\n" + file + "\n" + Objects.toString(symbol, ""))) links.add(new Link(spec, file, symbol, note, i));
                } catch (RuntimeException e) { issues.add(new Issue(i, "항목 형식 오류: " + e.getMessage())); }
            }
            return new Parsed(List.copyOf(links), List.copyOf(issues), null);
        } catch (RuntimeException e) { return new Parsed(List.of(), List.of(), "JSON 형식 오류: " + e.getMessage()); }
    }
    private static String string(JsonObject object, String name, boolean required) {
        if (!object.has(name)) { if (required) throw new IllegalArgumentException(name + " 누락"); return null; }
        JsonElement value = object.get(name);
        if (!value.isJsonPrimitive() || !value.getAsJsonPrimitive().isString()) throw new IllegalArgumentException(name + "은 문자열이어야 합니다.");
        return value.getAsString();
    }
    private static boolean matches(JsonElement element, Link link) {
        if (!element.isJsonObject()) return false;
        JsonObject item = element.getAsJsonObject();
        try {
            String symbol = string(item, "symbol", false);
            return link.spec.equals(string(item, "spec", true)) && link.file.equals(string(item, "file", true).replace('\\', '/').replaceFirst("^\\./", "")) &&
                    Objects.toString(link.symbol, "").equals(symbol == null ? "" : symbol.trim());
        } catch (RuntimeException e) { return false; }
    }
    public static String edit(String text, Link link, boolean remove) {
        JsonObject root = root(text);
        List<JsonElement> links = new ArrayList<>(); boolean exists = false;
        if (root.has("links")) for (JsonElement item : root.getAsJsonArray("links")) {
            boolean same = matches(item, link); exists |= same;
            if (!remove || !same) links.add(item);
        }
        if (!remove && !exists) {
            JsonObject item = new JsonObject(); item.addProperty("spec", link.spec); item.addProperty("file", link.file);
            if (link.symbol != null) item.addProperty("symbol", link.symbol);
            if (link.note != null && !link.note.isBlank()) item.addProperty("note", link.note);
            links.add(item);
        }
        links.sort(Comparator.comparing(MappingFile::sortKey));
        JsonArray array = new JsonArray(); links.forEach(array::add);
        root.addProperty("version", 1); root.add("links", array);
        return GSON.toJson(root) + "\n";
    }
    private static String sortKey(JsonElement item) {
        if (!item.isJsonObject()) return "";
        JsonObject value = item.getAsJsonObject();
        return Objects.toString(value.get("file"), "") + "\n" + Objects.toString(value.get("symbol"), "") + "\n" + Objects.toString(value.get("spec"), "");
    }
    public static String message(String status) {
        return switch (status) {
            case "OK" -> "연결됨";
            case "FILE_NOT_FOUND" -> "파일 없음";
            case "SYMBOL_NOT_FOUND" -> "심볼 없음 (이름·시그니처 변경 또는 삭제)";
            case "AMBIGUOUS" -> "같은 이름이 여러 개 — 파라미터 타입을 지정하세요";
            case "LANGUAGE_MISMATCH" -> "매핑 언어와 파일 확장자가 다름";
            default -> "항목 형식 오류";
        };
    }
}
