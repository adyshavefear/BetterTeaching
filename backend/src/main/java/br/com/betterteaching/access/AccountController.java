package br.com.betterteaching.access;

import java.nio.charset.StandardCharsets;
import java.security.Principal;
import java.time.LocalDate;
import br.com.betterteaching.access.AccountService.Account;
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
    private final AccountService service;
    private final JdbcTemplate db;
    private final BCryptPasswordEncoder encoder;

    AccountController(JdbcTemplate db, BCryptPasswordEncoder encoder, AccountService service) {
        this.service = service;
        this.db = db;
        this.encoder = encoder;
    }

    record Teacher(String login, String senha, LocalDate validade) {}
    record Subscription(LocalDate validade, boolean suspensa, long versao) {}
    record Classroom(String nome, int ano, String codigo) {}

    @GetMapping("/csrf")
    Map<String,String> csrf(CsrfToken token) { return Map.of("token",token.getToken()); }

    @GetMapping("/conta")
    Account current(Principal principal) { return service.current(principal); }

    @GetMapping("/admin/professores")
    List<Account> teachers() { return service.accounts("u.FL_PERFIL='PROFESSOR'"); }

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

    @GetMapping("/turmas")
    List<Classroom> classes(Principal principal) {
        return db.query("SELECT NM_TURMA,NU_ANO,CD_ORIGEM FROM TB_BT_TURMA WHERE ID_USUARIO=? ORDER BY NU_ANO DESC,NM_TURMA",
            (rs,i)->new Classroom(rs.getString(1),rs.getInt(2),rs.getString(3)),service.owner(principal));
    }

    @PostMapping("/turmas")
    @ResponseStatus(HttpStatus.CREATED)
    void add(Principal principal,@RequestBody Classroom turma) {
        long id=service.owner(principal);
        if (turma.nome()==null || turma.nome().isBlank() || turma.nome().length()>60 || turma.ano()<1900 || turma.ano()>9999)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        db.update("INSERT INTO TB_BT_TURMA (ID_USUARIO,CD_ORIGEM,NM_TURMA,NU_ANO) VALUES (?,?,?,?)",
            id,UUID.randomUUID().toString(),turma.nome().strip(),turma.ano());
    }
}
