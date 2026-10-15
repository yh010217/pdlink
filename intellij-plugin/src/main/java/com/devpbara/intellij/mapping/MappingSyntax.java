package com.devpbara.intellij.mapping;

import java.util.*;
import java.util.regex.*;

/** Pure text resolver. Contract and shared vectors: tasks/spec-link-file-format.md (C-30~33). */
public final class MappingSyntax {
    private MappingSyntax() {}
    public record Declaration(String symbol, int line, String kind, String container, String name, String params) {
        Declaration(String symbol, int line, String kind) { this(symbol, line, kind, null, null, null); }
    }
    public record Resolution(String status, Integer line) {}
    private record Token(String text, int line, int pos, boolean first, boolean ident) {}
    private static final Pattern TOKEN = Pattern.compile("[\\p{L}_$][\\p{L}\\p{N}_$]*|\\d[\\w.]*|\\.\\.\\.|[^\\s]");
    private static final Set<String> TYPES = Set.of("class", "interface", "enum", "record");
    private static final Set<String> MODIFIERS = Set.of("public", "private", "protected", "static", "final", "abstract", "native", "synchronized", "transient", "volatile", "strictfp", "sealed", "default");
    private static final Set<String> JS_MODIFIERS = Set.of("public", "private", "protected", "static", "readonly", "abstract", "override", "declare", "async", "get", "set", "accessor");
    private static final Set<String> MEMBER_END = Set.of("(", "=", ":", ";", "?", "!", "<", "}");
    private static final Set<String> PY_KEYWORDS = Set.of("False", "None", "True", "and", "as", "assert", "async", "await", "break", "class", "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global", "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise", "return", "try", "while", "with", "yield");

    public static List<Declaration> list(String language, String text) {
        return language.equals("python") ? python(text) : braces(language, text);
    }

    public static Resolution resolve(String language, List<Declaration> declarations, String symbol) {
        if (symbol == null || symbol.isBlank()) return new Resolution("OK", 1);
        String target = symbol.trim();
        List<Declaration> matches;
        int hash = target.indexOf('#');
        if (!language.equals("java") || hash < 0) {
            matches = declarations.stream().filter(d -> d.symbol.equals(target)).toList();
        } else {
            String type = target.substring(0, hash).trim(), member = target.substring(hash + 1).trim();
            int open = member.indexOf('(');
            if (open >= 0) {
                String name = member.substring(0, open).trim();
                int close = member.lastIndexOf(')');
                String params = normalizeParams(member.substring(open + 1, close > open ? close : member.length()));
                matches = declarations.stream().filter(d -> type.equals(d.container) && name.equals(d.name) && params.equals(d.params)).toList();
            } else {
                matches = declarations.stream().filter(d -> type.equals(d.container) && member.equals(d.name)).toList();
                if (matches.size() > 1) return new Resolution("AMBIGUOUS", null);
            }
        }
        return matches.isEmpty() ? new Resolution("SYMBOL_NOT_FOUND", null) : new Resolution("OK", matches.getFirst().line);
    }

    public static String forMapping(String language, List<Declaration> declarations, Declaration declaration) {
        if (!language.equals("java") || declaration.params == null) return declaration.symbol;
        long count = declarations.stream().filter(d -> Objects.equals(d.container, declaration.container) && Objects.equals(d.name, declaration.name)).count();
        return count == 1 ? declaration.container + "#" + declaration.name : declaration.symbol;
    }

    // Replace strings/comments with spaces while retaining offsets and line breaks.
    private static String strip(String text, String language) {
        char[] out = text.toCharArray();
        boolean python = language.equals("python");
        for (int i = 0; i < text.length();) {
            char c = text.charAt(i);
            int end = i + 1;
            if ((python && c == '#') || (!python && text.startsWith("//", i))) {
                end = text.indexOf('\n', i); if (end < 0) end = text.length();
            } else if (!python && text.startsWith("/*", i)) {
                end = text.indexOf("*/", i + 2); end = end < 0 ? text.length() : end + 2;
            } else if ((python || language.equals("java")) && (text.startsWith("\"\"\"", i) || (python && text.startsWith("'''", i)))) {
                String quote = text.substring(i, i + 3);
                end = i + 3;
                while (end < text.length() && !text.startsWith(quote, end)) end += text.charAt(end) == '\\' ? 2 : 1;
                end = Math.min(text.length(), end + 3);
            } else if (c == '\'' || c == '"') end = stringEnd(text, i);
            else if (!python && !language.equals("java") && c == '`') end = templateEnd(text, i);
            else { i++; continue; }
            for (int j = i; j < Math.min(end, out.length); j++) if (out[j] != '\n' && out[j] != '\r') out[j] = ' ';
            i = end;
        }
        return new String(out);
    }

    private static int stringEnd(String s, int i) {
        char quote = s.charAt(i++);
        while (i < s.length()) {
            char c = s.charAt(i++);
            if (c == '\\') i++;
            else if (c == quote) return i;
            else if (c == '\n') return i - 1;
        }
        return Math.min(i, s.length());
    }

    private static int templateEnd(String s, int i) {
        i++;
        while (i < s.length()) {
            char c = s.charAt(i++);
            if (c == '\\') i++;
            else if (c == '`') return i;
            else if (c == '$' && i < s.length() && s.charAt(i) == '{') {
                int depth = 1; i++;
                while (i < s.length() && depth > 0) {
                    char x = s.charAt(i);
                    if (x == '`') i = templateEnd(s, i);
                    else if (x == '\'' || x == '"') i = stringEnd(s, i);
                    else { i++; if (x == '{') depth++; else if (x == '}') depth--; }
                }
            }
        }
        return Math.min(i, s.length());
    }

    private static List<Token> tokens(String text, boolean js) {
        List<Token> tokens = new ArrayList<>();
        Matcher matcher = TOKEN.matcher(text);
        int line = 1, previous = 0;
        boolean first = true;
        while (matcher.find()) {
            for (int i = previous; i < matcher.start(); i++) if (text.charAt(i) == '\n') { line++; first = true; }
            String value = matcher.group();
            boolean ident = Character.isLetter(value.charAt(0)) || value.charAt(0) == '_' || value.charAt(0) == '$';
            if (js && ident && !tokens.isEmpty() && tokens.getLast().text.equals("#") && tokens.getLast().pos + 1 == matcher.start()) {
                Token hash = tokens.removeLast();
                tokens.add(new Token("#" + value, line, hash.pos, hash.first, true));
            } else tokens.add(new Token(value, line, matcher.start(), first, ident));
            first = false; previous = matcher.end();
        }
        return tokens;
    }
    private static String at(List<Token> ts, int i) { return i >= 0 && i < ts.size() ? ts.get(i).text : ""; }
    private static int closeParen(List<Token> ts, int start) {
        int depth = 0;
        for (int i = start; i < ts.size(); i++) {
            if (at(ts, i).equals("(")) depth++;
            else if (at(ts, i).equals(")") && --depth == 0) return i;
        }
        return ts.size() - 1;
    }
    private static boolean ident(List<Token> ts, int i) { return i >= 0 && i < ts.size() && ts.get(i).ident; }

    private static final class Scope {
        String kind, name; int paren; boolean init, constants, expect, memberStart;
        Scope(String kind, String name) { this.kind = kind; this.name = name; memberStart = true; }
    }

    private static List<Declaration> braces(String language, String text) {
        boolean java = language.equals("java");
        String clean = strip(text, language);
        List<Token> ts = tokens(clean, !java);
        List<Declaration> out = new ArrayList<>();
        Deque<Scope> stack = new ArrayDeque<>(); stack.push(new Scope("top", ""));
        Scope pendingOwner = null; String pendingName = null; boolean pendingEnum = false;
        int scanned = -1;
        for (int i = 0; i < ts.size(); i++) {
            Token t = ts.get(i); String value = t.text, next = at(ts, i + 1), prev = at(ts, i - 1);
            Scope cur = stack.peek();
            if (value.equals("(")) { cur.paren++; continue; }
            if (value.equals(")")) { cur.paren = Math.max(0, cur.paren - 1); continue; }
            if (value.equals("{")) {
                Scope scope = new Scope("block", "");
                if (pendingOwner == cur && (java || cur.paren == 0)) {
                    scope = new Scope("type", pendingName);
                    scope.constants = pendingEnum; scope.expect = pendingEnum;
                }
                stack.push(scope); pendingOwner = null; continue;
            }
            if (value.equals("}")) { if (stack.size() > 1) stack.pop(); stack.peek().memberStart = true; continue; }
            if (value.equals(";")) {
                if (cur.paren == 0) { cur.init = false; cur.constants = false; cur.memberStart = true; if (pendingOwner == cur) pendingOwner = null; }
                continue;
            }
            if (java && value.equals(",")) { if (cur.constants && cur.paren == 0) cur.expect = true; continue; }
            if (java && value.equals("=")) { if (cur.kind.equals("type") && cur.paren == 0) cur.init = true; continue; }
            if (java && value.equals("@") && !next.equals("interface")) {
                int j = i + 1;
                while (at(ts, j + 1).equals(".") && ident(ts, j + 2)) j += 2;
                if (at(ts, j + 1).equals("(")) j = closeParen(ts, j + 1);
                i = j; continue;
            }
            if (java) {
                if (!t.ident) continue;
                if (TYPES.contains(value) && !prev.equals(".") && ident(ts, i + 1) && (!value.equals("record") || Set.of("(", "<").contains(at(ts, i + 2)))) {
                    if (cur.kind.equals("top") || (cur.kind.equals("type") && cur.paren == 0 && !cur.init)) {
                        String name = cur.kind.equals("type") ? cur.name + "." + next : next;
                        out.add(new Declaration(name, ts.get(i + 1).line, "type"));
                        pendingName = name; pendingOwner = cur; pendingEnum = value.equals("enum");
                    }
                    i++; continue;
                }
                if (!cur.kind.equals("type") || cur.paren != 0 || pendingOwner == cur) continue;
                if (cur.constants) {
                    if (cur.expect) { out.add(new Declaration(cur.name + "#" + value, t.line, "enumConstant", cur.name, value, null)); cur.expect = false; }
                    continue;
                }
                if (cur.init || MODIFIERS.contains(value)) continue;
                if (next.equals("(")) {
                    int close = closeParen(ts, i + 1);
                    String simple = cur.name.substring(cur.name.lastIndexOf('.') + 1);
                    boolean constructor = value.equals(simple);
                    boolean allowed = constructor ? !Set.of("=", ".", "(", ",", "@", "new", "return", "throw", "?", ":").contains(prev) : typeToken(ts, i - 1);
                    if (allowed && Set.of("{", ";", "throws", "default", "[").contains(at(ts, close + 1))) {
                        String params = normalizeParams(clean.substring(ts.get(i + 1).pos + 1, ts.get(close).pos));
                        out.add(new Declaration(cur.name + "#" + value + "(" + params + ")", t.line, constructor ? "constructor" : "method", cur.name, value, params));
                    }
                    i = close; continue;
                }
                if (Set.of("=", ";", ",", "[").contains(next) && typeToken(ts, i - 1)) out.add(new Declaration(cur.name + "#" + value, t.line, "field", cur.name, value, null));
            } else {
                if (cur.paren != 0 || i <= scanned) { cur.memberStart = false; continue; }
                if (cur.kind.equals("top") && (i == 0 || Set.of(";", "}").contains(prev) || t.first)) {
                    int j = i; boolean isDefault = false;
                    while (Set.of("export", "default", "declare", "abstract", "async").contains(at(ts, j))) { if (at(ts, j).equals("default")) isDefault = true; j++; }
                    String keyword = at(ts, j);
                    int nameIndex = j + 1;
                    if (keyword.equals("function") && at(ts, nameIndex).equals("*")) nameIndex++;
                    if (keyword.equals("const") && at(ts, nameIndex).equals("enum")) { keyword = "enum"; nameIndex++; }
                    boolean named = ident(ts, nameIndex) && !Set.of("extends", "implements").contains(at(ts, nameIndex));
                    if (Set.of("function", "class", "interface", "enum", "type", "const", "let", "var").contains(keyword) && (named || (isDefault && Set.of("function", "class").contains(keyword)))) {
                        if (keyword.equals("type") && !Set.of("=", "<").contains(at(ts, nameIndex + 1))) continue;
                        String name = named ? at(ts, nameIndex) : "default";
                        out.add(new Declaration(name, named ? ts.get(nameIndex).line : ts.get(j).line, keyword.equals("function") ? "function" : Set.of("const", "let", "var").contains(keyword) ? "variable" : "type"));
                        scanned = named ? nameIndex : j;
                        if (keyword.equals("class")) { pendingOwner = cur; pendingName = name; pendingEnum = false; }
                    }
                } else if (cur.kind.equals("type")) {
                    if (cur.memberStart || t.first) {
                        int j = i;
                        while (at(ts, j).equals("@")) {
                            j++;
                            while (at(ts, j + 1).equals(".") && ident(ts, j + 2)) j += 2;
                            if (at(ts, j + 1).equals("(")) j = closeParen(ts, j + 1);
                            j++;
                        }
                        while (at(ts, j).equals("*") || JS_MODIFIERS.contains(at(ts, j))) {
                            if (!at(ts, j).equals("*") && memberEnd(ts, j)) break;
                            j++;
                        }
                        if (ident(ts, j) && memberEnd(ts, j)) { out.add(new Declaration(cur.name + "." + at(ts, j), ts.get(j).line, "member")); scanned = j; }
                    }
                    cur.memberStart = false;
                }
            }
        }
        return out;
    }

    private static boolean memberEnd(List<Token> ts, int j) {
        return j + 1 >= ts.size() || MEMBER_END.contains(at(ts, j + 1)) || ts.get(j + 1).line != ts.get(j).line;
    }
    private static boolean typeToken(List<Token> ts, int i) {
        String s = at(ts, i);
        return s.equals(">") || s.equals("]") || (ident(ts, i) && !MODIFIERS.contains(s) && !Set.of("new", "return", "throw", "this", "super", "extends", "implements", "throws").contains(s));
    }

    public static String normalizeParams(String text) {
        List<String> parts = new ArrayList<>(); int depth = 0, start = 0;
        for (int i = 0; i < text.length(); i++) {
            char c = text.charAt(i);
            if ("<([{".indexOf(c) >= 0) depth++;
            else if (">)]}".indexOf(c) >= 0) depth = Math.max(0, depth - 1);
            else if (c == ',' && depth == 0) { parts.add(text.substring(start, i)); start = i + 1; }
        }
        parts.add(text.substring(start));
        List<String> result = new ArrayList<>();
        for (String part : parts) {
            String value = part.replaceAll("@[\\w$.]+(\\s*\\([^()]*\\))?", " ");
            String old;
            do { old = value; value = value.replaceAll("<[^<>]*>", " "); } while (!old.equals(value));
            Matcher m = Pattern.compile("\\.\\.\\.|\\[\\s*\\]|[\\p{L}_$][\\p{L}\\p{N}_$]*(?:\\s*\\.\\s*[\\p{L}_$][\\p{L}\\p{N}_$]*)*").matcher(value);
            List<String> words = new ArrayList<>(); String suffix = "";
            while (m.find()) {
                String tok = m.group().replaceAll("\\s+", "");
                if (tok.equals("final")) continue;
                if (tok.equals("...") || tok.equals("[]")) suffix += tok;
                else words.add(tok);
            }
            if (!words.isEmpty()) { String type = words.getFirst(); result.add(type.substring(type.lastIndexOf('.') + 1) + suffix); }
        }
        return String.join(", ", result);
    }

    private record PyScope(int indent, boolean function, String name) {}
    private static List<Declaration> python(String text) {
        List<Declaration> out = new ArrayList<>();
        List<PyScope> stack = new ArrayList<>();
        String[] lines = strip(text, "python").split("\n", -1);
        int brackets = 0; boolean continued = false;
        for (int i = 0; i < lines.length; i++) {
            String raw = lines[i], line = raw.stripLeading();
            boolean continuation = brackets > 0 || continued;
            for (char c : raw.toCharArray()) {
                if ("([{".indexOf(c) >= 0) brackets++;
                else if (")]}".indexOf(c) >= 0) brackets = Math.max(0, brackets - 1);
            }
            continued = raw.stripTrailing().endsWith("\\");
            if (continuation || line.isBlank()) continue;
            int indent = 0;
            for (char c : raw.toCharArray()) {
                if (c == ' ') indent++; else if (c == '\t') indent = (indent / 8 + 1) * 8; else break;
            }
            while (!stack.isEmpty() && stack.getLast().indent >= indent) stack.removeLast();
            boolean inside = stack.stream().anyMatch(PyScope::function);
            String prefix = String.join(".", stack.stream().map(PyScope::name).toList());
            Matcher declaration = Pattern.compile("^(?:(async\\s+)?def\\s+|class\\s+)([\\p{L}_][\\p{L}\\p{N}_]*)").matcher(line);
            if (declaration.find()) {
                String name = declaration.group(2);
                boolean function = !line.startsWith("class ");
                if (!inside) out.add(new Declaration(prefix.isEmpty() ? name : prefix + "." + name, i + 1, function ? (stack.isEmpty() ? "function" : "method") : "type"));
                stack.add(new PyScope(indent, function, name));
            } else if (!inside) {
                Matcher variable = Pattern.compile("^([\\p{L}_][\\p{L}\\p{N}_]*)\\s*(=(?!=)|:(?!=))(.*)$").matcher(line);
                if (variable.find() && !PY_KEYWORDS.contains(variable.group(1)) && !(variable.group(2).equals(":") && variable.group(3).isBlank())) {
                    String name = variable.group(1);
                    out.add(new Declaration(prefix.isEmpty() ? name : prefix + "." + name, i + 1, stack.isEmpty() ? "variable" : "member"));
                }
            }
        }
        return out;
    }
}
