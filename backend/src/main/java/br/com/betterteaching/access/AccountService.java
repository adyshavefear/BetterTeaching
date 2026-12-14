package br.com.betterteaching.access;

import java.security.Principal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AccountService {
    private final JdbcTemplate db;

    AccountService(JdbcTemplate db) {
        this.db = db;
    }

    record Account(long id, String login, String perfil, LocalDate validade, boolean suspensa, long versao) {
        public boolean isAtiva() {
            return !suspensa && validade != null && !validade.isBefore(LocalDate.now(ZoneId.of("America/Sao_Paulo")));
        }
    }
    List<Account> accounts(String condition,Object... params) {
        return db.query("""
            SELECT u.ID_USUARIO,u.CD_EXTERNO,u.FL_PERFIL,a.DT_VALIDADE,a.FL_SUSPENSA,a.NU_VERSAO
            FROM TB_BT_USUARIO u LEFT JOIN TB_BT_ASSINATURA a ON u.ID_USUARIO=a.ID_USUARIO
            WHERE u.NM_PROVEDOR='local' AND
            """ + condition + " ORDER BY u.CD_EXTERNO", (rs,i) -> new Account(
                rs.getLong(1),rs.getString(2),rs.getString(3),
                rs.getDate(4)==null ? null : rs.getDate(4).toLocalDate(),
                "S".equals(rs.getString(5)),rs.getLong(6)),params);
    }

    Account current(Principal principal) {
        return accounts("u.CD_EXTERNO=?",principal.getName()).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    public long owner(Principal principal) {
        Account user=current(principal);
        if (!user.isAtiva() || !"PROFESSOR".equals(user.perfil())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return user.id();
    }

}
