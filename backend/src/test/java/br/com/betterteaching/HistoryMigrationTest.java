package br.com.betterteaching;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import static org.assertj.core.api.Assertions.*;

class HistoryMigrationTest {
    @Test void preservesExistingEventAndRejectsMismatchedClassroom() {
        var ds = new DriverManagerDataSource("jdbc:h2:mem:history;MODE=Oracle;DB_CLOSE_DELAY=-1", "sa", "");
        Flyway.configure().dataSource(ds).target("3").load().migrate();
        var db = new JdbcTemplate(ds);
        db.update("INSERT INTO TB_BT_USUARIO (NM_PROVEDOR,CD_EXTERNO) VALUES ('teste','prof')");
        for (String name : new String[]{"A", "B"}) {
            db.update("INSERT INTO TB_BT_TURMA (ID_USUARIO,CD_ORIGEM,NM_TURMA,NU_ANO) VALUES (1,?,?,2026)",name,name);
        }
        db.update("INSERT INTO TB_BT_MATRICULA (ID_TURMA,CD_ALUNO,NU_CHAMADA) VALUES (1,'aluno',1)");
        db.update("INSERT INTO TB_BT_HISTORICO (ID_MATRICULA,ID_AUTOR,DS_CAMPO,VL_NOVO) VALUES (1,1,'A1','0')");
        Flyway.configure().dataSource(ds).load().migrate();
        assertThat(db.queryForObject("SELECT ID_TURMA FROM TB_BT_HISTORICO WHERE ID_EVENTO=1 AND VL_NOVO='0'", Long.class))
            .isEqualTo(1L);
        assertThatThrownBy(() -> db.update("UPDATE TB_BT_HISTORICO SET ID_TURMA=2"))
            .isInstanceOf(DataIntegrityViolationException.class);
    }
}
