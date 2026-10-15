package com.devpbara.devdata;

import com.devpbara.document.domain.Document;
import com.devpbara.document.repository.DocumentRepository;
import com.devpbara.infrastructure.storage.FileStorage;
import com.devpbara.spec.domain.Spec;
import com.devpbara.spec.domain.SpecPosition;
import com.devpbara.spec.repository.SpecRepository;
import java.awt.BasicStroke;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import javax.imageio.ImageIO;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 개발용 샘플 데이터 (T1-02). {@code devpbara.seed.enabled=true}(local 프로필)이고 문서가 하나도 없을 때만 동작한다.
 * 페이지 이미지(PNG)도 생성해 FileStorage에 저장하므로 바로 뷰어 개발에 쓸 수 있다.
 */
@Component
@ConditionalOnProperty(name = "devpbara.seed.enabled", havingValue = "true")
@RequiredArgsConstructor
public class SampleDataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SampleDataSeeder.class);

    private static final int WIDTH = 1280;
    private static final int HEIGHT = 720;
    private static final int PAGE_COUNT = 3;

    private record SampleSpec(int page, String name, String description, SpecPosition position) {
    }

    private static final List<SampleSpec> SAMPLE_SPECS = List.of(
            new SampleSpec(1, "로그인 버튼", "아이디/비밀번호 미입력 시 버튼 비활성화",
                    new SpecPosition(0.10, 0.30, 0.40, 0.45)),
            new SampleSpec(1, "비밀번호 찾기 링크", null,
                    new SpecPosition(0.55, 0.60, 0.85, 0.70)),
            new SampleSpec(2, "장바구니 쿠폰 중복 적용 제한", "타임세일 상품이 포함된 경우 등급 쿠폰은 비활성화 처리함",
                    new SpecPosition(0.12, 0.35, 0.48, 0.60)));

    private final DocumentRepository documentRepository;
    private final SpecRepository specRepository;
    private final FileStorage fileStorage;
    private final Clock clock;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!documentRepository.isEmpty()) {
            log.info("[seed] 문서가 이미 있어 샘플 데이터를 만들지 않습니다.");
            return;
        }
        LocalDateTime now = LocalDateTime.now(clock);

        Document document = Document.create(documentRepository.nextId(), "샘플_화면정의서_v1.0", null, now);
        for (int pageNumber = 1; pageNumber <= PAGE_COUNT; pageNumber++) {
            String key = "documents/%s/page-%d.png".formatted(document.getId(), pageNumber);
            fileStorage.save(key, new ByteArrayInputStream(renderPage(pageNumber)));
            document.addPage(key, WIDTH, HEIGHT, now);
        }
        documentRepository.save(document);

        for (SampleSpec sample : SAMPLE_SPECS) {
            specRepository.save(Spec.create(specRepository.nextId(), document.getId(), sample.page(),
                    sample.name(), sample.description(), sample.position(), null, now));
        }
        log.info("[seed] 샘플 문서 {} ({}페이지, 핀 {}개) 생성", document.getId(), PAGE_COUNT, SAMPLE_SPECS.size());
    }

    /** 페이지 번호와 샘플 핀 위치에 회색 박스를 그린 PNG. */
    private static byte[] renderPage(int pageNumber) {
        BufferedImage image = new BufferedImage(WIDTH, HEIGHT, BufferedImage.TYPE_INT_RGB);
        Graphics2D g = image.createGraphics();
        try {
            g.setColor(new Color(0xF4F4F5));
            g.fillRect(0, 0, WIDTH, HEIGHT);
            g.setColor(new Color(0x3F3F46));
            g.setFont(new Font(Font.SANS_SERIF, Font.BOLD, 48));
            g.drawString("Sample page " + pageNumber, 60, 100);

            g.setStroke(new BasicStroke(3));
            g.setColor(new Color(0xA1A1AA));
            SAMPLE_SPECS.stream().filter(s -> s.page() == pageNumber).forEach(s -> {
                SpecPosition p = s.position();
                g.drawRect((int) (p.x1() * WIDTH), (int) (p.y1() * HEIGHT),
                        (int) ((p.x2() - p.x1()) * WIDTH), (int) ((p.y2() - p.y1()) * HEIGHT));
            });
        } finally {
            g.dispose();
        }
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            ImageIO.write(image, "png", out);
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
