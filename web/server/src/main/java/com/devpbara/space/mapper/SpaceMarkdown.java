package com.devpbara.space.mapper;

import com.devpbara.common.error.BusinessException;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.domain.SpaceBlock.Type;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;
import org.commonmark.node.BulletList;
import org.commonmark.node.Code;
import org.commonmark.node.FencedCodeBlock;
import org.commonmark.node.HardLineBreak;
import org.commonmark.node.Heading;
import org.commonmark.node.IndentedCodeBlock;
import org.commonmark.node.LinkReferenceDefinition;
import org.commonmark.node.ListBlock;
import org.commonmark.node.Node;
import org.commonmark.node.OrderedList;
import org.commonmark.node.Paragraph;
import org.commonmark.node.SourceSpan;
import org.commonmark.parser.IncludeSourceSpans;
import org.commonmark.parser.Parser;

/** Converts Markdown at the boundary; blocks and their IDs are the saved representation. */
public final class SpaceMarkdown {

    private static final Parser PARSER = Parser.builder()
            .includeSourceSpans(IncludeSourceSpans.BLOCKS_AND_INLINES).build();
    private static final Pattern EMBED = Pattern.compile(
            "!\\[\\[spec:(SPEC-[1-9]\\d{0,18})(?:\\|([^\\[\\]|\\r\\n]{1,100}))?\\]\\]");

    private SpaceMarkdown() {
    }

    public static List<SpaceBlock> parse(String markdown) {
        if (markdown.length() > SpaceBlock.MAX_TEXT) {
            throw BusinessException.invalidInput("Markdown 본문은 50,000자까지 입력할 수 있습니다.");
        }
        String normalized = markdown.replace("\r\n", "\n").replace('\r', '\n');
        Node document = PARSER.parse(normalized);
        // Reference definitions can be shared across blocks; keep that document together.
        if (hasReferenceDefinition(document)) {
            return List.of(block(Type.MARKDOWN, normalized, null, null, null, null));
        }

        List<SpaceBlock> blocks = new ArrayList<>();
        for (Node node = document.getFirstChild(); node != null; node = node.getNext()) {
            if (node instanceof ListBlock list && appendList(blocks, list, normalized)) continue;
            if (node instanceof Paragraph && appendParagraph(blocks, node, normalized)) continue;
            blocks.add(parseBlock(node, normalized));
        }
        if (blocks.size() > SpaceBlock.MAX_BLOCKS) {
            return List.of(block(Type.MARKDOWN, normalized, null, null, null, null));
        }
        return List.copyOf(blocks);
    }

    private static SpaceBlock parseBlock(Node node, String markdown) {
        if (node instanceof Heading heading) {
            return block(Type.HEADING, inlineText(heading, markdown), heading.getLevel(), null, null, null);
        }
        if (node instanceof FencedCodeBlock code && code.getInfo().length() <= 100) {
            return block(Type.CODE, trimCodeEnd(code.getLiteral()), null, null, code.getInfo(), null);
        }
        if (node instanceof IndentedCodeBlock code) {
            return block(Type.CODE, trimCodeEnd(code.getLiteral()), null, null, null, null);
        }
        return block(Type.MARKDOWN, source(node, markdown), null, null, null, null);
    }

    private static boolean appendParagraph(List<SpaceBlock> blocks, Node paragraph, String markdown) {
        if (hasMultilineInline(paragraph)) return false;
        var spans = paragraph.getSourceSpans();
        int from = 0;
        for (int i = 0; i < spans.size(); i++) {
            var embed = EMBED.matcher(lineText(spans.get(i), markdown).strip());
            if (!embed.matches() || !fitsSpecId(embed.group(1))) continue;
            if (from < i) appendTextBlock(blocks, spans.subList(from, i), markdown);
            String label = embed.group(2);
            blocks.add(block(Type.SPEC, embed.group(1), null, null, null,
                    label == null || label.isBlank() ? null : label.strip()));
            from = i + 1;
        }
        if (from < spans.size()) appendTextBlock(blocks, spans.subList(from, spans.size()), markdown);
        return true;
    }

    private static void appendTextBlock(List<SpaceBlock> blocks, List<SourceSpan> spans, String markdown) {
        blocks.add(block(Type.PARAGRAPH, inlineText(spans, markdown), null, null, null, null));
    }

    private static boolean appendList(List<SpaceBlock> blocks, ListBlock list, String markdown) {
        List<SpaceBlock> items = new ArrayList<>();
        Integer start = list instanceof OrderedList ordered ? ordered.getMarkerStartNumber() : null;
        Type type = list instanceof BulletList ? Type.BULLET : Type.NUMBERED;
        for (Node item = list.getFirstChild(); item != null; item = item.getNext()) {
            Node paragraph = item.getFirstChild();
            if (!(paragraph instanceof Paragraph) || paragraph.getNext() != null || hasMultilineInline(paragraph)) {
                return false;
            }
            items.add(block(type, inlineText(paragraph, markdown), null, start, null, null));
            start = null;
        }
        blocks.addAll(items);
        return true;
    }

    private static boolean hasMultilineInline(Node parent) {
        for (Node child = parent.getFirstChild(); child != null; child = child.getNext()) {
            if (child instanceof HardLineBreak && !(parent instanceof Paragraph)
                    || child instanceof Code && child.getSourceSpans().size() > 1
                    || hasMultilineInline(child)) return true;
        }
        return false;
    }

    private static boolean hasReferenceDefinition(Node node) {
        for (Node child = node.getFirstChild(); child != null; child = child.getNext()) {
            if (child instanceof LinkReferenceDefinition || hasReferenceDefinition(child)) return true;
        }
        return false;
    }

    private static String source(Node node, String markdown) {
        List<SourceSpan> spans = node.getSourceSpans();
        if (spans.isEmpty()) return "";
        SourceSpan first = spans.getFirst();
        SourceSpan last = spans.getLast();
        return markdown.substring(first.getInputIndex(), last.getInputIndex() + last.getLength());
    }

    private static String inlineText(Node node, String markdown) {
        if (node instanceof Heading) {
            // The children's spans exclude the ATX or setext heading markers.
            List<SourceSpan> children = new ArrayList<>();
            for (Node child = node.getFirstChild(); child != null; child = child.getNext()) {
                children.addAll(child.getSourceSpans());
            }
            if (children.isEmpty()) return "";
            int start = children.getFirst().getInputIndex();
            SourceSpan end = children.getLast();
            return markdown.substring(start, end.getInputIndex() + end.getLength()).replace('\n', ' ');
        }
        return inlineText(node.getSourceSpans(), markdown);
    }

    private static String inlineText(List<SourceSpan> spans, String markdown) {
        StringBuilder text = new StringBuilder();
        for (int i = 0; i < spans.size(); i++) {
            String line = lineText(spans.get(i), markdown);
            if (i == spans.size() - 1) {
                text.append(line.stripTrailing());
            } else if (line.endsWith("  ")) {
                text.append(line.stripTrailing()).append('\n');
            } else if (endsWithUnescapedBackslash(line)) {
                text.append(line, 0, line.length() - 1).append('\n');
            } else {
                text.append(line.stripTrailing()).append(' ');
            }
        }
        return text.toString();
    }

    private static String lineText(SourceSpan span, String markdown) {
        return markdown.substring(span.getInputIndex(), span.getInputIndex() + span.getLength());
    }

    private static boolean endsWithUnescapedBackslash(String line) {
        int end = line.length() - 1;
        while (end >= 0 && line.charAt(end) == '\\') end--;
        return (line.length() - 1 - end) % 2 == 1;
    }

    private static boolean fitsSpecId(String specId) {
        String number = specId.substring(5);
        return number.length() < 19 || number.compareTo(Long.toString(Long.MAX_VALUE)) <= 0;
    }

    private static String trimCodeEnd(String code) {
        return code.endsWith("\n") ? code.substring(0, code.length() - 1) : code;
    }

    private static SpaceBlock block(Type type, String text, Integer level, Integer start, String language, String label) {
        return new SpaceBlock(UUID.randomUUID(), type, text, level, start, language, label);
    }

    public static String export(List<SpaceBlock> blocks) {
        StringBuilder markdown = new StringBuilder();
        Type previous = null;
        for (SpaceBlock block : blocks) {
            boolean list = block.type() == Type.BULLET || block.type() == Type.NUMBERED;
            if (previous != null) {
                if (block.type() == Type.NUMBERED && previous == Type.NUMBERED && block.start() != null) {
                    markdown.append("\n\n<!-- -->\n\n");
                } else {
                    markdown.append(list && previous == block.type() ? "\n" : "\n\n");
                }
            }
            markdown.append(exportBlock(block));
            previous = block.type();
        }
        return markdown.toString();
    }

    private static String exportBlock(SpaceBlock block) {
        String text = block.text();
        return switch (block.type()) {
            case PARAGRAPH -> text.replace("\n", "  \n");
            case HEADING -> "#".repeat(block.level()) + " " + text.replace("\n", " ");
            case BULLET -> listItem("- ", text);
            case NUMBERED -> listItem((block.start() == null ? 1 : block.start()) + ". ", text);
            case CODE -> {
                String info = block.language() == null ? "" : block.language();
                char marker = info.contains("`") ? '~' : '`';
                String fence = String.valueOf(marker).repeat(fenceLength(marker, text));
                yield fence + (info.isBlank() ? "" : " " + info) + "\n" + text + "\n" + fence;
            }
            case SPEC -> "![[spec:" + text + (block.label() == null ? "" : "|" + block.label()) + "]]";
            case MARKDOWN -> text;
        };
    }

    private static String listItem(String prefix, String text) {
        return prefix + text.replace("\n", "  \n" + " ".repeat(prefix.length()));
    }

    private static int fenceLength(char marker, String text) {
        int length = 3;
        int run = 0;
        for (int i = 0; i < text.length(); i++) {
            run = text.charAt(i) == marker ? run + 1 : 0;
            length = Math.max(length, run + 1);
        }
        return length;
    }
}
