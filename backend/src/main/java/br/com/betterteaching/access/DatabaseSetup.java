package br.com.betterteaching.access;

import org.flywaydb.core.Flyway;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

/** Executado pelo comando migrate, sem iniciar o servidor HTTP. */
public final class DatabaseSetup {
    private DatabaseSetup() {}

    public static void migrate() {
        var source = new DriverManagerDataSource(System.getenv("BT_DB_URL"), "BT_APP",
                System.getenv("BT_DB_PASSWORD"));
        Flyway.configure().dataSource(source).cleanDisabled(true).validateOnMigrate(true).load().migrate();
        var db = new JdbcTemplate(source);
        if (db.queryForObject("SELECT COUNT(*) FROM TB_BT_USUARIO WHERE FL_PERFIL='ADMIN'", Integer.class) == 0) {
            String password = System.getenv("BT_ADMIN_PASSWORD");
            if (!PasswordController.valid(password) || password.length() < 16)
                throw new IllegalStateException("Confira a senha inicial do administrador");
            db.update("INSERT INTO TB_BT_USUARIO (NM_PROVEDOR,CD_EXTERNO,FL_PERFIL,DS_HASH) VALUES ('local','admin','ADMIN',?)",
                    new BCryptPasswordEncoder(12).encode(password));
        }
    }
}
