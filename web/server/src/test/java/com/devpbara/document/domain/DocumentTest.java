package com.devpbara.document.domain;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.devpbara.common.error.BusinessException;
import com.devpbara.common.error.ErrorCode;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;

class DocumentTest {

    static final LocalDateTime NOW = LocalDateTime.of(2026, 10, 15, 12, 0);

    @Test
    void 페이지는_1부터_연속_번호로_추가된다() {
        Document document = Document.create(DocId.of(1), "  화면정의서  ", null, NOW);

        document.addPage("a.png", 100, 200, NOW);
        Page second = document.addPage("b.png", 100, 200, NOW);

        assertThat(document.getTitle()).isEqualTo("화면정의서");
        assertThat(second.pageNumber()).isEqualTo(2);
        assertThat(document.totalPages()).isEqualTo(2);
        assertThat(document.findPage(3)).isEmpty();
    }

    @Test
    void 삭제된_문서는_수정할_수_없다() {
        Document document = Document.create(DocId.of(1), "문서", null, NOW);
        document.delete(NOW);

        assertThatThrownBy(() -> document.addPage("a.png", 1, 1, NOW))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.errorCode()).isEqualTo(ErrorCode.DOCUMENT_DELETED));
    }

    @Test
    void 문서_ID_문자열을_해석한다() {
        assertThat(DocId.parse("DOC-55")).isEqualTo(DocId.of(55));
        assertThat(DocId.of(55)).hasToString("DOC-55");
        assertThatThrownBy(() -> DocId.parse("SPEC-1")).isInstanceOf(BusinessException.class);
    }
}
