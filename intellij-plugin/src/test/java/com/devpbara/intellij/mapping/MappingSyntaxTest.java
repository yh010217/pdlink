package com.devpbara.intellij.mapping;

import org.junit.jupiter.api.Test;
import java.nio.file.*;
import java.util.*;
import java.util.regex.Pattern;
import static org.junit.jupiter.api.Assertions.*;

/** Common vectors from tasks/spec-link-file-format.md; pure Java, no IDE process. */
class MappingSyntaxTest {
    private String sample(String language) throws Exception {
        String document = Files.readString(Path.of("../tasks/spec-link-file-format.md"));
        var matcher = Pattern.compile("```" + language + "\\r?\\n([\\s\\S]*?)\\r?\\n```").matcher(document);
        assertTrue(matcher.find());
        return matcher.group(1);
    }
    private List<String> declarations(String language, String source) {
        return MappingSyntax.list(language, source).stream().map(d -> d.symbol() + "@" + d.line()).toList();
    }
    @Test void javaDeclarations() throws Exception {
        String source = sample("java");
        assertEquals(List.of("OrderService@6", "OrderService#MSG@7", "OrderService#limit@8", "OrderService#OrderService(int)@10",
                "OrderService#applyCoupon(Order, Coupon)@15", "OrderService#applyCoupon(Order, List)@20", "OrderService#group(List, int...)@24",
                "OrderService.Policy@28", "OrderService.Policy#allows(Order)@29", "OrderService.Kind@32", "OrderService.Kind#A@33", "OrderService.Kind#B@34", "OrderService.Kind#Kind(int)@35", "OrderService#run()@38"), declarations("java", source));
        var ds = MappingSyntax.list("java", source);
        assertEquals("AMBIGUOUS", MappingSyntax.resolve("java", ds, "OrderService#applyCoupon").status());
        assertEquals(20, MappingSyntax.resolve("java", ds, "OrderService#applyCoupon(Order,List<Coupon>)").line());
        assertEquals("OrderService#group", MappingSyntax.forMapping("java", ds, ds.stream().filter(d -> d.line() == 24).findFirst().orElseThrow()));
        for (String symbol : List.of("OrderService.Kind#size()", "OrderService#compute(int)", "OrderService#fake()", "Policy", "OrderService#group(List)"))
            assertEquals("SYMBOL_NOT_FOUND", MappingSyntax.resolve("java", ds, symbol).status(), symbol);
    }
    @Test void jsAndTsDeclarations() throws Exception {
        String source = sample("ts");
        var expected = List.of("MAX@4", "label@5", "applyCoupon@7", "useCoupon@12", "OrderService@16", "OrderService.limit@17",
                "OrderService.constructor@18", "OrderService.create@19", "OrderService.apply@20", "OrderService.handle@24", "OrderService.size@25", "OrderService.size@26", "Coupon@29", "Id@30", "overload@31", "overload@32", "overload@33");
        assertEquals(expected, declarations("ts", source)); assertEquals(expected, declarations("js", source));
        var ds = MappingSyntax.list("ts", source);
        assertEquals(25, MappingSyntax.resolve("ts", ds, "OrderService.size").line());
        assertEquals(31, MappingSyntax.resolve("ts", ds, "overload").line());
        for (String symbol : List.of("inner", "fake", "Fake", "OrderService.compute", "Coupon.id"))
            assertEquals("SYMBOL_NOT_FOUND", MappingSyntax.resolve("ts", ds, symbol).status(), symbol);
    }
    @Test void pythonDeclarations() throws Exception {
        String source = sample("python");
        assertEquals(List.of("DOC@5", "MAX_COUPON_COUNT@8", "apply_coupon@11", "Alias@18", "fetch@20", "OrderService@23", "OrderService.limit@24", "OrderService.__init__@26", "OrderService.create@30", "OrderService.Policy@33", "OrderService.Policy.allows@34", "apply_coupon@37"), declarations("python", source));
        var ds = MappingSyntax.list("python", source);
        for (String symbol : List.of("inner", "total", "a", "OrderService.count", "fake", "fake2"))
            assertEquals("SYMBOL_NOT_FOUND", MappingSyntax.resolve("python", ds, symbol).status(), symbol);
        assertEquals(11, MappingSyntax.resolve("python", ds, "apply_coupon").line());
    }
    @Test void jsonEditsPreserveUnknownFieldsAndInvalidEntries() {
        String text = "{\"custom\":true,\"links\":[{\"spec\":\"SPEC-1\",\"file\":\"A.java\",\"tag\":3},null]}";
        var link = new MappingFile.Link("SPEC-2", "B.java", "B#run", "note", 1);
        String edited = MappingFile.edit(text, link, false);
        assertTrue(edited.contains("\"custom\": true")); assertTrue(edited.contains("\"tag\": 3"));
        assertEquals(2, MappingFile.parse(edited).links().size());
        assertEquals(1, MappingFile.parse(edited).issues().size());
        assertEquals(1, MappingFile.parse(MappingFile.edit(edited, link, true)).links().size());
        assertNotNull(MappingFile.parse("{broken").error());
        assertNotNull(MappingFile.parse("{\"version\":2}").error());
        assertEquals("java", MappingFile.language("java.order.json"));
        assertNull(MappingFile.language("kotlin.json"));
        assertFalse(MappingFile.allows("java", "app.ts"));
    }
}
