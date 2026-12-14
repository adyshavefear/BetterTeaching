package br.com.betterteaching.infra;

import org.springframework.dao.DataAccessException;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class StatusController {
    private final JdbcTemplate jdbc;

    StatusController(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    record Status(boolean ready) {}

    @GetMapping("/api/v1/status")
    ResponseEntity<Status> status() {
        try {
            jdbc.queryForObject("SELECT COUNT(*) FROM TB_BT_TURMA WHERE 1=0", Long.class);
            return ResponseEntity.ok(new Status(true));
        } catch (DataAccessException error) {
            return ResponseEntity.status(503).body(new Status(false));
        }
    }
}
