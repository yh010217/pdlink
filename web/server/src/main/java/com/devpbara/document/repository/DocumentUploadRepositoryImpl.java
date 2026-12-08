package com.devpbara.document.repository;

import com.devpbara.document.domain.DocId;
import jakarta.persistence.EntityManager;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Repository
@RequiredArgsConstructor
public class DocumentUploadRepositoryImpl implements DocumentUploadRepository {

    private static final TypeReference<List<String>> FILE_NAMES = new TypeReference<>() {};
    private static final String DUE_FOR_PROCESSING = """
            upload_next_action_at <= CURRENT_TIMESTAMP(6) AND processing_status IN ('PENDING', 'PROCESSING')
            """;

    private final EntityManager entityManager;
    private final JdbcClient jdbcClient;
    private final JsonMapper json;

    @Override
    public void enqueue(DocId id, List<String> fileNames) {
        // 문서 INSERT를 먼저 반영하되, 처리 접수까지 같은 트랜잭션에서 커밋한다.
        entityManager.flush();
        jdbcClient.sql("""
                UPDATE documents SET processing_status = 'PENDING',
                    upload_file_names = :names, upload_next_action_at = CURRENT_TIMESTAMP(6)
                WHERE id = :id
                """).param("id", id.value()).param("names", json.writeValueAsString(fileNames)).update();
    }

    @Override
    public Optional<Claim> claimNext() {
        Optional<Sources> next = jdbcClient.sql("""
                SELECT id, upload_file_names FROM documents WHERE
                """ + DUE_FOR_PROCESSING + " ORDER BY upload_next_action_at, id LIMIT 1")
                .query((row, number) -> sources(row.getLong(1), row.getString(2))).optional();
        return next.flatMap(source -> {
            String token = UUID.randomUUID().toString();
            int claimed = jdbcClient.sql("""
                    UPDATE documents SET processing_status = 'PROCESSING', upload_claim_token = :token,
                        upload_next_action_at = CURRENT_TIMESTAMP(6) + INTERVAL 10 MINUTE
                    WHERE id = :id AND
                    """ + DUE_FOR_PROCESSING)
                    .param("id", source.id().value()).param("token", token).update();
            return claimed == 1 ? Optional.of(new Claim(source, token)) : Optional.empty();
        });
    }

    @Override
    public boolean markReady(Claim claim) {
        return jdbcClient.sql("""
                UPDATE documents SET processing_status = 'READY', upload_claim_token = NULL,
                    upload_next_action_at = CURRENT_TIMESTAMP(6)
                WHERE id = :id AND upload_claim_token = :token AND deleted_at IS NULL
                """).param("id", claim.sources().id().value()).param("token", claim.token()).update() == 1;
    }

    @Override
    public void markFailed(Claim claim, String message) {
        jdbcClient.sql("""
                UPDATE documents SET processing_status = 'FAILED', processing_error = :message,
                    upload_claim_token = NULL, upload_next_action_at = CURRENT_TIMESTAMP(6)
                WHERE id = :id AND upload_claim_token = :token
                """).param("id", claim.sources().id().value()).param("token", claim.token())
                .param("message", message).update();
    }

    @Override
    public List<Sources> findSourcesToCleanUp() {
        return jdbcClient.sql("""
                SELECT id, upload_file_names FROM documents
                WHERE upload_next_action_at <= CURRENT_TIMESTAMP(6) AND processing_status IN ('READY', 'FAILED')
                ORDER BY upload_next_action_at, id LIMIT 10
                """).query((row, number) -> sources(row.getLong(1), row.getString(2))).list();
    }

    @Override
    public void markSourcesCleaned(DocId id) {
        jdbcClient.sql("""
                UPDATE documents SET upload_file_names = NULL, upload_next_action_at = NULL
                WHERE id = :id
                """).param("id", id.value()).update();
    }

    @Override
    public void postponeCleanup(DocId id) {
        jdbcClient.sql("""
                UPDATE documents SET upload_next_action_at = CURRENT_TIMESTAMP(6) + INTERVAL 1 MINUTE
                WHERE id = :id AND upload_file_names IS NOT NULL
                """).param("id", id.value()).update();
    }

    private Sources sources(long id, String names) {
        return new Sources(DocId.of(id), json.readValue(names, FILE_NAMES));
    }
}
