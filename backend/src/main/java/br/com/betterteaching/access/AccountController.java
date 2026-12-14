package br.com.betterteaching.access;

import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.*;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1")
class AccountController {
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder;

    AccountController(JdbcTemplate db, BCryptPasswordEncoder encoder) {
        this.db = db;
        this.encoder = encoder;
    }

    record Account(long id, String login, String perfil, LocalDate validade, boolean suspensa, long versao) {
        public boolean isAtiva() {
            return !suspensa && validade != null && !validade.isBefore(LocalDate.now(ZoneId.of("America/Sao_Paulo")));
        }
    }
    record Teacher(String login, String senha, LocalDate validade) {}
    record Subscription(LocalDate validade, boolean suspensa, long versao) {}
    record Classroom(String nome, int ano) {}

    @GetMapping("/csrf")
    Map<String,String> csrf(CsrfToken token) { return Map.of("token",token.getToken()); }

    private List<Account> accounts(String condition,Object... params) {
        return db.query("""
            SELECT u.ID_USUARIO,u.CD_EXTERNO,u.FL_PERFIL,a.DT_VALIDADE,a.FL_SUSPENSA,a.NU_VERSAO
            FROM TB_BT_USUARIO u LEFT JOIN TB_BT_ASSINATURA a ON u.ID_USUARIO=a.ID_USUARIO
            WHERE u.NM_PROVEDOR='local' AND
            """ + condition + " ORDER BY u.CD_EXTERNO", (rs,i) -> new Account(
                rs.getLong(1),rs.getString(2),rs.getString(3),
                rs.getDate(4)==null ? null : rs.getDate(4).toLocalDate(),
                "S".equals(rs.getString(5)),rs.getLong(6)),params);
    }

    @GetMapping("/conta")
    Account current(Principal principal) {
        return accounts("u.CD_EXTERNO=?",principal.getName()).stream().findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    @GetMapping("/admin/professores")
    List<Account> teachers() { return accounts("u.FL_PERFIL='PROFESSOR'"); }

    @ExceptionHandler(DuplicateKeyException.class)
    @ResponseStatus(HttpStatus.CONFLICT)
    void duplicate() {}

    @PostMapping("/admin/professores")
    @Transactional
    @ResponseStatus(HttpStatus.CREATED)
    void create(@RequestBody Teacher teacher) {
        if (teacher.login()==null || !teacher.login().matches("[a-z0-9._-]{3,40}") || teacher.login().equals("admin")
                || teacher.senha()==null || teacher.senha().isBlank() || teacher.senha().length()<12
                || teacher.senha().getBytes(StandardCharsets.UTF_8).length>72 || teacher.validade()==null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO TB_BT_USUARIO (NM_PROVEDOR,CD_EXTERNO,DS_HASH) VALUES ('local',?,?)",
                teacher.login(),encoder.encode(teacher.senha()));
        db.update("""
            INSERT INTO TB_BT_ASSINATURA (ID_USUARIO,DT_VALIDADE)
            SELECT ID_USUARIO,? FROM TB_BT_USUARIO WHERE NM_PROVEDOR='local' AND CD_EXTERNO=?
            """, java.sql.Date.valueOf(teacher.validade()),teacher.login());
    }

    @PutMapping("/admin/professores/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void update(@PathVariable long id,@RequestBody Subscription subscription) {
        if (subscription.validade()==null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        int changed = db.update("""
            UPDATE TB_BT_ASSINATURA SET DT_VALIDADE=?,FL_SUSPENSA=?,NU_VERSAO=NU_VERSAO+1
            WHERE ID_USUARIO=? AND NU_VERSAO=?
            """,java.sql.Date.valueOf(subscription.validade()),subscription.suspensa()?"S":"N",id,subscription.versao());
        if (changed!=1) throw new ResponseStatusException(HttpStatus.CONFLICT);
    }

    private long owner(Principal principal) {
        Account user=current(principal);
        if (!user.isAtiva() || !"PROFESSOR".equals(user.perfil())) throw new ResponseStatusException(HttpStatus.FORBIDDEN);
        return user.id();
    }

    @GetMapping("/turmas")
    List<Classroom> classes(Principal principal) {
        return db.query("SELECT NM_TURMA,NU_ANO FROM TB_BT_TURMA WHERE ID_USUARIO=? ORDER BY NU_ANO DESC,NM_TURMA",
            (rs,i)->new Classroom(rs.getString(1),rs.getInt(2)),owner(principal));
    }

    @PostMapping("/turmas")
    @ResponseStatus(HttpStatus.CREATED)
    void add(Principal principal,@RequestBody Classroom turma) {
        long id=owner(principal);
        if (turma.nome()==null || turma.nome().isBlank() || turma.nome().length()>60 || turma.ano()<1900 || turma.ano()>9999)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO TB_BT_TURMA (ID_USUARIO,CD_ORIGEM,NM_TURMA,NU_ANO) VALUES (?,?,?,?)",
            id,UUID.randomUUID().toString(),turma.nome().strip(),turma.ano());
    }
}
