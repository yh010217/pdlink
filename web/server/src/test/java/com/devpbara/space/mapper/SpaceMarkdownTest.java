package com.devpbara.space.mapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.devpbara.common.error.BusinessException;
import com.devpbara.space.domain.Space;
import com.devpbara.space.domain.SpaceBlock;
import com.devpbara.space.domain.SpaceBlock.Type;
import java.util.List;
import org.junit.jupiter.api.Test;

class SpaceMarkdownTest {

    @Test
    void standaloneEmbedsHaveDistinctIdsAndPlainMentionsStayInTheParagraph() {
        var blocks = SpaceMarkdown.parse("""
                앞 문장의 [[spec:SPEC-12|표시 이름]]은 링크입니다.
                ![[spec:SPEC-37|환불 규칙]]
                ![[spec:SPEC-37]]
                이어지는 문장입니다.
                """);

        assertThat(blocks).extracting(SpaceBlock::type)
                .containsExactly(Type.PARAGRAPH, Type.SPEC, Type.SPEC, Type.PARAGRAPH);
        assertThat(blocks.get(0).text()).contains("[[spec:SPEC-12|표시 이름]]");
        assertThat(blocks.get(1).label()).isEqualTo("환불 규칙");
        assertThat(blocks.get(1).id()).isNotEqualTo(blocks.get(2).id());
    }

    @Test
    void importsHardBreaksAndKeepsEmbedSyntaxInsideCode() {
        var blocks = SpaceMarkdown.parse("첫 줄\\\r\n둘째 줄\r\n같은 문단\r\n\r\n"
                + "```md\r\n![[spec:SPEC-37]]\r\n```\r\n");

        assertThat(blocks).extracting(SpaceBlock::type).containsExactly(Type.PARAGRAPH, Type.CODE);
        assertThat(blocks.get(0).text()).isEqualTo("첫 줄\n둘째 줄 같은 문단");
        assertThat(blocks.get(1).text()).isEqualTo("![[spec:SPEC-37]]");
        assertThat(SpaceMarkdown.parse(SpaceMarkdown.export(blocks))).extracting(SpaceBlock::text)
                .containsExactlyElementsOf(blocks.stream().map(SpaceBlock::text).toList());
    }

    @Test
    void specReplacementRequiresANewIdButChangingTheLabelDoesNot() {
        SpaceBlock card = SpaceMarkdown.parse("![[spec:SPEC-37]]").getFirst();
        Space previous = Space.create("환불", List.of(card));
        var relabeled = new SpaceBlock(card.id(), Type.SPEC, card.text(), null, null, null, "새 이름");
        previous.validateChangesTo(new Space(previous.id(), previous.title(), List.of(relabeled), 1));

        var retargeted = new SpaceBlock(card.id(), Type.SPEC, "SPEC-51", null, null, null, null);
        Space updated = new Space(previous.id(), previous.title(), List.of(retargeted), 1);
        assertThatThrownBy(() -> previous.validateChangesTo(updated)).isInstanceOf(BusinessException.class);
    }
}
