package db.migration;

import com.devpbara.space.mapper.SpaceMarkdown;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;
import tools.jackson.databind.json.JsonMapper;

public class V8__backfill_space_blocks extends BaseJavaMigration {

    @Override
    public void migrate(Context context) throws Exception {
        var json = JsonMapper.builder().build();
        var connection = context.getConnection();
        try (var read = connection.prepareStatement("""
                SELECT id, body FROM spaces WHERE id > ? AND blocks IS NULL ORDER BY id LIMIT 100
                """);
             var write = connection.prepareStatement("UPDATE spaces SET blocks = ? WHERE id = ?")) {
            String lastId = "";
            while (true) {
                read.setString(1, lastId);
                String previousId = lastId;
                try (var rows = read.executeQuery()) {
                    while (rows.next()) {
                        lastId = rows.getString("id");
                        write.setString(1, json.writeValueAsString(SpaceMarkdown.parse(rows.getString("body"))));
                        write.setString(2, lastId);
                        write.addBatch();
                    }
                }
                if (lastId.equals(previousId)) break;
                write.executeBatch();
            }
        }
    }
}
